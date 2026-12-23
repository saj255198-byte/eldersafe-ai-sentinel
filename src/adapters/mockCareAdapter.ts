import type {
  CareAskPayload,
  CareAskResponse,
  CareAssistantAdapter,
  CareAssistantResponse,
  CareContextPayload,
} from './careAssistant';

export class MockCareAdapter implements CareAssistantAdapter {
  async generateBrief(payload: CareContextPayload): Promise<CareAssistantResponse> {
    return buildLocalCareBrief(payload);
  }
}

export function buildLocalCareAskAnswer(payload: CareAskPayload): CareAskResponse {
  const { locale, safetyLevel, reasonCode, sensorMode, guardrailEnabled, question } = payload;
  const isZh = locale === 'zh-TW';
  const q = question.toLowerCase();

  if (isZh) {
    if (q.includes('119') || q.includes('消防') || q.includes('報案')) {
      if (safetyLevel === 'DANGER') {
        return {
          answer:
            '目前屬於高風險警示，若你在 10 秒內沒有點擊確認或打電話，AI 哨兵就會自動發送定位與異常報告給 119（模擬）。',
          source: 'mock',
        };
      }
      return {
        answer:
          '目前為安全／觀察狀態，AI 哨兵已排除煮飯油煙與設備重開機誤報，絕對不會隨便驚動 119 消防局。',
        source: 'mock',
      };
    }

    if (q.includes('故障') || q.includes('壞') || q.includes('備援') || sensorMode === 'VIRTUAL_BACKUP') {
      return {
        answer:
          sensorMode === 'VIRTUAL_BACKUP'
            ? '雖然 CO 主感測晶片目前離線，但我已改用屋內其他環境感測陣列交叉推估風險，守護完全沒中斷。'
            : '如果 CO 主晶片突然故障，系統會立刻切換到環境輔助陣列進行備援推估，真有危險依然會亮紅燈並通報。',
        source: 'mock',
      };
    }

    if (reasonCode === 'DEVICE_WARMUP_SUPPRESSED') {
      return {
        answer:
          '因為設備剛斷線 46.2 小時重新通電，感測器暖機時數值會短暫飆高。智慧防呆已幫你攔截這次假警報，所以只亮橘燈提醒。',
        source: 'mock',
      };
    }

    if (reasonCode === 'RAW_SPIKE_UNFILTERED') {
      return {
        answer:
          guardrailEnabled
            ? '已開啟智慧防呆，系統會自動過濾暖機雜訊。'
            : '因為你關掉了智慧防呆，系統把斷線重開機的瞬間暴衝當成真危險，才會連帶準備通報 119！',
        source: 'mock',
      };
    }

    if (safetyLevel === 'DANGER') {
      return {
        answer:
          '連線正常下偵測到氣體濃度持續攀升，建議馬上致電爸媽確認爐火；若未回應，AI 會自動協助通報 119。',
        source: 'mock',
      };
    }

    return {
      answer:
        reasonCode === 'MILD_COOKING_FLUCTUATION'
          ? '目前偵測到的是短暫煮飯油煙起伏，屬於正常生活節奏，不需要打擾爸媽。'
          : '目前台北老家空氣品質穩定、連線順暢，AI 哨兵持續待命中，你可以安心忙工作。',
      source: 'mock',
    };
  }

  // English fallback
  if (q.includes('119') || q.includes('fire') || q.includes('dispatch')) {
    return {
      answer:
        safetyLevel === 'DANGER'
          ? 'Because this is a high-risk alert, if you do not acknowledge within 10s, the AI Agent auto-dispatches a simulated 119 alert.'
          : 'Currently safe/watching—the AI Agent filtered out cooking or reboot noise and will NOT bother 119.',
      source: 'mock',
    };
  }
  if (sensorMode === 'VIRTUAL_BACKUP') {
    return {
      answer:
        'Main CO chip is offline, so Backup Array is actively estimating risk from surrounding environmental sensors.',
      source: 'mock',
    };
  }
  return {
    answer:
      safetyLevel === 'DANGER'
        ? 'Sustained hazard detected. Call your parents now, or the AI Agent will auto-escalate to 119.'
        : 'Home air looks calm and within daily patterns. The AI Agent is quietly watching over things.',
    source: 'mock',
  };
}

