export type Locale = 'zh-TW' | 'en-US';

export type ScenarioId =
  | 'calm_morning'
  | 'cooking_lunch'
  | 'reboot_event'
  | 'sustained_danger';

export type TimelineId = 'calm_day' | 'reboot_cook_day' | 'danger_day';

export type SafetyLevel = 'SAFE' | 'ATTENTION' | 'DANGER';

export type SensorMode = 'PRIMARY' | 'VIRTUAL_BACKUP';

export type ReasonCode =
  | 'BASELINE_STABLE'
  | 'MILD_COOKING_FLUCTUATION'
  | 'DEVICE_WARMUP_SUPPRESSED'
  | 'RAW_SPIKE_UNFILTERED'
  | 'SUSTAINED_HIGH_RISK'
  | 'VIRTUAL_BACKUP_SAFE'
  | 'VIRTUAL_BACKUP_COOKING'
  | 'VIRTUAL_BACKUP_DANGER';

export interface SensorReadings {
  temp: number;
  hum: number;
  mox1: number;
  mox2: number;
  mox3: number;
  mox4: number;
  co: number;
}

export interface PrecomputedModelOutputs {
  isoScore: number;
  isoAnomaly: -1 | 1;
  rfPredCo: number;
}

export interface TelemetryPoint {
  id: number;
  tsUtc: string;
  localDate: string;
  localTime: string;
  gapSeconds: number;
  isFastForward?: boolean;
  sensors: SensorReadings;
  models: PrecomputedModelOutputs;
}

export interface TimelineDataset {
  id: TimelineId;
  date: string;
  points: TelemetryPoint[];
}

export interface PresetJump {
  timelineId: TimelineId;
  pointIndex: number;
}

export interface LinearWeights {
  intercept: number;
  temp: number;
  hum: number;
  mox1: number;
  mox2: number;
  mox3: number;
  mox4: number;
}

export interface ModelMeta {
  isoContamination: number;
  isoHighCoCaptureRate: number;
  rfMetrics: { mae: number; rmse: number; r2: number };
  lrMetrics: { mae: number; rmse: number; r2: number };
  lrWeights: LinearWeights;
}

export interface ScenariosPayload {
  generatedAt: string;
  dataset: {
    name: string;
    totalRows: number;
    trainRows: number;
    testRows: number;
  };
  modelMeta: ModelMeta;
  presets: Record<ScenarioId, PresetJump>;
  timelines: TimelineDataset[];
}

export interface EngineOptions {
  guardrailEnabled: boolean;
  simulateCoFault: boolean;
}

export interface EngineEvaluation {
  safetyLevel: SafetyLevel;
  sensorMode: SensorMode;
  reasonCode: ReasonCode;
  effectiveCo: number;
  virtualCo: number;
  lrFallbackCo: number;
  isWarmup: boolean;
  warmupRemainingSec: number;
  disconnectHours: number | null;
  consecutiveAnomalies: number;
  isPotentialFalseAlarm: boolean;
  airScorePercent: number;
}
