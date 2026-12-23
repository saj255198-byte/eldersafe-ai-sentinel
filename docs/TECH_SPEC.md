# 技術規格書（TECH_SPEC）— ElderSafe AI Sentinel

| 項目 | 內容 |
| :--- | :--- |
| **架構類型** | 純前端靜態單頁應用（SPA / Static Build） |
| **部署目標** | Cloudflare Pages（預留 Cloudflare Pages Functions / Workers 擴充點） |
| **資料來源** | UCI Machine Learning Repository ID: 799（`database_gas.csv`、`data_ref_until_2020-02-13.csv`） |
| **核心 AI 架構** | 雙引擎設計：非監督式異常偵測與防呆規則（IsolationForest）＋ 虛擬備援感測推估（RandomForest / LinearRegression） |

---

## 1. 前端技術選型與目錄結構

### 技術棧（Tech Stack）
- **建置工具**：Vite + TypeScript（強型別確保引擎狀態、感測資料點與 API Adapter 介面一致）。
- **UI 框架**：React（輕量元件化、高維護性，適合雙語作品集長期展示）。
- **樣式系統**：Tailwind CSS（建構溫暖柔和的高齡照護視覺系統與響應式 Mobile Frame）。
- **圖示與視覺化**：`lucide-react` ＋ 客製化輕量 SVG 趨勢曲線元件（不引入笨重圖表庫，確保 Cloudflare Pages 首次載入精簡秒開）。
- **多語系（i18n）**：輕量 TypeScript 語系字典（`zh-TW` 台灣日常用語 / `en-US`），即時切換無閃爍。

### 專案目錄規劃

```text
ElderSafe AI/
├── docs/
│   ├── PRD.md                     # 產品需求規格書
│   ├── TECH_SPEC.md               # 本技術規格書
│   └── ARCHITECTURE.md            # 系統架構圖與資料流（Mermaid）
├── scripts/
│   └── prepare_scenarios.py       # 離線資料前處理與模型推論腳本（從 UCI CSV 產出精簡 JSON）
├── public/
│   └── data/
│       └── scenarios.json         # 前端秒開精簡情境數據流（目標 < 60 KB）
├── src/
│   ├── types/
│   │   └── telemetry.ts           # TelemetryPoint、Scenario、EngineEvaluation、SafetyLevel 型別定義
│   ├── engines/
│   │   ├── anomalyEngine.ts       # 主異常偵測＋斷線防呆與暖機期規則引擎
│   │   ├── virtualSensorEngine.ts # CO 主感測器故障時的虛擬備援推估引擎
│   │   └── stateTranslator.ts     # 雙引擎輸出 → 綠/橘/紅狀態與家屬語境轉譯層
│   ├── adapters/
│   │   ├── careAssistant.ts       # CareAssistantAdapter 介面定義
│   │   ├── mockCareAdapter.ts     # v1 本地零延遲雙語關懷文案實作
│   │   └── workerGeminiAdapter.ts # v2 預留 Cloudflare Workers → Gemini API 客戶端
│   ├── i18n/
│   │   ├── zhTW.ts
│   │   └── enUS.ts
│   ├── components/
│   │   ├── MobileFrame.tsx        # 電腦版手機外框 / 手機版滿版響應式容器
│   │   ├── StatusHeroCard.tsx     # 綠/橘/紅安心燈號與一句話結論卡
│   │   ├── CareAssistantCard.tsx  # AI 關懷助理小卡與模擬行動按鈕
│   │   ├── TrendSparkline.tsx     # 語境化空氣安全曲線（無冰冷工程座標）
│   │   ├── ScenarioControls.tsx   # 時間軸切換、播放控制、防呆與故障模擬開關
│   │   └── AboutTechView.tsx      # 獨立「關於與技術」分頁
│   ├── App.tsx
│   └── main.tsx
├── index.html
├── package.json
└── vite.config.ts
```

---

## 2. 資料架構設計：從 35 MB 原始 CSV 到前端秒開 JSON

