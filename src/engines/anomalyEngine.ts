import type {
  EngineEvaluation,
  EngineOptions,
  LinearWeights,
  ReasonCode,
  SafetyLevel,
  SensorMode,
  TelemetryPoint,
} from '../types/telemetry';
import { evaluateVirtualSensor } from './virtualSensorEngine';

export const DISCONNECT_GAP_THRESHOLD_SEC = 300; // 5 minutes
export const WARMUP_WINDOW_SEC = 600; // 10 minutes after reconnect
export const PERSISTENCE_MIN_POINTS = 3; // ~60 seconds of consecutive anomalies

/**
 * Inspects the sequence up to `currentIndex` to find whether we are currently
 * inside a post-disconnect warm-up window (gap_seconds > 300s within the last 600s).
 */
function detectWarmupState(
  points: TelemetryPoint[],
  currentIndex: number
): { isWarmup: boolean; warmupRemainingSec: number; disconnectHours: number | null } {
  const currentTs = new Date(points[currentIndex].tsUtc).getTime();

  for (let i = currentIndex; i >= 0; i--) {
    const p = points[i];
    if (p.gapSeconds > DISCONNECT_GAP_THRESHOLD_SEC) {
      const reconnectTs = new Date(p.tsUtc).getTime();
      const elapsedSec = Math.max(0, (currentTs - reconnectTs) / 1000);
      const disconnectHours = Math.round((p.gapSeconds / 3600) * 100) / 100;

      if (elapsedSec <= WARMUP_WINDOW_SEC) {
        return {
          isWarmup: true,
          warmupRemainingSec: Math.max(0, Math.round(WARMUP_WINDOW_SEC - elapsedSec)),
          disconnectHours,
        };
      }
      return {
        isWarmup: false,
        warmupRemainingSec: 0,
        disconnectHours,
      };
    }
  }

  return { isWarmup: false, warmupRemainingSec: 0, disconnectHours: null };
}

/**
 * Counts consecutive anomalous points ending at `currentIndex`.
 */
function countConsecutiveAnomalies(
  points: TelemetryPoint[],
  currentIndex: number,
  isBackupMode: boolean,
  weights: LinearWeights
): number {
  let count = 0;
  for (let i = currentIndex; i >= 0; i--) {
    const p = points[i];
    if (isBackupMode) {
      const virtualRes = evaluateVirtualSensor(p, weights);
      if (virtualRes.isBackupHighRisk) {
        count++;
      } else {
        break;
      }
    } else {
      if (p.models.isoAnomaly === -1 || p.sensors.co >= 300) {
        count++;
      } else {
        break;
      }
    }
  }
  return count;
}

/**
 * Converts effective CO into a calm 0-100 friendly visual air-quality score
 * (higher = cleaner/safer) so families never need to interpret raw gas units.
 */
function computeAirScorePercent(effectiveCo: number, isWarmupSuppressed: boolean): number {
  if (isWarmupSuppressed) return 76;
  if (effectiveCo <= 130) return 96;
  if (effectiveCo <= 180) return 86;
  if (effectiveCo <= 280) return 72;
  if (effectiveCo <= 450) return 42;
  return 18;
}

/**
 * Dual-AI Orchestrator: combines Engine A (IsolationForest + anti-false-alarm guardrails)
 * and Engine B (Virtual Backup Sensor) into a deterministic EngineEvaluation.
 */
