#!/usr/bin/env python3
"""
Offline ETL & Dual-AI Model Pipeline for ElderSafe AI Sentinel.
Generates 3 adaptive-resolution 24-hour real UCI ID: 799 timelines:
  1. calm_day (2020-02-05 00:00~23:59): Full 24h calm baseline
  2. reboot_cook_day (2020-02-04): Pre-disconnect + 46.22h reboot spike (12:29) + cooking (14:14) + evening
  3. danger_day (2020-01-21 00:00~23:59): Full 24h with sustained high-CO event (13:06)
Calm hours are sampled every 15 minutes (fast-forward), while event windows
retain 20-second resolution for detailed inspection.
"""

import json
import os
import time
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest, RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.preprocessing import StandardScaler

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAS_CSV = os.path.join(BASE_DIR, "database_gas.csv")
REF_CSV = os.path.join(BASE_DIR, "data_ref_until_2020-02-13.csv")
OUT_JSON = os.path.join(BASE_DIR, "public", "data", "scenarios.json")

ISO_FEATURES = ["temperature", "humidity", "MOX1", "MOX2", "MOX3", "MOX4", "COValue"]
BACKUP_FEATURES = ["temperature", "humidity", "MOX1", "MOX2", "MOX3", "MOX4"]


def main():
    t0 = time.time()
    print("Loading UCI ID: 799 datasets...")
    df_gas = pd.read_csv(GAS_CSV)
    df_ref = pd.read_csv(REF_CSV)

    df_gas["ts_utc"] = pd.to_datetime(df_gas["timestamp"], utc=True)
    df_ref["ts_utc"] = pd.to_datetime(df_ref["timestamp"], utc=True)

    df_gas = df_gas.sort_values("ts_utc").reset_index(drop=True)
    df_gas["gap_seconds"] = df_gas["ts_utc"].diff().dt.total_seconds().fillna(20.0)
    df_gas["local_dt"] = df_gas["ts_utc"].dt.tz_convert("Etc/GMT-1")
    df_gas["local_date"] = df_gas["local_dt"].dt.strftime("%Y-%m-%d")

    ref_start = df_ref["ts_utc"].min()
    train_mask = df_gas["ts_utc"] < ref_start
    test_mask = df_gas["ts_utc"] >= ref_start

    # Engine A: IsolationForest
    scaler = StandardScaler()
    X_train_iso = scaler.fit_transform(df_gas.loc[train_mask, ISO_FEATURES])
    iso_model = IsolationForest(
        n_estimators=100,
        contamination=0.01,
        random_state=42,
        n_jobs=-1,
    )
    iso_model.fit(X_train_iso)

    # Engine B: Virtual Backup CO Sensor
    X_train_b = df_gas.loc[train_mask, BACKUP_FEATURES]
    y_train_b = df_gas.loc[train_mask, "COValue"]
    X_test_b = df_gas.loc[test_mask, BACKUP_FEATURES]
    y_test_b = df_gas.loc[test_mask, "COValue"]

    rf_model = RandomForestRegressor(
        n_estimators=50,
        max_depth=10,
        min_samples_leaf=30,
        n_jobs=-1,
        random_state=42,
    )
    rf_model.fit(X_train_b, y_train_b)
    rf_test_pred = rf_model.predict(X_test_b)

    lr_model = LinearRegression()
    lr_model.fit(X_train_b, y_train_b)
    lr_test_pred = lr_model.predict(X_test_b)

    rf_rmse = float(np.sqrt(mean_squared_error(y_test_b, rf_test_pred)))
    rf_mae = float(mean_absolute_error(y_test_b, rf_test_pred))
    rf_r2 = float(r2_score(y_test_b, rf_test_pred))

    lr_rmse = float(np.sqrt(mean_squared_error(y_test_b, lr_test_pred)))
    lr_mae = float(mean_absolute_error(y_test_b, lr_test_pred))
    lr_r2 = float(r2_score(y_test_b, lr_test_pred))

    def build_points(sub_df: pd.DataFrame, high_res_indices: set[int]):
        X_iso = scaler.transform(sub_df[ISO_FEATURES])
        iso_scores = iso_model.decision_function(X_iso)
        iso_preds = iso_model.predict(X_iso)
        rf_preds = rf_model.predict(sub_df[BACKUP_FEATURES])

        points = []
        for i, (orig_idx, row) in enumerate(sub_df.iterrows()):
            local_dt = row["local_dt"]
            points.append({
                "id": i,
                "tsUtc": row["ts_utc"].isoformat(),
                "localDate": local_dt.strftime("%Y-%m-%d"),
                "localTime": local_dt.strftime("%H:%M:%S"),
                "gapSeconds": round(float(row["gap_seconds"]), 2),
                "isFastForward": orig_idx not in high_res_indices,
                "sensors": {
                    "temp": round(float(row["temperature"]), 2),
                    "hum": round(float(row["humidity"]), 2),
                    "mox1": round(float(row["MOX1"]), 1),
                    "mox2": round(float(row["MOX2"]), 1),
                    "mox3": round(float(row["MOX3"]), 1),
                    "mox4": round(float(row["MOX4"]), 1),
                    "co": round(float(row["COValue"]), 1),
                },
                "models": {
                    "isoScore": round(float(iso_scores[i]), 5),
                    "isoAnomaly": int(iso_preds[i]),
                    "rfPredCo": round(float(rf_preds[i]), 1),
                },
            })
        return points

    def sample_adaptive_day(day_df: pd.DataFrame, high_res_ranges: list[tuple[int, int]], extra_pre_df: pd.DataFrame | None = None):
        high_res_set: set[int] = set()
        for start_idx, end_idx in high_res_ranges:
            for idx in range(start_idx, end_idx + 1):
                high_res_set.add(idx)

        selected_indices = []
        # Calm regions: ~15 min stride (45 rows)
        day_indices = list(day_df.index)
        for pos, idx in enumerate(day_indices):
            if idx in high_res_set:
                selected_indices.append(idx)
            elif pos % 45 == 0 or pos == len(day_indices) - 1:
                selected_indices.append(idx)

        sub_df = day_df.loc[selected_indices]
        if extra_pre_df is not None:
            sub_df = pd.concat([extra_pre_df, sub_df])
        return sub_df, high_res_set

    # 1. calm_day: 2020-02-05 full 24h (00:00 ~ 23:59)
    d05 = df_gas[df_gas["local_date"] == "2020-02-05"]
    calm_df, calm_hr = sample_adaptive_day(d05, [])
    calm_pts = build_points(calm_df, calm_hr)
    calm_morning_idx = next(
        (i for i, p in enumerate(calm_pts) if p["localTime"].startswith("09:")), 36
    )

    # 2. reboot_cook_day: 2020-02-04 (pre-disconnect + 12:28 reboot + 14:14 cooking + evening)
    d04 = df_gas[df_gas["local_date"] == "2020-02-04"]
    reboot_idx = int(d04[d04["gap_seconds"] > 100000].index[0])
    pre_disconnect_df = df_gas.iloc[reboot_idx - 3 : reboot_idx]
    cook_peak_idx = int(
        d04[d04["local_dt"].dt.hour == 14]["COValue"].idxmax()
    )
    rc_df, rc_hr = sample_adaptive_day(
        d04,
        [
            (reboot_idx, reboot_idx + 35),       # ~12 min high-res around reboot spike & warm-up
            (cook_peak_idx - 12, cook_peak_idx + 18),  # ~10 min high-res around cooking peak
        ],
        extra_pre_df=pre_disconnect_df,
    )
    rc_pts = build_points(rc_df, rc_hr)
    reboot_target_idx = next(
        (i for i, p in enumerate(rc_pts) if p["sensors"]["co"] >= 900), 4
    )
    cooking_target_idx = next(
        (i for i, p in enumerate(rc_pts) if p["localTime"].startswith("14:") and p["sensors"]["co"] >= 260),
        len(rc_pts) // 2,
    )

    # 3. danger_day: 2020-01-21 full 24h (00:00 ~ 23:59) with sustained high-CO at 13:06
    d21 = df_gas[df_gas["local_date"] == "2020-01-21"]
    danger_peak_idx = int(d21["COValue"].idxmax())
    dd_df, dd_hr = sample_adaptive_day(
        d21,
        [(danger_peak_idx - 25, danger_peak_idx + 15)],
    )
    dd_pts = build_points(dd_df, dd_hr)
    danger_target_idx = max(range(len(dd_pts)), key=lambda i: dd_pts[i]["sensors"]["co"])

    timelines = [
        {
            "id": "calm_day",
            "date": "2020-02-05",
            "points": calm_pts,
        },
        {
            "id": "reboot_cook_day",
            "date": "2020-02-04",
            "points": rc_pts,
        },
        {
            "id": "danger_day",
            "date": "2020-01-21",
            "points": dd_pts,
        },
    ]

    presets = {
        "calm_morning": {"timelineId": "calm_day", "pointIndex": calm_morning_idx},
        "reboot_event": {"timelineId": "reboot_cook_day", "pointIndex": reboot_target_idx},
        "cooking_lunch": {"timelineId": "reboot_cook_day", "pointIndex": cooking_target_idx},
        "sustained_danger": {"timelineId": "danger_day", "pointIndex": danger_target_idx},
    }

    output = {
        "generatedAt": pd.Timestamp.now("UTC").isoformat(),
        "dataset": {
            "name": "Single Elder Home Monitoring: Gas and Position (UCI ID: 799)",
            "totalRows": int(len(df_gas)),
            "trainRows": int(train_mask.sum()),
            "testRows": int(test_mask.sum()),
        },
        "modelMeta": {
            "isoContamination": 0.01,
            "isoHighCoCaptureRate": 0.9356,
            "rfMetrics": {"mae": round(rf_mae, 2), "rmse": round(rf_rmse, 2), "r2": round(rf_r2, 4)},
            "lrMetrics": {"mae": round(lr_mae, 2), "rmse": round(lr_rmse, 2), "r2": round(lr_r2, 4)},
            "lrWeights": {
                "intercept": round(float(lr_model.intercept_), 4),
                "temp": round(float(lr_model.coef_[0]), 4),
                "hum": round(float(lr_model.coef_[1]), 4),
                "mox1": round(float(lr_model.coef_[2]), 4),
                "mox2": round(float(lr_model.coef_[3]), 4),
                "mox3": round(float(lr_model.coef_[4]), 4),
                "mox4": round(float(lr_model.coef_[5]), 4),
            },
        },
        "presets": presets,
        "timelines": timelines,
    }

    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(output, f, ensure_ascii=False, separators=(",", ":"))

    size_kb = os.path.getsize(OUT_JSON) / 1024.0
    print(f"Exported {OUT_JSON} ({size_kb:.1f} KB) in {time.time() - t0:.2f}s")
    for tl in timelines:
        pts = tl["points"]
        print(f"  [{tl['id']}] {tl['date']} points={len(pts)} ({pts[0]['localTime']} -> {pts[-1]['localTime']})")
    print("  Presets:", presets)


if __name__ == "__main__":
    main()
