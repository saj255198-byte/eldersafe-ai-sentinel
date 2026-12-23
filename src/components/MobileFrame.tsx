import type { ReactNode } from 'react';
import { Battery, Signal, Wifi } from 'lucide-react';

interface MobileFrameProps {
  children: ReactNode;
  sidePanel?: ReactNode;
  statusTime?: string;
}

/**
 * Responsive presentation wrapper:
 * - Desktop (>= md / 768px): Renders an authentic vertical Mobile Frame beside the optional portfolio simulator panel.
 * - Mobile (< md / 768px): Seamlessly removes frame chrome for a true 100% full-screen mobile Web App experience.
 */
export function MobileFrame({
  children,
  sidePanel,
  statusTime = '12:30',
}: MobileFrameProps) {
  return (
    <div className="min-h-dvh w-full bg-[#EFECE6] md:py-8 md:px-6 flex items-center justify-center">
      <div className="w-full max-w-[1040px] flex flex-col md:flex-row items-center md:items-start justify-center gap-8">
        {/* Mobile Device Shell (Full-bleed on < md, framed on >= md) */}
        <div className="w-full md:w-[398px] md:shrink-0 md:rounded-[52px] md:bg-[#1A1C1A] md:p-[11px] md:shadow-[0_28px_70px_-15px_rgba(28,25,23,0.38)] md:ring-1 md:ring-black/15">
          <div className="relative flex flex-col w-full min-h-dvh md:min-h-0 md:h-[790px] md:rounded-[42px] bg-[#F7F5F0] overflow-hidden">
            {/* Simulated Phone Status Bar (Desktop frame only) */}
            <div className="hidden md:flex items-center justify-between px-7 pt-3 pb-1.5 text-[12px] font-semibold text-stone-800 select-none shrink-0 bg-[#F7F5F0]">
              <span>{statusTime}</span>
              <div className="h-[22px] w-[96px] rounded-full bg-[#141614]" />
              <div className="flex items-center gap-1.5 text-stone-700">
                <Signal className="h-3.5 w-3.5" />
                <Wifi className="h-3.5 w-3.5" />
                <Battery className="h-4 w-4" />
              </div>
            </div>

            {/* App Viewport */}
            {children}

            {/* Home Indicator (Desktop frame only) */}
            <div className="hidden md:flex justify-center pb-2 pt-1 bg-white/95 shrink-0">
              <div className="h-1 w-32 rounded-full bg-stone-300" />
            </div>
          </div>
        </div>

        {/* Desktop Side Showcase Panel */}
        {sidePanel && (
          <aside className="hidden md:block w-full max-w-[390px] pt-2">
            {sidePanel}
          </aside>
        )}
      </div>
    </div>
  );
}