export function buildLocalCareBrief(payload: CareContextPayload): CareAssistantResponse {
  const { locale, reasonCode, disconnectHours, warmupRemainingSec } = payload;
  const isZh = locale === 'zh-TW';
  const hrsText = disconnectHours ? `${disconnectHours.toFixed(1)}` : '46.2';
  const minsLeft = warmupRemainingSec ? Math.max(1, Math.ceil(warmupRemainingSec / 60)) : 5;

  if (isZh) {
    switch (reasonCode) {
      case 'BASELINE_STABLE':
        return {
          headline: '空氣品質穩定，安心上班就好',
          explanation: '室內空氣維持日常基準，連線正常。',
          suggestedAction: '不用打擾爸媽。',
          ctaType: 'NONE',
          source: 'mock',
        };
      case 'MILD_COOKING_FLUCTUATION':
        return {
          headline: '剛才像在煮飯，已濾除誤報',
          explanation: '空氣有短暫油煙起伏，非氣體外洩，系統保持靜音。',
          suggestedAction: '持續觀察中，無須緊張。',
          ctaType: 'ACKNOWLEDGE',
          source: 'mock',
        };
      case 'DEVICE_WARMUP_SUPPRESSED':
        return {
          headline: '重開機暖機中，不是外洩',
          explanation: `斷線 ${hrsText} 小時後剛通電，已自動擋下開機假警報（約 ${minsLeft} 分鐘後穩定）。`,
          suggestedAction: '不用急著打電話，也不會誤報 119。',
          ctaType: 'ACKNOWLEDGE',
          source: 'mock',
        };
      case 'RAW_SPIKE_UNFILTERED':
        return {
          headline: '偵測瞬間暴衝（未開防呆）',
          explanation: `斷線 ${hrsText} 小時剛重連，未過濾的讀數直接觸發紅燈，極可能是暖機誤報。`,
          suggestedAction: '試著開啟「智慧防呆過濾」避免誤報 119！',
          ctaType: 'CALL_ELDER',
          source: 'mock',
        };
      case 'SUSTAINED_HIGH_RISK':
        return {
          headline: '空氣持續異常，請馬上聯絡',
          explanation: '連線正常下濃度持續攀升，不像日常煮飯或設備誤報。',
          suggestedAction: '請立即致電確認爐火，若未回應將自動通報 119。',
          ctaType: 'CALL_ELDER',
          source: 'mock',
        };
      case 'VIRTUAL_BACKUP_SAFE':
        return {
          headline: '主感測器異常，已切換備援',
          explanation: '已改由其他環境感測器接手推估，目前空氣穩定。',
          suggestedAction: '守護未中斷，週末回家再檢查硬體即可。',
          ctaType: 'ACKNOWLEDGE',
          source: 'mock',
        };
      case 'VIRTUAL_BACKUP_COOKING':
        return {
          headline: '備援守護中・輕微日常油煙',
          explanation: '備援系統偵測到短暫起伏，符合正常下廚節奏。',
          suggestedAction: '目前安全，持續監看中。',
          ctaType: 'ACKNOWLEDGE',
          source: 'mock',
        };
      case 'VIRTUAL_BACKUP_DANGER':
        return {
          headline: '備援偵測到高風險，請立刻聯絡',
          explanation: '主感測器雖離線，備援系統仍交叉確認空氣持續異常。',
          suggestedAction: '請馬上打電話確認，未回應將自動通報 119。',
          ctaType: 'CALL_ELDER',
          source: 'mock',
        };
    }
  }

  switch (reasonCode) {
    case 'BASELINE_STABLE':
      return {
        headline: 'Air is calm and steady',
        explanation: 'Indoor air is within the daily baseline with steady connection.',
        suggestedAction: 'No need to check in right now.',
        ctaType: 'NONE',
        source: 'mock',
      };
    case 'MILD_COOKING_FLUCTUATION':
      return {
        headline: 'Brief cooking noticed · Quietly filtered',
        explanation: 'Gentle rise matches normal cooking; alarm stayed silent.',
        suggestedAction: 'No action needed.',
        ctaType: 'ACKNOWLEDGE',
        source: 'mock',
      };
    case 'DEVICE_WARMUP_SUPPRESSED':
      return {
        headline: 'Sensor warming up, not a leak',
        explanation: `Reconnected after ${hrsText}h offline. Cold-start spike safely suppressed (~${minsLeft}m left).`,
        suggestedAction: 'No need to rush a call or alert 119.',
        ctaType: 'ACKNOWLEDGE',
        source: 'mock',
      };
    case 'RAW_SPIKE_UNFILTERED':
      return {
        headline: 'Sudden spike (Filter OFF)',
        explanation: `Unfiltered cold-start spike after ${hrsText}h offline triggered a false red alert.`,
        suggestedAction: 'Turn Smart Filter ON to prevent false 119 dispatch.',
        ctaType: 'CALL_ELDER',
        source: 'mock',
      };
    case 'SUSTAINED_HIGH_RISK':
      return {
        headline: 'Sustained hazard — call now',
        explanation: 'Continuous climb with steady link, beyond normal cooking.',
        suggestedAction: 'Call now; auto-dispatches 119 if unattended.',
        ctaType: 'CALL_ELDER',
        source: 'mock',
      };
    case 'VIRTUAL_BACKUP_SAFE':
      return {
        headline: 'Main sensor offline · Backup active',
        explanation: 'Multi-sensor backup took over smoothly; home air is calm.',
        suggestedAction: 'Protection stays active.',
        ctaType: 'ACKNOWLEDGE',
        source: 'mock',
      };
    case 'VIRTUAL_BACKUP_COOKING':
      return {
        headline: 'Backup active · Mild cooking',
        explanation: 'Backup estimation noticed brief non-hazardous activity.',
        suggestedAction: 'Monitoring smoothly.',
        ctaType: 'ACKNOWLEDGE',
        source: 'mock',
      };
    case 'VIRTUAL_BACKUP_DANGER':
      return {
        headline: 'Backup detected danger — call now',
        explanation: 'Backup sensors cross-confirmed a sustained air hazard.',
        suggestedAction: 'Call now; auto-dispatches 119 if unattended.',
        ctaType: 'CALL_ELDER',
        source: 'mock',
      };
  }
}
