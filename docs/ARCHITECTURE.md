# 系統架構與資料流（ARCHITECTURE）— ElderSafe AI Sentinel

本文件以 GitHub 原生支援之 Mermaid 語法，完整呈現 **ElderSafe AI Sentinel** 的離線資料管線、前端雙 AI 引擎、狀態轉譯層、手機互動介面與未來 Cloudflare Workers LLM 擴充架構。

---

## 1. 系統總覽架構圖（System Architecture Overview）

```mermaid
flowchart TD
    subgraph Offline["離線資料與模型訓練管線 (Offline ETL & ML)"]
        UCI[("UCI ID: 799 原始資料集<br/>database_gas.csv (416,153 筆)")]
        ETL["Python 前處理與特徵篩選<br/>剔除漂移 CO2 感測器，保留 7 穩定特徵"]
        ISO["非監督式異常偵測模型<br/>StandardScaler + IsolationForest (c=0.01)"]
        REG["虛擬備援感測迴歸模型<br/>RandomForest + LinearRegression (6 穩定特徵)"]
        JSON[("精簡情境數據流<br/>public/data/scenarios.json (< 60 KB)")]

        UCI --> ETL
        ETL --> ISO
        ETL --> REG
        ISO --> JSON
        REG --> JSON
    end

    subgraph CF["Cloudflare Pages 純靜態前端 (Client-Side SPA)"]
        Player["情境時間軸與模擬控制層<br/>4 大真實情境 / 防呆開關 / CO 故障模擬"]

        subgraph DualEngine["前端雙 AI 引擎 (Dual AI Engine)"]
            EngA["Engine A: 主異常偵測與防呆過濾<br/>IsolationForest 分數 + gap_seconds > 300<br/>+ 10 分鐘暖機緩衝 + 連續異常確認"]
            EngB["Engine B: 硬體備援虛擬感測器<br/>CO 主感測器失效時啟用 MOX/溫濕度推估"]
        end

        Translator["狀態轉譯層 (State Translator)<br/>決策輸出 → 安心綠 / 留意橘 / 警示紅<br/>+ 家屬語境 reasonCode"]

        Adapter["AI 關懷助理介面 (CareAssistantAdapter)"]
        MockAI["v1: MockCareAdapter<br/>本地零延遲雙語關懷文案"]

        subgraph UI["手機版互動介面 (Mobile Frame / Responsive)"]
            Hero["安心燈號主卡片 (綠 / 橘 / 紅)"]
            CareCard["AI 關懷助理小卡<br/>白話說明 + 打電話給爸媽"]
            Spark["居家空氣安全趨勢曲線"]
            AboutTab["獨立分頁: 關於與技術<br/>UCI 資料來源與雙引擎價值"]
        end

        JSON --> Player
        Player --> EngA
        Player --> EngB
        EngA --> Translator
        EngB --> Translator
        Translator --> Hero
        Translator --> Spark
        Translator --> Adapter
        Adapter --> MockAI
        MockAI --> CareCard
    end

    subgraph Future["未來雲端擴充層 (Optional v2)"]
        Worker["Cloudflare Workers<br/>POST /api/care-brief (密鑰保護/限流)"]
        Gemini["LLM Agent (Gemini API)<br/>個人化語氣與多輪關懷建議"]
        Adapter -. "v2 切換 WorkerAdapter" .-> Worker
        Worker -.-> Gemini
        Gemini -.-> Worker
        Worker -.-> CareCard
    end
```

---

## 2. 即時訊號決策與雙引擎資料流（Signal & Decision Flow）

下圖呈現每一筆感測資料點（`TelemetryPoint`）進入前端雙引擎後，如何依序經過「感測器健康檢查」、「斷線暖機防呆」與「持續性異常確認」，最終轉化為家屬一眼就懂的安心燈號：

