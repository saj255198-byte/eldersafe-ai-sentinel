import type {
  Locale,
  ReasonCode,
  SafetyLevel,
  SensorMode,
} from '../types/telemetry';

export interface CareContextPayload {
  locale: Locale;
  safetyLevel: SafetyLevel;
  sensorMode: SensorMode;
  reasonCode: ReasonCode;
  disconnectHours?: number | null;
  warmupRemainingSec?: number;
  consecutiveAlertSec: number;
  localTime: string;
}

export interface CareAskPayload extends CareContextPayload {
  question: string;
  guardrailEnabled: boolean;
}

export interface CareAssistantResponse {
  headline: string;
  explanation: string;
  suggestedAction: string;
  ctaType: 'NONE' | 'ACKNOWLEDGE' | 'CALL_ELDER';
  source: 'mock' | 'llm-worker';
}

export interface CareAskResponse {
  answer: string;
  source: 'mock' | 'llm-worker';
}

export interface CareAssistantAdapter {
  generateBrief(payload: CareContextPayload): Promise<CareAssistantResponse>;
}
