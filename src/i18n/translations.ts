import type { Locale, SafetyLevel, ScenarioId } from '../types/telemetry';

export interface Translations {
  appName: string;
  homeLabel: string;
  online: string;
  backupBadge: string;
  warmupBadge: string;
  unfilteredBadge: string;
  tabs: {
    home: string;
    tech: string;
  };
  status: Record<
    SafetyLevel,
    {
      label: string;
      shortTitle: string;
    }
  >;
  statusHeadlineByReason: Record<string, string>;
  aiCardTitle: string;
  agentBadgeAi: string;
  agentBadgeLocal: string;
  dispatch: {
    countdownTitle: string;
    ringingBadge: string;
    mutedBadge: string;
    countdownSub: string;
    cancelBtn: string;
    dispatchedTitle: string;
    dispatchedBody: string;
    dispatchedMeta: string;
    cancelledText: string;
    safeNote: string;
  };
  askAgent: {
    placeholder: string;
    thinking: string;
    chips: string[];
  };
  ctaCall: string;
  ctaCallSent: string;
  ctaAck: string;
  ctaAckDone: string;
  pushAlert: {
    title: string;
    sustainedBody: string;
    unfilteredBody: string;
    backupDangerBody: string;
  };
  trend: {
    title: string;
    safeZone: string;
    watchZone: string;
    primarySource: string;
    backupSource: string;
    updatedAt: string;
  };
  guide: {
    title: string;
    step1: string;
    step2: string;
    step3: string;
  };
  sensorBox: {
    title: string;
    wifiOk: string;
    powerWarmup: string;
    coChip: string;
    chipActive: string;
    chipOffline: string;
    clickToToggleFault: string;
    backupArray: string;
    arrayStandby: string;
    arrayTakeover: string;
    tempLabel: string;
  };
  controls: {
    scenariosTitle: string;
    timelineLabel: string;
    fastForwardBadge: string;
    realtimeBadge: string;
    play: string;
    pause: string;
    guardrailLabel: string;
    guardrailDesc: string;
    coFaultLabel: string;
    coFaultDesc: string;
    rebootHint: string;
    on: string;
    off: string;
    mobileDrawerToggle: string;
  };
  scenarios: Record<
    ScenarioId,
    {
      title: string;
      tag: string;
      desc: string;
    }
  >;
  techPage: {
    title: string;
    subtitle: string;
    privacyTitle: string;
    privacyBody: string;
    datasetTitle: string;
    datasetRows: string;
    datasetSource: string;
    engine1Title: string;
    engine1Badge: string;
    engine1Body: string;
    engine1MetricLabel: string;
    engine1MetricValue: string;
    engine2Title: string;
    engine2Badge: string;
    engine2Body: string;
    engine2MetricLabel: string;
    engine2MetricValue: string;
    driftTitle: string;
    driftBody: string;
    workerTitle: string;
    workerBody: string;
    footerNote: string;
  };
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  'zh-TW': {
    appName: '居家安全 AI 哨兵',
    homeLabel: '台北老家',
    online: '連線中',
    backupBadge: '備援守護中',
    warmupBadge: '暖機中',
    unfilteredBadge: '未開防呆',
    tabs: {
      home: '居家守護',
      tech: '關於與技術',
    },
    status: {
      SAFE: {
        label: '安心綠',
        shortTitle: '家裡一切安好',
      },
      ATTENTION: {
        label: '留意橘',
        shortTitle: '無危險・留意中',
      },
      DANGER: {
        label: '警示紅',
        shortTitle: '空氣異常・請聯絡',
      },
    },
    statusHeadlineByReason: {
      BASELINE_STABLE: '家裡一切安好',
      MILD_COOKING_FLUCTUATION: '剛才像在煮飯，目前安全',
      DEVICE_WARMUP_SUPPRESSED: '設備重開機，暖機中',
      RAW_SPIKE_UNFILTERED: '偵測到氣體瞬間暴衝！',
      SUSTAINED_HIGH_RISK: '空氣持續異常，請馬上聯絡',
      VIRTUAL_BACKUP_SAFE: '備援守護中，空氣穩定',
      VIRTUAL_BACKUP_COOKING: '備援守護中・輕微油煙',
      VIRTUAL_BACKUP_DANGER: '備援偵測高風險，請聯絡',
    },
    aiCardTitle: 'AI 關懷哨兵 Agent',
    agentBadgeAi: 'Cloudflare AI',
    agentBadgeLocal: '系統內建',
    dispatch: {
      countdownTitle: 'AI 正在鈴聲呼叫主人（未回應將報案 119）',
      ringingBadge: '鈴聲呼叫中',
      mutedBadge: '已靜音',
      countdownSub: '秒後無回應將自動通報 119（模擬）',
      cancelBtn: '我已看到・取消通報',
      dispatchedTitle: '已自動通報 119 消防局（模擬演練）',
      dispatchedBody: '因家屬未讀取緊急通知，AI Agent 已自動傳送台北老家位置與持續氣體異常報告至鄰近消防分隊，並同步推播家屬。',
      dispatchedMeta: '派案編號 #ES-119-SIM · 狀態：模擬派遣中',
      cancelledText: '已取消自動通報 119，請記得盡快聯繫爸媽。',
      safeNote: 'AI 判定無須驚動 119',
    },
    askAgent: {
      placeholder: '問問 AI 哨兵（例：現在要打電話嗎？）',
      thinking: 'AI 哨兵思考中...',
      chips: ['為什麼亮這個燈？', '什麼時候會報案 119？', '感測器壞掉還準嗎？'],
    },
    ctaCall: '打電話給爸媽',
    ctaCallSent: '已開啟電話撥號給 爸爸 / 媽媽',
    ctaAck: '我知道了',
    ctaAckDone: '已確認',
    pushAlert: {
      title: '居家安全 AI 哨兵・緊急提醒',
      sustainedBody: '台北老家空氣持續異常，建議馬上打電話確認爸媽狀況。',
      unfilteredBody: '偵測到瞬間氣體暴衝！（未開防呆，可能為重開機誤報）',
      backupDangerBody: '備援系統偵測到空氣高風險，請立刻聯絡爸媽。',
    },
    trend: {
      title: '空氣安心曲線',
      safeZone: '安心區',
      watchZone: '留意區',
      primarySource: '主感測器',
      backupSource: '備援推估',
      updatedAt: '更新',
    },
    guide: {
      title: '三步驟驗證這個系統',
      step1: '點「斷線重開機誤報」，試著關掉「智慧防呆」→ 看系統如何避免 46 小時斷線重啟的紅燈假警報。',
      step2: '點擊感測盒「CO 主感測晶片」模擬壞掉 → 看右側輔助陣列無縫接手「備援守護」。',
      step3: '點「真實持續異常」並按播放 → 即使主晶片故障，備援系統仍會正確發出紅燈推播。',
    },
    sensorBox: {
      title: '爸媽家實體感測盒（模擬端）',
      wifiOk: 'Wi-Fi 正常',
      powerWarmup: '剛通電暖機',
      coChip: 'CO 主感測晶片',
      chipActive: '運作正常',
      chipOffline: '已故障離線',
      clickToToggleFault: '點擊可模擬故障',
      backupArray: '環境輔助陣列',
      arrayStandby: '輔助監測中',
      arrayTakeover: '已接手備援！',
      tempLabel: '室溫',
    },
    controls: {
      scenariosTitle: '快速跳轉實測事件（UCI 真實數據）',
      timelineLabel: '24 小時全天時間軸（無異常自動快轉）',
      fastForwardBadge: '>> 快轉無異常時段',
      realtimeBadge: '1x 事件細節觀察',
      play: '播放整天變化',
      pause: '暫停播放',
      guardrailLabel: '智慧防呆過濾',
      guardrailDesc: '攔截斷線重開機暖機假警報',
      coFaultLabel: '模擬 CO 主感測器故障',
      coFaultDesc: '主晶片壞掉時無縫切換備援',
      rebootHint: '試著關掉「智慧防呆」，看傳統警報器如何誤報！',
      on: '開啟',
      off: '關閉',
      mobileDrawerToggle: '使用說明・感測盒與 24h 時間軸',
    },
    scenarios: {
      calm_morning: {
        title: '平常早上',
        tag: '02-05 09:00',
        desc: '整天空氣平穩無異狀',
      },
      reboot_event: {
        title: '斷線重開機誤報',
        tag: '02-04 12:29',
        desc: '斷線 46.2 小時重啟飆高至 918',
      },
      cooking_lunch: {
        title: '下午煮飯油煙',
        tag: '02-04 14:14',
        desc: '同天稍晚下廚波動，不發紅燈',
      },
      sustained_danger: {
        title: '真實持續異常',
        tag: '01-21 13:06',
        desc: '連線正常下濃度持續攀升',
      },
    },
    techPage: {
      title: '關於 ElderSafe AI Sentinel',
      subtitle: '把複雜的感測數據，翻譯成子女看得懂的安心感',
      privacyTitle: '零鏡頭・尊重長輩隱私',
      privacyBody:
        '完全不架設攝影機或麥克風，僅透過環境氣體與溫濕度變化守護用火與空氣安全，讓獨居長輩在家依然保有自在與尊嚴。',
      datasetTitle: '真實實測資料來源',
      datasetRows: '416,153 筆（約每 20 秒一筆，橫跨 3 個月）',
      datasetSource:
        '採用歐盟 Horizon 2020 資助之 UCI Machine Learning Repository (ID: 799) 獨居長輩居家氣體監測實測資料，離線精簡為 24 小時自適應採樣靜態 JSON，於 Cloudflare Pages 秒開載入。',
      engine1Title: '非監督式異常偵測 ＋ 斷線防呆引擎',
      engine1Badge: 'IsolationForest + Guardrail',
      engine1Body:
        '以 34 萬筆歷史日常基準訓練孤立森林（contamination = 0.01），不需事前收集危險事故標籤即可捕捉異常；再疊加「斷線超過 5 分鐘（gap > 300s）後 10 分鐘暖機緩衝」與「連續 3 筆異常確認」，成功化解 2020-02-04 斷線 46.22 小時重開機造成的 CO=918 誤報。',
      engine1MetricLabel: '極端高 CO（>300）捕捉率',
      engine1MetricValue: '93.56%',
      engine2Title: '硬體容錯・虛擬備援感測引擎',
      engine2Badge: 'RandomForest / Linear Fallback',
      engine2Body:
        '當實體 CO 主感測器老化或無讀值時，系統不會直接失效，而是自動改用其餘 6 組穩定環境／MOX 氣體感測器即時推估風險，搭配 MOX2 負相關（r = -0.721）交叉驗證，確保真實高風險依然亮起紅燈。',
      engine2MetricLabel: '6 穩定特徵備援 RMSE / MAE',
      engine2MetricValue: '17.19 / 10.44',
      driftTitle: '實務工程洞見：排除感測器時間漂移',
      driftBody:
        '探索分析發現兩組 CO₂ 感測器（CO2CosIR、CO2MG811）隨月份明顯向下漂移，若直接納入建模會讓測試集 R² 跌至 -0.8262。本系統在特徵層直接剔除漂移感測器，鎖定 7 組穩定特徵以確保長期可靠性。',
      workerTitle: '雲端 AI 擴充介面（Cloudflare Workers Ready）',
      workerBody:
        '關懷小幫手已採用 Adapter Pattern 封裝（CareAssistantAdapter），目前以零延遲本地模式運行；未來只需將 WorkerGeminiAdapter 指向 Cloudflare Pages Function（/api/care-brief），即可安全串接 Gemini API 且不暴露金鑰。',
      footerNote: '純前端靜態架構・適用 Cloudflare Pages 部署',
    },
  },
  'en-US': {
    appName: 'ElderSafe AI Sentinel',
    homeLabel: "Parents' Home",
    online: 'Live',
    backupBadge: 'Backup Guard',
    warmupBadge: 'Warm-up',
    unfilteredBadge: 'Filter OFF',
    tabs: {
      home: 'Home Guard',
      tech: 'About & Tech',
    },
    status: {
      SAFE: {
        label: 'Safe',
        shortTitle: 'All Calm at Home',
      },
      ATTENTION: {
        label: 'Attention',
        shortTitle: 'Safe · Monitoring',
      },
      DANGER: {
        label: 'Alert',
        shortTitle: 'Air Hazard · Call Now',
      },
    },
    statusHeadlineByReason: {
      BASELINE_STABLE: 'All Calm at Home',
      MILD_COOKING_FLUCTUATION: 'Brief Cooking · Safe',
      DEVICE_WARMUP_SUPPRESSED: 'Sensor Warming Up',
      RAW_SPIKE_UNFILTERED: 'Sudden Gas Spike!',
      SUSTAINED_HIGH_RISK: 'Air Hazard — Call Now',
      VIRTUAL_BACKUP_SAFE: 'Backup Guard · Air Calm',
      VIRTUAL_BACKUP_COOKING: 'Backup Guard · Mild',
      VIRTUAL_BACKUP_DANGER: 'Backup Hazard — Call Now',
    },
    aiCardTitle: 'AI Care Sentinel Agent',
    agentBadgeAi: 'Cloudflare AI',
    agentBadgeLocal: 'Built-in',
    dispatch: {
      countdownTitle: 'AI Ringing Owner (Auto-119 if No Reply)',
      ringingBadge: 'Ringing',
      mutedBadge: 'Muted',
      countdownSub: 's left before simulated 119 dispatch',
      cancelBtn: 'I Saw This · Cancel 119',
      dispatchedTitle: 'Auto-Dispatched to 119 Fire Dept (Simulated)',
      dispatchedBody: 'No family response detected. AI Agent automatically sent home location & sustained gas hazard telemetry to local 119 dispatch.',
      dispatchedMeta: 'Dispatch #ES-119-SIM · Status: Simulated Dispatch',
      cancelledText: 'Auto-119 cancelled. Please call your parents soon.',
      safeNote: 'AI confirmed: No 119 needed',
    },
    askAgent: {
      placeholder: 'Ask AI Agent (e.g., Should I call now?)',
      thinking: 'AI Agent thinking...',
      chips: ['Why this alert?', 'When does 119 trigger?', 'Is backup accurate?'],
    },
    ctaCall: 'Call Mom & Dad',
    ctaCallSent: 'Dialing Mom & Dad...',
    ctaAck: 'Got It',
    ctaAckDone: 'Acknowledged',
    pushAlert: {
      title: 'ElderSafe AI Sentinel · Urgent',
      sustainedBody: "Sustained air hazard at Parents' Home. Please call to check in.",
      unfilteredBody: 'Sudden gas spike detected! (Filter OFF — likely reboot false alarm)',
      backupDangerBody: 'Backup Guard detected an air hazard. Call your parents now.',
    },
    trend: {
      title: 'Indoor Air Stability',
      safeZone: 'Safe',
      watchZone: 'Watch',
      primarySource: 'Primary',
      backupSource: 'Backup',
      updatedAt: 'Updated',
    },
    guide: {
      title: 'How to Test This Prototype (3 Steps)',
      step1: 'Select "46h Reboot Spike" & toggle Smart Filter OFF → compare false red alarm vs. warm-up protection.',
      step2: 'Click the "Main CO Chip" on the sensor box to simulate hardware failure → Backup Array takes over.',
      step3: 'Switch to "Sustained Hazard" & press Play → Backup Guard still catches real danger and pushes an alert.',
    },
    sensorBox: {
      title: "Parents' Home Sensor Box (Sim)",
      wifiOk: 'Wi-Fi OK',
      powerWarmup: 'Warming Up',
      coChip: 'Main CO Chip',
      chipActive: 'Healthy',
      chipOffline: 'Offline / Fault',
      clickToToggleFault: 'Click to toggle fault',
      backupArray: 'Env & MOX Array',
      arrayStandby: 'Co-monitoring',
      arrayTakeover: 'Backup Active!',
      tempLabel: 'Temp',
    },
    controls: {
      scenariosTitle: 'Jump to Real Events (UCI Dataset)',
      timelineLabel: '24h Day Timeline (Auto Fast-Forward)',
      fastForwardBadge: '>> Fast-Forward (Calm)',
      realtimeBadge: '1x Event Detail',
      play: 'Play 24h Day',
      pause: 'Pause',
      guardrailLabel: 'Smart False-Alarm Filter',
      guardrailDesc: 'Suppresses cold-start reboot spikes',
      coFaultLabel: 'Simulate CO Sensor Fault',
      coFaultDesc: 'Seamless failover to Virtual Backup',
      rebootHint: 'Try turning Smart Filter OFF to see a classic false alarm!',
      on: 'ON',
      off: 'OFF',
      mobileDrawerToggle: 'Demo Guide, Sensor Box & 24h Timeline',
    },
    scenarios: {
      calm_morning: {
        title: 'Calm Morning',
        tag: '02-05 09:00',
        desc: 'Steady 24h baseline, zero alerts',
      },
      reboot_event: {
        title: '46h Reboot Spike',
        tag: '02-04 12:29',
        desc: '46.2h offline → CO spikes 918',
      },
      cooking_lunch: {
        title: 'Afternoon Cooking',
        tag: '02-04 14:14',
        desc: 'Later same day; mild rise, no alarm',
      },
      sustained_danger: {
        title: 'Sustained Hazard',
        tag: '01-21 13:06',
        desc: 'Genuine continuous climb',
      },
    },
    techPage: {
      title: 'About ElderSafe AI Sentinel',
      subtitle: 'Turning multi-sensor telemetry into instant family peace of mind',
      privacyTitle: 'Camera-Free & Dignified',
      privacyBody:
        'Zero cameras or microphones—only ambient gas and climate sensors protect kitchen and air safety while preserving senior privacy.',
      datasetTitle: 'Authentic Real-World Dataset',
      datasetRows: '416,153 readings (~20s intervals over 3 months)',
      datasetSource:
        'Built on EU Horizon 2020 UCI Machine Learning Repository (ID: 799) Single Elder Home Monitoring data, distilled offline into adaptive 24h static JSON timelines for instant Cloudflare Pages loading.',
      engine1Title: 'Unsupervised Anomaly Detection + Guardrails',
      engine1Badge: 'IsolationForest + Guardrail',
      engine1Body:
        'Trained on 340k baseline records (contamination = 0.01) without needing labeled accidents. Layered with disconnect detection (gap > 300s), a 10-min warm-up suppression window, and 3-point persistence to defeat the 2020-02-04 46.22h reboot false alarm (CO = 918).',
      engine1MetricLabel: 'High-CO (>300) Capture Rate',
      engine1MetricValue: '93.56%',
      engine2Title: 'Hardware Failover · Virtual Backup Sensor',
      engine2Badge: 'RandomForest / Linear Fallback',
      engine2Body:
        'If the physical CO sensor degrades or goes offline, ElderSafe seamlessly estimates CO risk from 6 stable environmental/MOX sensors plus MOX2 inverse-correlation cross-checks (r = -0.721) so real hazards still trigger red alerts.',
      engine2MetricLabel: '6-Sensor Backup RMSE / MAE',
      engine2MetricValue: '17.19 / 10.44',
      driftTitle: 'Engineering Insight: Eliminating Sensor Drift',
      driftBody:
        'Longitudinal EDA revealed severe downward drift in both CO2 sensors (CO2CosIR & CO2MG811), collapsing test R² to -0.8262 when included. Excluding drifting channels keeps long-term predictions reliable.',
      workerTitle: 'Cloud AI Extension (Cloudflare Workers Ready)',
      workerBody:
        'Care briefs are decoupled via CareAssistantAdapter. v1 runs locally at zero latency; v2 simply swaps in WorkerGeminiAdapter targeting a Cloudflare Pages Function (/api/care-brief) with Worker Secrets.',
      footerNote: 'Pure Static Architecture · Ready for Cloudflare Pages',
    },
  },
};
