import type { LinearWeights, SensorReadings, TelemetryPoint } from '../types/telemetry';

export interface VirtualSensorResult {
  estimatedCo: number;
  lrFallbackCo: number;
  isBackupHighRisk: boolean;
  isBackupMildRise: boolean;
}

/**
 * Pure client-side Linear Regression fallback using the 6 stable non-drifting sensors
 * (temperature, humidity, MOX1-4), excluding drifting CO2 sensors.
 */
export function predictLinearCo(
  sensors: SensorReadings,
  weights: LinearWeights
): number {
  const raw =
    weights.intercept +
    weights.temp * sensors.temp +
    weights.hum * sensors.hum +
    weights.mox1 * sensors.mox1 +
    weights.mox2 * sensors.mox2 +
    weights.mox3 * sensors.mox3 +
    weights.mox4 * sensors.mox4;
  return Math.max(0, Math.round(raw * 10) / 10);
}

/**
 * Engine B: Virtual Backup CO Sensor
 * Activated when the physical CO sensor fails or is simulated offline.
 * Combines the RandomForest 6-sensor prediction (with client-side LR fallback)
 * and MOX2 inverse-correlation cross-check (r = -0.721).
 */
export function evaluateVirtualSensor(
  point: TelemetryPoint,
  weights: LinearWeights
): VirtualSensorResult {
  const lrFallbackCo = predictLinearCo(point.sensors, weights);
  const estimatedCo =
    typeof point.models.rfPredCo === 'number' && !Number.isNaN(point.models.rfPredCo)
      ? point.models.rfPredCo
      : lrFallbackCo;

  const mox2Dropped = point.sensors.mox2 < 620;
  const isBackupHighRisk =
    estimatedCo >= 260 || (estimatedCo >= 195 && mox2Dropped);
  const isBackupMildRise = !isBackupHighRisk && estimatedCo >= 150;

  return {
    estimatedCo,
    lrFallbackCo,
    isBackupHighRisk,
    isBackupMildRise,
  };
}