export function evaluateTelemetryAt(
  points: TelemetryPoint[],
  currentIndex: number,
  options: EngineOptions,
  weights: LinearWeights
): EngineEvaluation {
  const safeIdx = Math.max(0, Math.min(currentIndex, points.length - 1));
  const point = points[safeIdx];

  const virtualRes = evaluateVirtualSensor(point, weights);
  const coMissing =
    point.sensors.co === null ||
    point.sensors.co === undefined ||
    Number.isNaN(point.sensors.co);

  const sensorMode: SensorMode =
    options.simulateCoFault || coMissing ? 'VIRTUAL_BACKUP' : 'PRIMARY';

  const effectiveCo =
    sensorMode === 'VIRTUAL_BACKUP' ? virtualRes.estimatedCo : point.sensors.co;

  const { isWarmup, warmupRemainingSec, disconnectHours } = detectWarmupState(
    points,
    safeIdx
  );

  const consecutiveAnomalies = countConsecutiveAnomalies(
    points,
    safeIdx,
    sensorMode === 'VIRTUAL_BACKUP',
    weights
  );

  const rawPrimaryAnomaly =
    point.models.isoAnomaly === -1 || point.sensors.co >= 300;

  let safetyLevel: SafetyLevel = 'SAFE';
  let reasonCode: ReasonCode = 'BASELINE_STABLE';
  let isPotentialFalseAlarm = false;

  // 1. Virtual Backup Mode branch
  if (sensorMode === 'VIRTUAL_BACKUP') {
    if (options.guardrailEnabled && isWarmup) {
      safetyLevel = 'ATTENTION';
      reasonCode = 'DEVICE_WARMUP_SUPPRESSED';
    } else if (
      virtualRes.isBackupHighRisk &&
      (!options.guardrailEnabled || consecutiveAnomalies >= PERSISTENCE_MIN_POINTS)
    ) {
      safetyLevel = 'DANGER';
      reasonCode = 'VIRTUAL_BACKUP_DANGER';
    } else if (point.sensors.co >= 175 && !isWarmup) {
      // Mild cooking fluctuation while on backup
      safetyLevel = 'ATTENTION';
      reasonCode = 'VIRTUAL_BACKUP_COOKING';
    } else {
      safetyLevel = 'ATTENTION';
      reasonCode = 'VIRTUAL_BACKUP_SAFE';
    }
  } else {
    // 2. Primary Sensor Mode branch
    if (options.guardrailEnabled) {
      if (isWarmup && (rawPrimaryAnomaly || point.sensors.co >= 220)) {
        // Core Anti-False-Alarm Guardrail: suppress cold-start reboot spike!
        safetyLevel = 'ATTENTION';
        reasonCode = 'DEVICE_WARMUP_SUPPRESSED';
      } else if (isWarmup) {
        safetyLevel = 'ATTENTION';
        reasonCode = 'DEVICE_WARMUP_SUPPRESSED';
      } else if (consecutiveAnomalies >= PERSISTENCE_MIN_POINTS) {
        safetyLevel = 'DANGER';
        reasonCode = 'SUSTAINED_HIGH_RISK';
      } else if (point.sensors.co >= 175) {
        safetyLevel = 'ATTENTION';
        reasonCode = 'MILD_COOKING_FLUCTUATION';
      } else {
        safetyLevel = 'SAFE';
        reasonCode = 'BASELINE_STABLE';
      }
    } else {
      // Guardrail OFF: raw IsolationForest / threshold alerts pass straight through
      if (rawPrimaryAnomaly) {
        safetyLevel = 'DANGER';
        reasonCode = isWarmup ? 'RAW_SPIKE_UNFILTERED' : 'SUSTAINED_HIGH_RISK';
        isPotentialFalseAlarm = isWarmup;
      } else if (point.sensors.co >= 175) {
        safetyLevel = 'ATTENTION';
        reasonCode = 'MILD_COOKING_FLUCTUATION';
      } else {
        safetyLevel = 'SAFE';
        reasonCode = 'BASELINE_STABLE';
      }
    }
  }

  const airScorePercent = computeAirScorePercent(
    effectiveCo,
    reasonCode === 'DEVICE_WARMUP_SUPPRESSED'
  );

  return {
    safetyLevel,
    sensorMode,
    reasonCode,
    effectiveCo,
    virtualCo: virtualRes.estimatedCo,
    lrFallbackCo: virtualRes.lrFallbackCo,
    isWarmup,
    warmupRemainingSec,
    disconnectHours,
    consecutiveAnomalies,
    isPotentialFalseAlarm,
    airScorePercent,
  };
}
