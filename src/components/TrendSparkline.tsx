import type { EngineEvaluation, TelemetryPoint } from '../types/telemetry';
import type { Translations } from '../i18n/translations';

interface TrendSparklineProps {
  points: TelemetryPoint[];
  currentIndex: number;
  evaluation: EngineEvaluation;
  simulateCoFault: boolean;
  t: Translations;
}

/**
 * Calm, human-friendly air trend curve.
 * Deliberately hides intimidating engineering axis numbers on the home screen
 * and instead uses gentle Safe / Watch bands.
 */
export function TrendSparkline({
  points,
  currentIndex,
  evaluation,
  simulateCoFault,
  t,
}: TrendSparklineProps) {
  const width = 320;
  const height = 96;
  const padX = 8;
  const padY = 10;

  const series = points.map((p) =>
    simulateCoFault ? p.models.rfPredCo : p.sensors.co
  );

  // Use a stable visual scale (80 ~ 950) so normal baselines stay calm & flat near bottom,
  // cooking shows a gentle bump, and extreme events clearly rise into the watch zone.
  const minVal = 70;
  const maxVal = Math.max(420, Math.max(...series) + 40);

  const toX = (idx: number) =>
    padX + (idx / Math.max(1, points.length - 1)) * (width - padX * 2);
  const toY = (val: number) => {
    const clamped = Math.max(minVal, Math.min(maxVal, val));
    const ratio = (clamped - minVal) / (maxVal - minVal);
    return height - padY - ratio * (height - padY * 2);
  };

  const fullPath = series
    .map((v, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(v).toFixed(1)}`)
    .join(' ');

  const activeSlice = series.slice(0, currentIndex + 1);
  const activePath = activeSlice
    .map((v, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(v).toFixed(1)}`)
    .join(' ');

  const safeThresholdY = toY(280);
  const curX = toX(currentIndex);
  const curY = toY(series[currentIndex] ?? minVal);

  const strokeColor =
    evaluation.safetyLevel === 'DANGER'
      ? '#F43F5E'
      : evaluation.safetyLevel === 'ATTENTION'
      ? '#F59E0B'
      : '#10B981';

  return (
    <section className="rounded-3xl bg-white border border-stone-200/80 p-4 shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-bold text-stone-700">{t.trend.title}</h3>
        <span
          className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
            simulateCoFault
              ? 'bg-indigo-50 text-indigo-700'
              : 'bg-stone-100 text-stone-500'
          }`}
        >
          {simulateCoFault ? t.trend.backupSource : t.trend.primarySource}
        </span>
      </div>

      <div className="relative">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-24 overflow-visible"
          role="img"
          aria-label={t.trend.title}
        >
          {/* Watch Zone Band */}
          <rect
            x={padX}
            y={padY}
            width={width - padX * 2}
            height={Math.max(0, safeThresholdY - padY)}
            rx={8}
            fill="#FFF7ED"
          />
          {/* Safe Zone Band */}
          <rect
            x={padX}
            y={safeThresholdY}
            width={width - padX * 2}
            height={Math.max(0, height - padY - safeThresholdY)}
            rx={8}
            fill="#F0FDF4"
          />

          {/* Soft zone divider */}
          <line
            x1={padX}
            y1={safeThresholdY}
            x2={width - padX}
            y2={safeThresholdY}
            stroke="#E7E5E4"
            strokeDasharray="3 3"
            strokeWidth="1"
          />

          {/* Zone Labels */}
          <text x={padX + 6} y={padY + 12} fontSize="9" fill="#C2410C" opacity="0.7">
            {t.trend.watchZone}
          </text>
          <text
            x={padX + 6}
            y={height - padY - 5}
            fontSize="9"
            fill="#047857"
            opacity="0.7"
          >
            {t.trend.safeZone}
          </text>

          {/* Ghost full trajectory */}
          <path
            d={fullPath}
            fill="none"
            stroke="#D6D3D1"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Active trajectory up to currentIndex */}
          <path
            d={activePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Current point cursor */}
          <circle cx={curX} cy={curY} r="7" fill={strokeColor} opacity="0.22" />
          <circle
            cx={curX}
            cy={curY}
            r="4"
            fill={strokeColor}
            stroke="#FFFFFF"
            strokeWidth="2"
          />
        </svg>
      </div>
    </section>
  );
}