```mermaid
flowchart TD
    Point(["輸入單筆感測資料點 TelemetryPoint<br/>(timestamp, gapSeconds, sensors, models)"])

    CheckFault{"CO 主感測器是否故障？<br/>(simulateCoFault 或讀值缺失)"}

    PrimaryMode["主感測模式 (PRIMARY)<br/>effectiveCo = sensors.co<br/>rawAnomaly = models.isoAnomaly"]
    BackupMode["虛擬備援模式 (VIRTUAL_BACKUP)<br/>啟用 Engine B (虛擬備援推估模型)<br/>effectiveCo = rfPredCo / 線性備援公式<br/>搭配 MOX2 驟降交叉驗證"]

    CheckGuard{"智慧防呆過濾<br/>是否開啟？"}

    CheckWarmup{"是否處於斷線重開機暖機期？<br/>(gapSeconds > 300 後 600 秒內)"}

    WarmupOrange["留意橘 (ATTENTION)<br/>reason: DEVICE_WARMUP_SUPPRESSED<br/>文案: 設備剛重開機暖機中，非氣體外洩"]

    CheckRawSpike{"原始模型判定異常<br/>或 CO > 300？"}

    UnfilteredRed["警示紅 (DANGER)<br/>reason: RAW_SPIKE_UNFILTERED<br/>標示: 未開啟防呆，可能為重開機誤報"]

    CheckSustained{"非暖機期持續異常？<br/>(連續 >= 3 筆異常 / 約 60 秒)"}

    DangerRed["警示紅 (DANGER)<br/>reason: SUSTAINED_HIGH_RISK /<br/>VIRTUAL_BACKUP_DANGER<br/>行動: 建議馬上打電話確認"]

    CheckMild{"是否為日常油煙波動<br/>或僅啟用備援中？"}

    AttentionOrange["留意橘 (ATTENTION)<br/>reason: MILD_COOKING /<br/>VIRTUAL_BACKUP_SAFE<br/>文案: 短暫油煙觀察中或備援守護中"]

    SafeGreen["安心綠 (SAFE)<br/>reason: BASELINE_STABLE<br/>文案: 家裡一切安好"]

    Point --> CheckFault
    CheckFault -- "否 (正常)" --> PrimaryMode
    CheckFault -- "是 (故障)" --> BackupMode

    PrimaryMode --> CheckGuard
    BackupMode --> CheckGuard

    CheckGuard -- "是 (ON)" --> CheckWarmup
    CheckGuard -- "否 (OFF)" --> CheckRawSpike

    CheckWarmup -- "是 (暖機中)" --> WarmupOrange
    CheckWarmup -- "否" --> CheckSustained

    CheckRawSpike -- "是" --> UnfilteredRed
    CheckRawSpike -- "否" --> SafeGreen

    CheckSustained -- "是" --> DangerRed
    CheckSustained -- "否" --> CheckMild

    CheckMild -- "是" --> AttentionOrange
    CheckMild -- "否" --> SafeGreen
```

---

## 3. 核心案例時序圖：2020-02-04 斷線 46.22 小時重開機事件

此圖對比同一筆真實歷史事件（`2020-02-04 12:28:51 +01:00`，`gap_seconds = 166,398.56`，`COValue = 918`）在「防呆開啟」與「防呆關閉」下對子女造成的截然不同體驗：

```mermaid
sequenceDiagram
    actor User as 上班族子女 / 評審
    participant Timeline as 情境時間軸
    participant EngineA as 主異常偵測＋防呆引擎
    participant Translator as 狀態轉譯層
    participant Card as 手機 UI 與 AI 關懷小卡

    User->>Timeline: 切到「2020-02-04 斷線重開機」事件 (CO = 918)

    rect rgb(255, 244, 229)
        Note over User,Card: 情境 A：智慧防呆過濾 = 開啟 (預設推薦狀態)
        Timeline->>EngineA: 送入重連資料點 (gap = 46.22h, isoAnomaly = -1, CO = 918)
        EngineA->>EngineA: 觸發 gap > 300s 規則，標記進入 10 分鐘暖機期
        EngineA->>Translator: 攔截紅燈，回傳 DEVICE_WARMUP_SUPPRESSED
        Translator->>Card: 亮起「留意橘」＋ 安撫文案
        Card-->>User: 「設備剛重新連線正在暖機，不是氣體外洩，不用緊張」
    end

    rect rgb(255, 235, 238)
        Note over User,Card: 情境 B：使用者手動將智慧防呆過濾切換為「關閉」
        User->>Timeline: 切換防呆開關 → OFF
        Timeline->>EngineA: 重新評估同一筆資料 (略過暖機期規則)
        EngineA->>Translator: 直接放行 isoAnomaly = -1 (RAW_SPIKE_UNFILTERED)
        Translator->>Card: 立刻轉為「警示紅」緊急警報
        Card-->>User: 「偵測到極端氣體異常！請立即確認」（附誤報風險提示）
    end
```

---

## 4. 關鍵架構決策紀錄（ADR Summary）

| 決策編號 | 架構決策 | 考量與取捨理由 |
| :--- | :--- | :--- |
| **ADR-01** | **離線模型訓練＋精簡 JSON＋前端即時規則引擎** | 在純前端載入 35 MB CSV 或於瀏覽器執行森林模型推論會拖慢首次開啟速度。改以 Python 離線產出 `< 60 KB` 真實片段（含預計算之異常分數與虛擬備援推估值），再由前端即時執行防呆規則與線性備援公式，兼顧 **Cloudflare Pages 秒開體驗** 與 **100% 真實數據可驗證性**。 |
| **ADR-02** | **排除漂移 CO₂ 感測器（僅保留 6/7 穩定特徵）** | 歷史月均分析證實 `CO2CosIRValue` 與 `CO2MG811Value` 隨時間持續向下漂移，納入後會使測試集 $R^2$ 惡化至 `-0.8262`。在架構層直接鎖定穩定特徵集合，避免長期運作後因感測器老化導致模型失準。 |
| **ADR-03** | **聚焦單一核心價值（非侵入式空氣與用火安全）** | 產品專注於解決「環境氣體異常偵測、斷線誤報過濾、單點硬體故障備援」三大照護痛點，刻意不疊加室內定位或攝影機監控功能，維持手機介面的單純與長輩隱私尊重。 |
| **ADR-04** | **透過 Adapter Pattern 隔離 AI 關懷文案層** | v1 以 `MockCareAdapter` 確保純靜態零成本部署與零延遲體驗；未來串接大型語言模型時，僅需切換為 `WorkerGeminiAdapter` 並部署 Cloudflare Pages Function，UI 元件無須任何修改。 |