### 原始資料特性（UCI ID: 799）
- `database_gas.csv`：416,153 筆（34.61 MB），約每 20 秒紀錄一筆，涵蓋 `2019-11-06` ~ `2020-02-13`（當地時區 `+01:00`）。
- `data_ref_until_2020-02-13.csv`：75,511 筆（6.24 MB），官方參考驗證期（`2020-01-25` ~ `2020-02-13`）。
- **感測器漂移診斷與特徵篩選**：經探索式資料分析發現，`CO2CosIRValue`（月均值由 `109.90` 漂移至 `69`）與 `CO2MG811Value`（月均值由 `588.89` 漂移至 `514`）隨時間存在明顯系統性向下漂移；若納入建模會使線性迴歸測試集 $R^2$ 惡化至 `-0.8262`。因此全系統統一剔除漂移之 CO₂ 欄位，僅保留 **7 個穩定無漂移特徵**：`temperature`、`humidity`、`MOX1`、`MOX2`、`MOX3`、`MOX4`、`COValue`。

### 離線精簡策略（Offline ETL Pipeline）
為避免瀏覽器下載 35 MB 原始檔或執行龐大推論套件，由 `scripts/prepare_scenarios.py` 執行離線訓練與資料切片，精選 **4 段真實歷史時間窗**（每段約 50–70 筆，總計約 240 筆，輸出為 `public/data/scenarios.json`，體積壓縮至 **< 60 KB**，瀏覽器可在 50ms 內解析完畢）：

| 情境 ID | 情境名稱 | 擷取之真實資料區間（當地時間 `+01:00`） | 資料特徵與展示目的 |
| :--- | :--- | :--- | :--- |
| `calm_morning` | 平常早上 | `2020-02-01 09:00 ~ 09:20`（參考驗證期） | CO 穩定維持 `105–118`、`gap_seconds ≈ 20s`；建立安心綠日常基準。 |
| `cooking_lunch` | 中午煮飯油煙 | `2020-02-04 14:00 ~ 14:40`（參考驗證期） | 無斷線，CO 隨煮飯平滑升至 `180–272` 後自然回落；驗證日常油煙不誤報紅燈。 |
| `reboot_event` | **斷線重開機誤報（核心實測事件）** | `2020-02-02 14:14:32` → **斷線 46.22 小時** → `2020-02-04 12:28:51 ~ 12:42:00` | `gap_seconds = 166,398.56`；重開機瞬間 CO 鎖死 **`918.0`** 達 6 筆，隨後快速衰減（`532 → 420 → 377 → 348`），且 `MOX2` 反常偏高於 `790–791`。用於驗證「防呆開關 ON vs. OFF」對比。 |
| `sustained_danger` | 真實持續異常 | `2020-01-21 12:45 ~ 13:20`（歷史實測段） | 無斷線（`gap_seconds ≈ 20s`），CO 持續攀升至 `628` 且 `MOX2` 同步驟降至 `561`；驗證主引擎與虛擬備援引擎皆能確實捕捉真實危險。 |

### JSON 資料結構（TypeScript Schema）

```ts
export interface SensorReadings {
  temp: number;   // temperature (°C)
  hum: number;    // humidity (%)
  mox1: number;   // MOX1 raw reading
  mox2: number;   // MOX2 raw reading (與 CO 呈高度負相關 r = -0.721)
  mox3: number;   // MOX3 raw reading (r = -0.715)
  mox4: number;   // MOX4 raw reading (r = -0.707)
  co: number;     // 實體 CO 感測器原始讀值 (COValue)
}

export interface PrecomputedModelOutputs {
  isoScore: number;     // IsolationForest decision_function 分數 (< 0 為異常)
  isoAnomaly: -1 | 1;   // IsolationForest predict 結果 (-1 異常, 1 正常)
  rfPredCo: number;     // 虛擬備援 RandomForestRegressor (6 穩定特徵) 推估值
}

export interface TelemetryPoint {
  id: number;
  tsUtc: string;        // ISO-8601 UTC
  localTime: string;    // 顯示用當地時間 (HH:mm:ss)
  localDate: string;    // YYYY-MM-DD
  gapSeconds: number;   // 與上一筆之時間間隔（秒）
  sensors: SensorReadings;
  models: PrecomputedModelOutputs;
}

export interface ScenarioDataset {
  id: 'calm_morning' | 'cooking_lunch' | 'reboot_event' | 'sustained_danger';
  defaultIndex: number; // 切換情境時預設停駐的關鍵時間點索引
  points: TelemetryPoint[];
}
```

