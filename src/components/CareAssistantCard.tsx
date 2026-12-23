import { useState, type FormEvent } from 'react';
import {
  Check,
  PhoneCall,
  Send,
  ShieldAlert,
  Siren,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  CareAskResponse,
  CareAssistantResponse,
} from '../adapters/careAssistant';
import type { SafetyLevel } from '../types/telemetry';
import type { Translations } from '../i18n/translations';

interface CareAssistantCardProps {
  brief: CareAssistantResponse;
  safetyLevel: SafetyLevel;
  acknowledged: boolean;
  callTriggered: boolean;
  dispatchCountdown: number | null;
  dispatchStatus: 'IDLE' | 'COUNTDOWN' | 'DISPATCHED' | 'CANCELLED';
  soundMuted: boolean;
  onToggleSound: () => void;
  onCancelDispatch: () => void;
  onAcknowledge: () => void;
  onCallElder: () => void;
  onAskAgent: (question: string) => Promise<CareAskResponse>;
  t: Translations;
}

export function CareAssistantCard({
  brief,
  safetyLevel,
  acknowledged,
  callTriggered,
  dispatchCountdown,
  dispatchStatus,
  soundMuted,
  onToggleSound,
  onCancelDispatch,
  onAcknowledge,
  onCallElder,
  onAskAgent,
  t,
}: CareAssistantCardProps) {
  const [questionInput, setQuestionInput] = useState('');
  const [asking, setAsking] = useState(false);
  const [qaResult, setQaResult] = useState<{
    q: string;
    a: CareAskResponse;
  } | null>(null);

  const accentBar =
    safetyLevel === 'DANGER'
      ? 'bg-rose-500'
      : safetyLevel === 'ATTENTION'
      ? 'bg-amber-400'
      : 'bg-emerald-500';

  const handleAsk = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || asking) return;
    setAsking(true);
    setQuestionInput('');
    try {
      const res = await onAskAgent(trimmed);
      setQaResult({ q: trimmed, a: res });
    } finally {
      setAsking(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleAsk(questionInput);
  };

  return (
    <section className="relative overflow-hidden rounded-3xl bg-white border border-stone-200/80 p-4 shadow-sm">
      <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${accentBar}`} />

      <div className="pl-2">
        {/* Header + Source Badge */}
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#F3EFE6] text-stone-700">
              <Sparkles className="h-3.5 w-3.5" />
            </div>
            <span className="text-xs font-bold text-stone-600">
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
            {brief.source === 'llm-worker' ? t.agentBadgeAi : t.agentBadgeLocal}
          </span>
        </div>

        {/* Core Brief */}
        <p className="text-[14.5px] font-bold text-stone-900 leading-snug mb-1">
          {brief.headline}
        </p>
        <p className="text-[12.5px] text-stone-600 leading-relaxed">
          {brief.explanation}
        </p>
        <p className="mt-1.5 text-[12px] font-medium text-stone-800">
          {brief.suggestedAction}
        </p>

        {/* Autonomous AI 119 Escalation Banner */}
        {safetyLevel !== 'DANGER' ? (
          <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-2.5 py-1 text-[10.5px] font-medium text-stone-600">
            <Check className="h-3 w-3 text-emerald-600" />
            {t.dispatch.safeNote}
          </div>
        ) : dispatchStatus === 'COUNTDOWN' && dispatchCountdown !== null ? (
          <div className="mt-3 rounded-2xl bg-rose-50 border border-rose-200 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-rose-800">
                <Siren className="h-4 w-4 text-rose-600 animate-pulse shrink-0" />
                <span>{t.dispatch.countdownTitle}</span>
              </div>
              <button
                type="button"
                onClick={onToggleSound}
                className="inline-flex items-center gap-1 rounded-full bg-white border border-rose-200 px-2 py-0.5 text-[10px] font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer shrink-0"
              >
                {soundMuted ? (
                  <>
                    <VolumeX className="h-3 w-3" />
                    {t.dispatch.mutedBadge}
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3 w-3 animate-pulse" />
                    {t.dispatch.ringingBadge}
                  </>
                )}
              </button>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-rose-700 font-mono">
                {dispatchCountdown} {t.dispatch.countdownSub}
              </span>
              <button
                type="button"
                onClick={onCancelDispatch}
                className="rounded-xl bg-white border border-rose-300 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
              >
                {t.dispatch.cancelBtn}
              </button>
            </div>
          </div>
        ) : dispatchStatus === 'DISPATCHED' ? (
          <div className="mt-3 rounded-2xl bg-rose-600 text-white p-3 shadow-md shadow-rose-500/20">
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>{t.dispatch.dispatchedTitle}</span>
            </div>
            <p className="mt-1 text-[11.5px] text-rose-50 leading-relaxed">
              {t.dispatch.dispatchedBody}
            </p>
            <p className="mt-1.5 text-[10px] font-mono text-rose-200">
              {t.dispatch.dispatchedMeta}
            </p>
          </div>
        ) : dispatchStatus === 'CANCELLED' ? (
          <div className="mt-2.5 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] font-medium text-amber-900">
            {t.dispatch.cancelledText}
          </div>
        ) : null}

        {/* Action Buttons */}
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

        {/* Interactive Ask Care Agent Mini Q&A */}
        <div className="mt-3 pt-3 border-t border-stone-100">
          <div className="flex flex-wrap gap-1.5 mb-2">
            {t.askAgent.chips.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => void handleAsk(chip)}
                disabled={asking}
                className="rounded-full bg-[#F5F2EB] hover:bg-[#EAE5DA] px-2.5 py-1 text-[10.5px] font-medium text-stone-700 transition-colors cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
            <input
              type="text"
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              placeholder={t.askAgent.placeholder}
              className="flex-1 rounded-xl bg-[#F8F6F1] border border-stone-200/80 px-3 py-1.5 text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-stone-400"
            />
            <button
              type="submit"
              disabled={asking || !questionInput.trim()}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-stone-900 disabled:bg-stone-300 text-white transition-colors cursor-pointer"
              aria-label="Ask AI Agent"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>

          {asking && (
            <p className="mt-2 text-[11px] text-stone-400 animate-pulse">
              {t.askAgent.thinking}
            </p>
          )}

          {!asking && qaResult && (
            <div className="mt-2 rounded-2xl bg-[#F8F6F1] border border-stone-200/70 p-2.5 text-[11.5px]">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-bold text-stone-700 truncate">
                  Q: {qaResult.q}
                </span>
                <span className="text-[9.5px] text-stone-400 shrink-0">
                  {qaResult.a.source === 'llm-worker'
                    ? t.agentBadgeAi
                    : t.agentBadgeLocal}
                </span>
              </div>
              <p className="text-stone-600 leading-relaxed">{qaResult.a.answer}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
