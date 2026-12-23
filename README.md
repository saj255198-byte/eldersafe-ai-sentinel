# ElderSafe AI Sentinel — 獨居長輩居家安全 AI 哨兵

> **Privacy-first, anti-false-alarm indoor air & fire safety sentinel for solo-living seniors — built for busy adult children.**  
> 專為忙碌上班族子女設計的「零鏡頭、防誤報」獨居長輩居家空氣與用火安全哨兵（Cloudflare Pages 純靜態互動原型）。

---

## ✨ 為什麼做這個專案？（Why ElderSafe AI Sentinel?）

傳統居家警報器常面臨三大痛點，讓遠端工作的子女無所適從：
1. **警報疲勞（Alert Fatigue）**：分不清「日常煮飯油煙」與「真實氣體外洩」，動不動就亮紅燈。
2. **斷線重開機誤報（Cold-Start False Alarm）**：停電或斷網數十小時後重新通電，感測器暖機瞬間讀值飆高（實測 `2020-02-04` 斷線 46.22 小時重啟瞬間 CO 飆升至 `918`），傳統系統會誤發緊急警報嚇壞家屬。
3. **單一零件故障盲區（Single Point of Failure）**：主一氧化碳（CO）感測器老化或離線時，一般系統直接失去防護。

**ElderSafe AI Sentinel** 透過雙 AI 引擎與家庭友善轉譯層，將複雜的多維度氣體感測訊號轉譯為子女 3 秒內就能看懂的 **安心綠 / 留意橘 / 警示紅** 狀態與行動建議。

---

## 🧠 核心架構與雙 AI 引擎（Core Dual-AI Architecture）

- **主異常偵測與智慧防呆引擎**
  - 以 [UCI ID: 799](https://archive.ics.uci.edu/dataset/799/single+elder+home+monitoring+gas+and+position) 340,642 筆歷史日常基準訓練 `IsolationForest`（`contamination = 0.01`，極端高 CO > 300 捕捉率 **93.56%**）。
  - 疊加時間斷層偵測（`gap_seconds > 300`）與 **10 分鐘暖機緩衝期**，自動將斷線重啟峰值降級為「設備暖機中」橘燈提醒。
- **硬體容錯・虛擬備援感測引擎**
  - 探索式分析先排除會隨時間向下漂移的 CO₂ 感測器（避免 $R^2$ 崩潰至 `-0.8262`），鎖定 6 組穩定環境／MOX 特徵建立 `RandomForestRegressor`（RMSE `17.19` / MAE `10.44`）與前端線性備援公式。
  - 當實體 CO 主感測晶片故障離線時，自動切換「備援守護中」，並在真實高風險情境下仍能交叉驗證觸發紅燈推播。
- **Cloudflare Workers × LLM 擴充就緒**
  - 透過 `CareAssistantAdapter` 介面隔離文案生成層，v1 採零延遲本地雙語實作，v2 可無痛切換 `WorkerGeminiAdapter` 串接 Gemini API（金鑰安全存放於 Worker Secrets）。

---

## 📂 專案文件（Project Documentation）

- 📘 [產品需求規格書（PRD）](docs/PRD.md) — 人物誌、核心痛點與 Given-When-Then 驗收標準
- ⚙️ [技術規格書（TECH_SPEC）](docs/TECH_SPEC.md) — 技術選型、離線資料管線與雙引擎邏輯定義
- 🏗️ [系統架構圖與資料流（ARCHITECTURE）](docs/ARCHITECTURE.md) — Mermaid 系統架構、決策樹與時序對比圖

---

## 🚀 本機開發與部署（Quick Start & Cloudflare Pages）

### 本機執行（Local Development）
```bash
npm install
npm run dev
```

### 重新產出離線情境資料（選用）
本專案使用之精簡情境資料已包含於 `public/data/scenarios.json`（約 104 KB）。若欲從原始 UCI ID: 799 資料集重新產生，請自 [UCI ML Repository (ID: 799)](https://archive.ics.uci.edu/dataset/799/single+elder+home+monitoring+gas+and+position) 下載 `database_gas.csv` 與 `data_ref_until_2020-02-13.csv` 置於根目錄後執行：
```bash
python3 scripts/prepare_scenarios.py
```

### 部署至 Cloudflare Pages
1. 將本 Repository 推送至 GitHub。
2. 於 Cloudflare Dashboard 建立 Pages 專案並連接該 Repository。
3. 設定建置參數：
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`

---

## 📄 資料來源與致謝（Dataset Attribution）
- **Single Elder Home Monitoring: Gas and Position** — [UCI Machine Learning Repository (ID: 799)](https://archive.ics.uci.edu/dataset/799/single+elder+home+monitoring+gas+and+position), funded by the European Commission Horizon 2020 Program.