---

## 3. 雙 AI 引擎邏輯定義

> 本系統聚焦於非侵入式氣體與環境安全監測，由「非監督式異常偵測引擎」與「虛擬備援感測引擎」協同運作。

### Engine A：主異常偵測與防呆過濾引擎（IsolationForest + 規則層）

1. **底層模型規格**：
   - 訓練集：`database_gas.csv` 中 `ts_utc < 2020-01-24 23:01:49 UTC` 共 340,642 筆歷史常態資料。
   - 前處理：`StandardScaler`（僅於訓練集擬合，避免資料洩漏）。
   - 模型：`IsolationForest(n_estimators=100, contamination=0.01, random_state=42)`，輸入 7 個無漂移特徵。
   - 實證超參數依據（全量 416,153 筆靈敏度實驗）：`contamination = 0.01` 在「高風險（`CO > 300`）捕捉率 **93.56%**」與「抑制警報疲勞（異常組均 CO = 327.29，避免 `0.02` 時異常筆數暴增至 8,320 筆）」之間取得最佳平衡。
2. **前端即時防呆規則層（`guardrailEnabled: boolean`）**：
   - **規則 1 — 斷線重連偵測**：
     ```ts
     const DISCONNECT_THRESHOLD_SEC = 300; // 5 分鐘
     const isReconnectPoint = point.gapSeconds > DISCONNECT_THRESHOLD_SEC;
     ```
   - **規則 2 — 感測器暖機期緩衝（Warm-up Suppression）**：
     當資料流偵測到 `gapSeconds > 300` 之重連時間點（記為 $t_{\text{reconnect}}$），其後 **600 秒（10 分鐘）**內的讀值皆標記為 `isWarmup = true`（$t - t_{\text{reconnect}} \le 600$）。
     - 若 `guardrailEnabled === true` 且 `isWarmup === true`：即使 `isoAnomaly === -1` 或 `CO > 300`，**攔截紅燈警報**，輸出 `reasonCode = 'DEVICE_WARMUP_SUPPRESSED'`，降級為橘燈「設備重開機暖機中」。
     - 若 `guardrailEnabled === false`：直接依原始 `isoAnomaly === -1` 放行，觸發紅燈警報（並附帶 `isPotentialFalseAlarm = true` 供對比展示）。
   - **規則 3 — 持續性異常確認（Persistence Filter）**：
     非暖機期間，計算連續異常筆數 `consecutiveAnomalyCount`：
     - `consecutiveAnomalyCount >= 3`（連續約 60 秒異常）→ 確認為持續性高風險（`DANGER`）。
     - `1 <= consecutiveAnomalyCount < 3` 或溫和上升（`175 <= effectiveCo < 300` 且非持續異常）→ 歸類為日常短暫波動，不升級為紅燈。

### Engine B：硬體備援虛擬感測器引擎（CO 濃度推估迴歸）

1. **觸發條件**：
   - 實體 CO 感測器無讀值（`sensors.co == null || Number.isNaN(sensors.co)`），或使用者於介面開啟 `simulateCoFault = true`。
2. **雙層虛擬推估架構**：
   - **主力備援模型（Offline RandomForestRegressor）**：以 6 個無漂移特徵（`temperature`, `humidity`, `MOX1–4`）訓練之 `RandomForestRegressor(n_estimators=50, max_depth=10, min_samples_leaf=30)` 預計算值 `models.rfPredCo`（測試集績效：**RMSE = 17.19、MAE = 10.44、$R^2$ = 0.3840**）。
   - **瀏覽器即時線性公式（Client-Side Linear Fallback）**：同時內建 6 穩定特徵 `LinearRegression` 係數（測試集 **MAE = 10.10、RMSE = 18.31、$R^2$ = 0.3012**），支援純前端即時推估：
     $$\widehat{\text{CO}}_{\text{LR}} = b_0 - 2.0640 \cdot T - 1.2922 \cdot H - 0.0940 \cdot \text{MOX}_1 - 0.7633 \cdot \text{MOX}_2 - 0.2570 \cdot \text{MOX}_3 + 0.1235 \cdot \text{MOX}_4$$
     （其中截距 $b_0$ 由 `prepare_scenarios.py` 精確寫入 `scenarios.json` 之 `modelMeta`）。
