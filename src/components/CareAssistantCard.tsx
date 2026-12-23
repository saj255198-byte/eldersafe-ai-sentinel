import { Check, PhoneCall, Sparkles } from 'lucide-react';
import type { CareAssistantResponse } from '../adapters/careAssistant';
import type { SafetyLevel } from '../types/telemetry';
import type { Translations } from '../i18n/translations';

interface CareAssistantCardProps {
  brief: CareAssistantResponse;
  safetyLevel: SafetyLevel;
  acknowledged: boolean;
  callTriggered: boolean;
  onAcknowledge: () => void;
  onCallElder: () => void;
  t: Translations;
}

export function CareAssistantCard({
  brief,
  safetyLevel,
  acknowledged,
  callTriggered,
  onAcknowledge,
  onCallElder,
  t,
}: CareAssistantCardProps) {
  const accentBar =
    safetyLevel === 'DANGER'
      ? 'bg-rose-500'
      : safetyLevel === 'ATTENTION'
      ? 'bg-amber-400'
      : 'bg-emerald-500';

  return (
    <section className="relative overflow-hidden rounded-3xl bg-white border border-stone-200/80 p-4 shadow-sm">
      <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${accentBar}`} />

      <div className="pl-2">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#F3EFE6] text-stone-700">
              <Sparkles className="h-3.5 w-3.5" />
            </div>
            <span className="text-xs font-bold text-stone-500">
              {t.aiCardTitle}
            </span>
          </div>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              brief.source === 'llm-worker'
                ? 'bg-sky-50 text-sky-700 border border-sky-200'
                : 'bg-stone-100 text-stone-500'
            }`}
          >
            {brief.source === 'llm-worker' ? 'Cloudflare AI' : '系統內建'}
          </span>
        </div>

        <p className="text-[14.5px] font-bold text-stone-900 leading-snug mb-1">
          {brief.headline}
        </p>
        <p className="text-[12.5px] text-stone-600 leading-relaxed">
          {brief.explanation}
        </p>
        <p className="mt-1.5 text-[12px] font-medium text-stone-800">
          {brief.suggestedAction}
        </p>

        {brief.ctaType === 'CALL_ELDER' && (
          <button
            type="button"
            onClick={onCallElder}
            className={`mt-3 w-full flex items-center justify-center gap-2 rounded-2xl font-semibold text-sm py-2.5 px-4 transition-all cursor-pointer ${
              callTriggered
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-rose-500 hover:bg-rose-600 active:scale-[0.99] text-white shadow-md shadow-rose-500/25'
            }`}
          >
            <PhoneCall className="h-4 w-4" />
            {callTriggered ? t.ctaCallSent : t.ctaCall}
          </button>
        )}

        {brief.ctaType === 'ACKNOWLEDGE' && (
          <button
            type="button"
            onClick={onAcknowledge}
            disabled={acknowledged}
            className={`mt-3 w-full flex items-center justify-center gap-1.5 rounded-2xl text-xs font-semibold py-2 px-4 transition-all cursor-pointer ${
              acknowledged
                ? 'bg-stone-100 text-stone-400 cursor-default'
                : 'bg-stone-900 hover:bg-stone-800 active:scale-[0.99] text-white'
            }`}
          >
            <Check className="h-3.5 w-3.5" />
            {acknowledged ? t.ctaAckDone : t.ctaAck}
          </button>
        )}
      </div>
    </section>
  );
}
