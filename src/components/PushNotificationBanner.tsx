import { BellRing, X } from 'lucide-react';
import type { SafetyLevel } from '../types/telemetry';

interface PushNotificationBannerProps {
  visible: boolean;
  safetyLevel: SafetyLevel;
  title: string;
  body: string;
  onDismiss: () => void;
}

/**
 * Simulated OS-level push banner at the top of the phone viewport.
 * Only pops down for urgent DANGER alerts—deliberately stays silent
 * for mild cooking or suppressed reboot warm-up to demonstrate zero alarm fatigue.
 */
export function PushNotificationBanner({
  visible,
  safetyLevel,
  title,
  body,
  onDismiss,
}: PushNotificationBannerProps) {
  if (!visible || safetyLevel !== 'DANGER') return null;

  return (
    <div className="absolute top-2.5 left-3 right-3 z-40 animate-[slideDown_0.28s_ease-out]">
      <div className="flex items-start gap-2.5 rounded-2xl bg-stone-900/95 backdrop-blur-md text-white px-3.5 py-2.5 shadow-xl border border-white/10">
        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-rose-500 text-white">
          <BellRing className="h-3.5 w-3.5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-rose-300 truncate">
              {title}
            </span>
            <span className="text-[10px] text-stone-400 shrink-0">now</span>
          </div>
          <p className="text-[11.5px] text-stone-100 leading-snug mt-0.5 line-clamp-2">
            {body}
          </p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="text-stone-400 hover:text-white p-0.5 cursor-pointer"
          aria-label="Dismiss notification"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