3. **備援狀態下的風險判定邏輯**：
   - 系統切換為 `sensorMode = 'VIRTUAL_BACKUP'`，以 `effectiveCo = rfPredCo` 接手取代缺失的實體 CO。
   - **跨感測器交叉驗證**：真實氣體累積必然伴隨 `MOX2` 顯著下降（相關係數 $r = -0.721$），當 `effectiveCo >= 260` 或（`effectiveCo >= 195` 且 `MOX2 < 620`）持續 `>= 3` 筆且非暖機期時，備援引擎獨立觸發 `DANGER` 紅燈，確保單一硬體損壞時防護不打折。

---

## 4. 狀態轉譯層規格（State Translation Layer）

`stateTranslator.ts` 負責將雙引擎輸出映射為三大語境狀態，確保主畫面完全隔離工程術語：

| 狀態等級（`SafetyLevel`） | 觸發條件 | 主畫面視覺燈號 | 家屬語境定位 |
| :--- | :--- | :--- | :--- |
| **`SAFE`** | 無持續異常、非暖機期，且環境讀值平穩 | 安心綠（Emerald） | 爸媽家裡空氣很穩定，安心上班就好 |
| **`ATTENTION`** | (1) 斷線重開機暖機期且防呆開啟；或 (2) 僅啟用虛擬備援但環境平穩；或 (3) 中午煮飯油煙等溫和波動尚未達危險門檻 | 留意橘（Amber） | 設備提醒或短暫生活油煙，說明清楚讓家屬放心 |
| **`DANGER`** | (1) 非暖機期之持續高風險異常（含備援模式偵測到之高風險）；或 (2) 重開機峰值且防呆開關被手動關閉 | 警示紅（Coral Red） | 強烈建議馬上打電話確認爸媽狀況 |

---

## 5. 未來擴充：Cloudflare Workers × LLM Agent 介面規格

為確保 v1 純靜態原型能無痛升級至真實 AI Agent（例如 Google Gemini API），採用 **Adapter Pattern** 解耦 UI 與 AI 關懷文案生成：

### TypeScript 介面定義（`src/adapters/careAssistant.ts`）

```ts
export interface CareContextPayload {
  locale: 'zh-TW' | 'en-US';
  safetyLevel: 'SAFE' | 'ATTENTION' | 'DANGER';
  sensorMode: 'PRIMARY' | 'VIRTUAL_BACKUP';
  reasonCode:
    | 'BASELINE_STABLE'
    | 'MILD_COOKING_FLUCTUATION'
    | 'DEVICE_WARMUP_SUPPRESSED'
    | 'RAW_SPIKE_UNFILTERED'
    | 'SUSTAINED_HIGH_RISK'
    | 'VIRTUAL_BACKUP_SAFE'
    | 'VIRTUAL_BACKUP_DANGER';
  disconnectHours?: number; // 例如 46.22
  warmupRemainingSec?: number;
  consecutiveAlertSec: number;
  localTime: string;
}

export interface CareAssistantResponse {
  headline: string;         // 一句話重點（<= 18 字）
  explanation: string;      // 白話原因說明（零工程術語）
  suggestedAction: string;  // 具體行動建議
  ctaType: 'NONE' | 'ACKNOWLEDGE' | 'CALL_ELDER';
  source: 'mock' | 'llm-worker';
}

export interface CareAssistantAdapter {
  generateBrief(payload: CareContextPayload): Promise<CareAssistantResponse>;
}
```

### Cloudflare Workers API 契約（v2 實作預留）
- **Endpoint**：`POST /api/care-brief`（部署為 Cloudflare Pages Function `functions/api/care-brief.ts`）
- **安全與容錯機制**：`GEMINI_API_KEY` 僅存於 Cloudflare Worker Secrets，前端絕不暴露金鑰；實作 IP Rate Limiting 與 JSON Schema 嚴格驗證，若 Worker 回應逾時 > 3 秒則自動降級回 `MockCareAdapter`，確保高齡安全介面永遠即時可用。
- **Request / Response**：僅傳送去識別化之 `CareContextPayload` 抽象狀態碼與時間，回傳 `CareAssistantResponse` JSON。
