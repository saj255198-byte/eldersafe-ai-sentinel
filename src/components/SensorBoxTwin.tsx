import {
  Activity,
  BookOpen,
  Cpu,
  FastForward,
  Flame,
  Pause,
  Play,
  Shield,
  Sparkles,
  Sun,
  UtensilsCrossed,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';
import type { EngineEvaluation, ScenarioId, TelemetryPoint } from '../types/telemetry';
import type { Translations } from '../i18n/translations';

interface SensorBoxTwinProps {
  activeScenario: ScenarioId;
  onSelectScenario: (id: ScenarioId) => void;
  currentIndex: number;
  maxIndex: number;
  onSeek: (idx: number) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  guardrailEnabled: boolean;
  onToggleGuardrail: () => void;
  simulateCoFault: boolean;
  onToggleCoFault: () => void;
  evaluation: EngineEvaluation;
  currentPoint: TelemetryPoint;
  timelineDate: string;
  t: Translations;
  compact?: boolean;
}

const SCENARIO_ORDER: ScenarioId[] = [
  'calm_morning',
  'reboot_event',
  'cooking_lunch',
  'sustained_danger',
];

const SCENARIO_ICONS: Record<ScenarioId, typeof Sun> = {
  calm_morning: Sun,
  reboot_event: WifiOff,
  cooking_lunch: UtensilsCrossed,
  sustained_danger: Flame,
};

export function SensorBoxTwin({
  activeScenario,
  onSelectScenario,
  currentIndex,
  maxIndex,
  onSeek,
  isPlaying,
  onTogglePlay,
  guardrailEnabled,
  onToggleGuardrail,
  simulateCoFault,
  onToggleCoFault,
  evaluation,
  currentPoint,
  timelineDate,
  t,
  compact = false,
}: SensorBoxTwinProps) {
  const { safetyLevel, isWarmup, sensorMode } = evaluation;
  const isBackup = sensorMode === 'VIRTUAL_BACKUP';

  const ledColor =
    safetyLevel === 'DANGER'
      ? 'bg-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.9)]'
      : safetyLevel === 'ATTENTION'
      ? 'bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.9)]'
      : 'bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.9)]';

  return (
    <div className={compact ? 'space-y-3' : 'space-y-3.5'}>
      {/* 1. Quick 3-Step Verification Guide */}
      <div className="rounded-2xl bg-white/90 border border-stone-200/90 p-3 shadow-xs">
        <div className="flex items-center gap-1.5 text-xs font-bold text-stone-800 mb-1.5">
          <BookOpen className="h-3.5 w-3.5 text-emerald-600" />
          <span>{t.guide.title}</span>
        </div>
        <ol className="space-y-1 text-[11px] text-stone-600 leading-snug list-decimal list-inside">
          <li>{t.guide.step1}</li>
          <li>{t.guide.step2}</li>
          <li>{t.guide.step3}</li>
        </ol>
      </div>

      {/* 2. Physical Home Sensor Box with Real Product Photo */}
      <div className="rounded-3xl bg-gradient-to-b from-[#FAF8F4] to-[#F1EDE4] border border-stone-200/90 p-3.5 shadow-sm">
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full transition-all ${ledColor}`} />
            <span className="text-xs font-bold text-stone-800 tracking-tight">
              {t.sensorBox.title}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/90 border border-stone-200 px-2 py-0.5 text-[10px] font-medium text-stone-600">
            {isWarmup ? (
              <>
                <Zap className="h-3 w-3 text-amber-500" />
                {t.sensorBox.powerWarmup}
              </>
            ) : (
              <>
                <Wifi className="h-3 w-3 text-emerald-600" />
                {t.sensorBox.wifiOk}
              </>
            )}
          </span>
        </div>

        {/* Product Image + Interactive Hardware Chips */}
        <div className="flex items-center gap-3 mb-2.5">
          <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-2xl border border-stone-200/80 bg-stone-100">
            <img
              src="/images/sensor-box.jpg"
              alt={t.sensorBox.title}
              className="h-full w-full object-cover"
            />
            <span
              className={`absolute bottom-2 left-2 h-2.5 w-2.5 rounded-full ring-2 ring-white transition-all ${ledColor}`}
            />
          </div>

          <div className="flex-1 grid grid-cols-1 gap-1.5 min-w-0">
            {/* Chip 1: Physical CO Sensor */}
            <button
              type="button"
              onClick={onToggleCoFault}
              className={`text-left rounded-xl border px-2.5 py-1.5 transition-all cursor-pointer ${
                simulateCoFault
                  ? 'bg-rose-50/90 border-rose-300 border-dashed'
                  : 'bg-white border-stone-200/90 hover:border-stone-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold text-stone-700 truncate">
                  {t.sensorBox.coChip}
                </span>
                <span
                  className={`text-[10px] font-bold ${
                    simulateCoFault ? 'text-rose-600' : 'text-emerald-600'
                  }`}
                >
                  {simulateCoFault ? t.sensorBox.chipOffline : t.sensorBox.chipActive}
                </span>
              </div>
              <p className="text-[9.5px] text-stone-400">
                {t.sensorBox.clickToToggleFault}
              </p>
            </button>

            {/* Chip 2: Backup Environmental Array */}
            <div
              className={`rounded-xl border px-2.5 py-1.5 transition-all ${
                isBackup
                  ? 'bg-indigo-50/90 border-indigo-300'
                  : 'bg-white/80 border-stone-200/70'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold text-stone-700 truncate">
                  {t.sensorBox.backupArray}
                </span>
                <span
                  className={`text-[10px] font-bold ${
                    isBackup ? 'text-indigo-700' : 'text-stone-500'
                  }`}
                >
                  {isBackup ? t.sensorBox.arrayTakeover : t.sensorBox.arrayStandby}
                </span>
              </div>
              <p className="text-[9.5px] text-stone-400">
                {t.sensorBox.tempLabel} {currentPoint.sensors.temp.toFixed(1)}°C
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Chronological Event Bookmarks */}
      <div>
        <p className="text-xs font-bold text-stone-600 mb-1.5 flex items-center gap-1.5">
          <Activity className="h-3.5 w-3.5 text-stone-500" />
          {t.controls.scenariosTitle}
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {SCENARIO_ORDER.map((id) => {
            const Icon = SCENARIO_ICONS[id];
            const info = t.scenarios[id];
            const selected = activeScenario === id;
            const isKey = id === 'reboot_event';

            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectScenario(id)}
                className={`text-left rounded-2xl border p-2.5 transition-all cursor-pointer ${
                  selected
                    ? 'border-stone-900 bg-stone-900 text-white shadow-sm'
                    : 'border-stone-200/90 bg-white hover:border-stone-300 text-stone-800'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${
                      selected
                        ? isKey
                          ? 'text-amber-300'
                          : 'text-emerald-300'
                        : isKey
                        ? 'text-amber-600'
                        : 'text-stone-500'
                    }`}
                  />
                  <span className="text-[11.5px] font-bold truncate">{info.title}</span>
                </div>
                <div className="mt-0.5 flex items-center justify-between gap-1">
                  <span
                    className={`text-[9.5px] font-mono ${
                      selected ? 'text-stone-300' : 'text-stone-400'
                    }`}
                  >
                    {info.tag}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. 24-Hour Adaptive-Speed Timeline */}
      <div className="rounded-2xl bg-white border border-stone-200/80 px-3.5 py-2.5">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] font-bold text-stone-700">
            {timelineDate} · {t.controls.timelineLabel}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onTogglePlay}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-stone-900 hover:bg-stone-800 text-white transition-colors cursor-pointer"
            aria-label={isPlaying ? t.controls.pause : t.controls.play}
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
          </button>

          <div className="flex-1">
            <input
              type="range"
              min={0}
              max={Math.max(0, maxIndex)}
              value={currentIndex}
              onChange={(e) => onSeek(Number(e.target.value))}
              className="timeline-slider w-full"
              aria-label={t.controls.timelineLabel}
            />
            <div className="flex justify-between text-[9px] font-mono text-stone-400 mt-0.5">
              <span>00:00</span>
              <span>06:00</span>
              <span>12:00</span>
              <span>18:00</span>
              <span>24:00</span>
            </div>
          </div>
        </div>

        <div className="mt-1.5 flex items-center justify-between text-[10.5px]">
          <span className="font-mono font-semibold text-stone-700">
            {currentPoint.localDate} {currentPoint.localTime.slice(0, 5)}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              currentPoint.isFastForward
                ? 'bg-stone-100 text-stone-500'
                : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}
          >
            <FastForward className="h-2.5 w-2.5" />
            {currentPoint.isFastForward
              ? t.controls.fastForwardBadge
              : t.controls.realtimeBadge}
          </span>
        </div>
      </div>

      {/* 5. Interactive Guardrail & CO Fault Switches */}
      <div className="space-y-2">
        {activeScenario === 'reboot_event' && guardrailEnabled && !compact && (
          <div className="flex items-center gap-2 rounded-2xl bg-amber-50 border border-amber-200/90 px-3 py-2 text-[11px] font-medium text-amber-900">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span>{t.controls.rebootHint}</span>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 rounded-2xl bg-white border border-stone-200/80 p-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
                guardrailEnabled
                  ? 'bg-emerald-50 text-emerald-600'
                  : 'bg-rose-50 text-rose-500'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-bold text-stone-900">
                  {t.controls.guardrailLabel}
                </p>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                    guardrailEnabled
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {guardrailEnabled ? t.controls.on : t.controls.off}
                </span>
              </div>
              <p className="text-[10px] text-stone-500 leading-snug">
                {t.controls.guardrailDesc}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={guardrailEnabled}
            onClick={onToggleGuardrail}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
              guardrailEnabled ? 'bg-emerald-500' : 'bg-stone-300'
            }`}
          >
            <span
              className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-sm transition-transform ${
                guardrailEnabled ? 'translate-x-5.5' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl bg-white border border-stone-200/80 p-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ${
                simulateCoFault
                  ? 'bg-indigo-50 text-indigo-600'
                  : 'bg-stone-100 text-stone-500'
              }`}
            >
              <Cpu className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-bold text-stone-900">
                  {t.controls.coFaultLabel}
                </p>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                    simulateCoFault
                      ? 'bg-indigo-100 text-indigo-800'
                      : 'bg-stone-100 text-stone-500'
                  }`}
                >
                  {simulateCoFault ? t.controls.on : t.controls.off}
                </span>
              </div>
              <p className="text-[10px] text-stone-500 leading-snug">
                {t.controls.coFaultDesc}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={simulateCoFault}
            onClick={onToggleCoFault}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
              simulateCoFault ? 'bg-indigo-500' : 'bg-stone-300'
            }`}
          >
            <span
              className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-sm transition-transform ${
                simulateCoFault ? 'translate-x-5.5' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>
    </div>
  );
}
