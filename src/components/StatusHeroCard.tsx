import { AlertTriangle, CheckCircle2, ShieldAlert, ShieldCheck, Wrench } from 'lucide-react';
import type { EngineEvaluation } from '../types/telemetry';
import type { Translations } from '../i18n/translations';

interface StatusHeroCardProps {
  evaluation: EngineEvaluation;
  localDate: string;
  localTime: string;
  t: Translations;
}

export function StatusHeroCard({
  evaluation,
  localDate,
  localTime,
  t,
}: StatusHeroCardProps) {
  const { safetyLevel, sensorMode, reasonCode, isWarmup, isPotentialFalseAlarm } =
    evaluation;

  const theme = {
    SAFE: {
      cardBg: 'bg-gradient-to-br from-[#ECF9F2] via-[#F4FBF7] to-[#FFFFFF]',
      border: 'border-emerald-200/80',
      ringOuter: 'bg-emerald-400/30',
      ringInner: 'bg-emerald-500 text-white shadow-emerald-500/30',
      pillBg: 'bg-emerald-100 text-emerald-800',
      titleColor: 'text-emerald-950',
      Icon: ShieldCheck,
    },
    ATTENTION: {
      cardBg: 'bg-gradient-to-br from-[#FFF6E6] via-[#FFFBF2] to-[#FFFFFF]',
      border: 'border-amber-200/90',
      ringOuter: 'bg-amber-400/30',
      ringInner: 'bg-amber-500 text-white shadow-amber-500/30',
      pillBg: 'bg-amber-100 text-amber-900',
      titleColor: 'text-amber-950',
      Icon: isWarmup ? Wrench : AlertTriangle,
    },
    DANGER: {
      cardBg: 'bg-gradient-to-br from-[#FFF0EE] via-[#FFF7F6] to-[#FFFFFF]',
      border: 'border-rose-200',
      ringOuter: 'bg-rose-400/35',
      ringInner: 'bg-rose-500 text-white shadow-rose-500/35',
      pillBg: 'bg-rose-100 text-rose-800',
      titleColor: 'text-rose-950',
      Icon: ShieldAlert,
    },
  }[safetyLevel];

  const Icon = theme.Icon;
  const headline =
    t.statusHeadlineByReason[reasonCode] ?? t.status[safetyLevel].shortTitle;

  return (
    <section
      className={`relative overflow-hidden rounded-3xl border ${theme.border} ${theme.cardBg} p-5 shadow-sm transition-all duration-300`}
    >
      {/* Top Badges Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${theme.pillBg}`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              safetyLevel === 'SAFE'
                ? 'bg-emerald-500'
                : safetyLevel === 'ATTENTION'
                ? 'bg-amber-500'
                : 'bg-rose-500 animate-ping'
            }`}
          />
          {t.status[safetyLevel].label}
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          {sensorMode === 'VIRTUAL_BACKUP' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
              <CheckCircle2 className="h-3 w-3" />
              {t.backupBadge}
            </span>
          )}
          {isWarmup && safetyLevel === 'ATTENTION' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100/80 border border-amber-200 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
              {t.warmupBadge}
            </span>
          )}
          {isPotentialFalseAlarm && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 border border-rose-300 px-2.5 py-0.5 text-[11px] font-semibold text-rose-800">
              {t.unfilteredBadge}
            </span>
          )}
        </div>
      </div>

      {/* Central Visual Halo + Human-Friendly Verdict */}
      <div className="flex flex-col items-center text-center py-1">
        <div className="relative flex items-center justify-center mb-3.5">
          <span
            className={`absolute h-20 w-20 rounded-full ${theme.ringOuter} animate-gentle-pulse`}
          />
          <div
            className={`relative flex h-16 w-16 items-center justify-center rounded-full shadow-lg transition-colors duration-300 ${theme.ringInner}`}
          >
            <Icon className="h-8 w-8 stroke-[2.2]" />
          </div>
        </div>

        <h2
          className={`text-[21px] leading-snug font-bold tracking-tight ${theme.titleColor}`}
        >
          {headline}
        </h2>

        <p className="mt-1.5 text-xs text-stone-500 font-medium">
          {t.trend.updatedAt}：{localDate} {localTime}
        </p>
      </div>
    </section>
  );
}
