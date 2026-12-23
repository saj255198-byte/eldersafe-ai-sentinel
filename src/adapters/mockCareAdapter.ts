import type {
  CareAssistantAdapter,
  CareAssistantResponse,
  CareContextPayload,
} from './careAssistant';

export class MockCareAdapter implements CareAssistantAdapter {
  async generateBrief(payload: CareContextPayload): Promise<CareAssistantResponse> {
    return buildLocalCareBrief(payload);
  }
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
          suggestedAction: '不用急著打電話，有空再看家裡插座即可。',
          ctaType: 'ACKNOWLEDGE',
          source: 'mock',
        };
      case 'RAW_SPIKE_UNFILTERED':
        return {
          headline: '偵測瞬間暴衝（未開防呆）',
          explanation: `斷線 ${hrsText} 小時剛重連，未過濾的讀數直接觸發紅燈，極可能是暖機誤報。`,
          suggestedAction: '試著開啟「智慧防呆過濾」對比差異。',
          ctaType: 'CALL_ELDER',
          source: 'mock',
        };
      case 'SUSTAINED_HIGH_RISK':
        return {
          headline: '空氣持續異常，請馬上聯絡',
          explanation: '連線正常下濃度持續攀升，不像日常煮飯或設備誤報。',
          suggestedAction: '請立即致電確認爐火與通風。',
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
          suggestedAction: '請馬上打電話確認爸媽平安與爐火狀況。',
          ctaType: 'CALL_ELDER',
          source: 'mock',
        };
    }
  }

  // English (en-US)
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
        suggestedAction: 'No need to rush a call.',
        ctaType: 'ACKNOWLEDGE',
        source: 'mock',
      };
    case 'RAW_SPIKE_UNFILTERED':
      return {
        headline: 'Sudden spike (Filter OFF)',
        explanation: `Unfiltered cold-start spike after ${hrsText}h offline triggered a false red alert.`,
        suggestedAction: 'Turn Smart Filter ON to see the difference.',
        ctaType: 'CALL_ELDER',
        source: 'mock',
      };
    case 'SUSTAINED_HIGH_RISK':
      return {
        headline: 'Sustained hazard — call now',
        explanation: 'Continuous climb with steady link, beyond normal cooking.',
        suggestedAction: 'Call parents to check the stove & open a window.',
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
        suggestedAction: 'Call parents immediately to check safety.',
        ctaType: 'CALL_ELDER',
        source: 'mock',
      };
  }
}
