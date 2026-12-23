import { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Globe,
  Home,
  Info,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  Locale,
  ScenarioId,
  ScenariosPayload,
  TimelineId,
} from './types/telemetry';
import { evaluateTelemetryAt } from './engines/anomalyEngine';
import { buildLocalCareBrief } from './adapters/mockCareAdapter';
import { WorkerGeminiAdapter } from './adapters/workerGeminiAdapter';
import type { CareAssistantResponse } from './adapters/careAssistant';
import { TRANSLATIONS } from './i18n/translations';
import { MobileFrame } from './components/MobileFrame';
import { StatusHeroCard } from './components/StatusHeroCard';
import { CareAssistantCard } from './components/CareAssistantCard';
import { TrendSparkline } from './components/TrendSparkline';
import { SensorBoxTwin } from './components/SensorBoxTwin';
import { AboutTechView } from './components/AboutTechView';
import { PushNotificationBanner } from './components/PushNotificationBanner';
import { playSentinelRing } from './utils/alertSound';

type ActiveTab = 'home' | 'tech';

export function App() {
  const [data, setData] = useState<ScenariosPayload | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [locale, setLocale] = useState<Locale>('zh-TW');
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [activeScenarioId, setActiveScenarioId] =
    useState<ScenarioId>('reboot_event');
  const [activeTimelineId, setActiveTimelineId] =
    useState<TimelineId>('reboot_cook_day');
  const [currentIndex, setCurrentIndex] = useState<number>(3);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const [guardrailEnabled, setGuardrailEnabled] = useState<boolean>(true);
  const [simulateCoFault, setSimulateCoFault] = useState<boolean>(false);

  const [acknowledgedKey, setAcknowledgedKey] = useState<string>('');
  const [callTriggeredKey, setCallTriggeredKey] = useState<string>('');
  const [pushDismissedKey, setPushDismissedKey] = useState<string>('');
  const [mobileControlsOpen, setMobileControlsOpen] = useState<boolean>(true);
  const [dispatchStatus, setDispatchStatus] = useState<
    'IDLE' | 'COUNTDOWN' | 'DISPATCHED' | 'CANCELLED'
  >('IDLE');
  const [dispatchCountdown, setDispatchCountdown] = useState<number | null>(null);
  const [soundMuted, setSoundMuted] = useState<boolean>(false);

  const t = TRANSLATIONS[locale];

  useEffect(() => {
    let mounted = true;
    fetch('/data/scenarios.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<ScenariosPayload>;
      })
      .then((payload) => {
        if (!mounted) return;
        setData(payload);
        const preset = payload.presets.reboot_event;
        if (preset) {
          setActiveScenarioId('reboot_event');
          setActiveTimelineId(preset.timelineId);
          setCurrentIndex(preset.pointIndex);
        }
      })
      .catch((err: Error) => {
        if (mounted) setLoadError(err.message);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const currentTimeline = useMemo(() => {
    if (!data) return null;
    return (
      data.timelines.find((tl) => tl.id === activeTimelineId) ??
      data.timelines[0]
    );
  }, [data, activeTimelineId]);

  const currentPoint =
    currentTimeline?.points[
      Math.min(currentIndex, (currentTimeline?.points.length ?? 1) - 1)
    ] ?? null;

  // Adaptive-speed playback: calm hours zip by (220ms/step), events slow down (650ms/step)
  useEffect(() => {
    if (!isPlaying || !currentTimeline || !currentPoint) return;
    const maxIdx = currentTimeline.points.length - 1;
    if (currentIndex >= maxIdx) {
      setIsPlaying(false);
      return;
    }
    const delayMs = currentPoint.isFastForward ? 220 : 650;
    const timer = window.setTimeout(() => {
      setCurrentIndex((prev) => Math.min(maxIdx, prev + 1));
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, currentTimeline, currentPoint, currentIndex]);

  const handleSelectScenario = (id: ScenarioId) => {
    setIsPlaying(false);
    setActiveScenarioId(id);
    const preset = data?.presets[id];
    if (preset) {
      setActiveTimelineId(preset.timelineId);
      setCurrentIndex(preset.pointIndex);
    }
  };

  const handleTogglePlay = () => {
    if (!currentTimeline) return;
    if (!isPlaying && currentIndex >= currentTimeline.points.length - 1) {
      setCurrentIndex(0);
    }
    setIsPlaying((p) => !p);
  };

  const evaluation = useMemo(() => {
    if (!currentTimeline || !data) return null;
    return evaluateTelemetryAt(
      currentTimeline.points,
      currentIndex,
      { guardrailEnabled, simulateCoFault },
      data.modelMeta.lrWeights
    );
  }, [currentTimeline, currentIndex, guardrailEnabled, simulateCoFault, data]);

  const workerAdapter = useMemo(() => new WorkerGeminiAdapter(), []);

  const localBrief = useMemo(() => {
    if (!evaluation || !currentPoint) return null;
    return buildLocalCareBrief({
      locale,
      safetyLevel: evaluation.safetyLevel,
      sensorMode: evaluation.sensorMode,
      reasonCode: evaluation.reasonCode,
      disconnectHours: evaluation.disconnectHours,
      warmupRemainingSec: evaluation.warmupRemainingSec,
      consecutiveAlertSec: evaluation.consecutiveAnomalies * 20,
      localTime: currentPoint.localTime,
    });
  }, [evaluation, currentPoint, locale]);

  const [aiBrief, setAiBrief] = useState<CareAssistantResponse | null>(null);

  useEffect(() => {
    if (!evaluation || !currentPoint) {
      setAiBrief(null);
      return;
    }
    let cancelled = false;
    workerAdapter
      .generateBrief({
        locale,
        safetyLevel: evaluation.safetyLevel,
        sensorMode: evaluation.sensorMode,
        reasonCode: evaluation.reasonCode,
        disconnectHours: evaluation.disconnectHours,
        warmupRemainingSec: evaluation.warmupRemainingSec,
        consecutiveAlertSec: evaluation.consecutiveAnomalies * 20,
        localTime: currentPoint.localTime,
      })
      .then((res) => {
        if (!cancelled) setAiBrief(res);
      });
    return () => {
      cancelled = true;
    };
  }, [workerAdapter, evaluation, currentPoint, locale]);

  const careBrief = aiBrief ?? localBrief;

  const stateKey = `${activeTimelineId}-${evaluation?.reasonCode ?? ''}-${guardrailEnabled}-${simulateCoFault}`;
  const isAcknowledged = acknowledgedKey === stateKey;
  const isCallTriggered = callTriggeredKey === stateKey;
  const isPushVisible =
    evaluation?.safetyLevel === 'DANGER' && pushDismissedKey !== stateKey;

  // Autonomous AI Agent 119 escalation countdown when DANGER is unattended
  useEffect(() => {
    if (evaluation?.safetyLevel !== 'DANGER') {
      setDispatchStatus('IDLE');
      setDispatchCountdown(null);
      return;
    }
    setDispatchStatus('COUNTDOWN');
    setDispatchCountdown(10);
  }, [stateKey, evaluation?.safetyLevel]);

  useEffect(() => {
    if (dispatchStatus !== 'COUNTDOWN' || dispatchCountdown === null) return;
    if (dispatchCountdown <= 0) {
      setDispatchStatus('DISPATCHED');
      return;
    }
    const id = window.setTimeout(() => {
      setDispatchCountdown((c) => (c !== null ? c - 1 : null));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [dispatchStatus, dispatchCountdown]);

  // Ring owner periodically while countdown is active (unless muted)
  useEffect(() => {
    if (dispatchStatus !== 'COUNTDOWN' || soundMuted) return;
    playSentinelRing();
    const ringId = window.setInterval(() => {
      playSentinelRing();
    }, 2400);
    return () => window.clearInterval(ringId);
  }, [dispatchStatus, soundMuted]);

  const handleCancelDispatch = () => {
    setDispatchStatus('CANCELLED');
    setDispatchCountdown(null);
  };

  const handleAskAgent = async (question: string) => {
    return workerAdapter.askAgent({
      locale,
      safetyLevel: evaluation?.safetyLevel ?? 'SAFE',
      sensorMode: evaluation?.sensorMode ?? 'PRIMARY',
      reasonCode: evaluation?.reasonCode ?? 'BASELINE_STABLE',
      disconnectHours: evaluation?.disconnectHours,
      warmupRemainingSec: evaluation?.warmupRemainingSec,
      consecutiveAlertSec: (evaluation?.consecutiveAnomalies ?? 0) * 20,
      localTime: currentPoint?.localTime ?? '12:00:00',
      question,
      guardrailEnabled,
    });
  };

  const pushBody =
    evaluation?.reasonCode === 'RAW_SPIKE_UNFILTERED'
      ? t.pushAlert.unfilteredBody
      : evaluation?.reasonCode === 'VIRTUAL_BACKUP_DANGER'
      ? t.pushAlert.backupDangerBody
      : t.pushAlert.sustainedBody;

  const sensorBoxElement =
    currentTimeline &&
    currentPoint &&
    evaluation && (
      <SensorBoxTwin
        activeScenario={activeScenarioId}
        onSelectScenario={handleSelectScenario}
        currentIndex={currentIndex}
        maxIndex={currentTimeline.points.length - 1}
        onSeek={(idx) => {
          setIsPlaying(false);
          setCurrentIndex(idx);
        }}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        guardrailEnabled={guardrailEnabled}
        onToggleGuardrail={() => setGuardrailEnabled((v) => !v)}
        simulateCoFault={simulateCoFault}
        onToggleCoFault={() => setSimulateCoFault((v) => !v)}
        evaluation={evaluation}
        currentPoint={currentPoint}
        timelineDate={currentTimeline.date}
        t={t}
      />
    );

  // Show a local window (~35 points) around currentIndex in the phone's sparkline so the curve stays crisp
  const sparkWindowPoints = useMemo(() => {
    if (!currentTimeline) return { slice: [], offsetIndex: 0 };
    const start = Math.max(0, currentIndex - 20);
    const end = Math.min(currentTimeline.points.length, currentIndex + 15);
    return {
      slice: currentTimeline.points.slice(start, end),
      offsetIndex: currentIndex - start,
    };
  }, [currentTimeline, currentIndex]);

  return (
    <MobileFrame
      statusTime={currentPoint ? currentPoint.localTime.slice(0, 5) : '12:30'}
      sidePanel={sensorBoxElement}
    >
      {evaluation && (
        <PushNotificationBanner
          visible={isPushVisible}
          safetyLevel={evaluation.safetyLevel}
          title={t.pushAlert.title}
          body={pushBody}
          onDismiss={() => setPushDismissedKey(stateKey)}
        />
      )}

      {/* Top App Header */}
      <header className="flex items-center justify-between px-5 pt-3.5 pb-2.5 bg-[#F7F5F0] shrink-0">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="text-[11px] font-semibold text-stone-500">
              {t.homeLabel} · {t.online}
            </span>
          </div>
          <h1 className="text-[17px] font-bold text-stone-900 tracking-tight leading-tight mt-0.5">
            {t.appName}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setLocale((l) => (l === 'zh-TW' ? 'en-US' : 'zh-TW'))}
          className="inline-flex items-center gap-1.5 rounded-full bg-white border border-stone-200/90 px-3 py-1.5 text-xs font-semibold text-stone-700 shadow-xs hover:bg-stone-50 transition-colors cursor-pointer"
          aria-label="Switch Language"
        >
          <Globe className="h-3.5 w-3.5 text-stone-500" />
          {locale === 'zh-TW' ? 'EN' : '繁中'}
        </button>
      </header>

      {/* Main Scrollable Content */}
      <main className="flex-1 overflow-y-auto no-scrollbar px-4 pt-1 pb-24 md:pb-6 space-y-3">
        {loadError && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-xs text-rose-700">
            Failed to load telemetry data: {loadError}
          </div>
        )}

        {!data || !currentTimeline || !currentPoint || !evaluation || !careBrief ? (
          <div className="space-y-3 animate-pulse pt-2">
            <div className="h-44 rounded-3xl bg-stone-200/70" />
            <div className="h-32 rounded-3xl bg-stone-200/70" />
            <div className="h-28 rounded-3xl bg-stone-200/70" />
          </div>
        ) : activeTab === 'home' ? (
          <>
            <StatusHeroCard
              evaluation={evaluation}
              localDate={currentPoint.localDate}
              localTime={currentPoint.localTime}
              t={t}
            />

            <CareAssistantCard
              brief={careBrief}
              safetyLevel={evaluation.safetyLevel}
              acknowledged={isAcknowledged}
              callTriggered={isCallTriggered}
              dispatchCountdown={dispatchCountdown}
              dispatchStatus={dispatchStatus}
              soundMuted={soundMuted}
              onToggleSound={() => setSoundMuted((m) => !m)}
              onCancelDispatch={handleCancelDispatch}
              onAcknowledge={() => setAcknowledgedKey(stateKey)}
              onCallElder={() => {
                setCallTriggeredKey(stateKey);
                handleCancelDispatch();
              }}
              onAskAgent={handleAskAgent}
              t={t}
            />

            <TrendSparkline
              points={sparkWindowPoints.slice}
              currentIndex={sparkWindowPoints.offsetIndex}
              evaluation={evaluation}
              simulateCoFault={simulateCoFault}
              t={t}
            />

            {/* Mobile-only embedded Guide, Sensor Box & 24h Timeline (< md) */}
            <section className="md:hidden rounded-3xl bg-[#F0ECE3] border border-stone-200/80 p-3.5">
              <button
                type="button"
                onClick={() => setMobileControlsOpen((o) => !o)}
                className="w-full flex items-center justify-between text-xs font-bold text-stone-800 cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-stone-600" />
                  {t.controls.mobileDrawerToggle}
                </span>
                {mobileControlsOpen ? (
                  <ChevronUp className="h-4 w-4 text-stone-500" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-stone-500" />
                )}
              </button>

              {mobileControlsOpen && (
                <div className="mt-3">
                  <SensorBoxTwin
                    activeScenario={activeScenarioId}
                    onSelectScenario={handleSelectScenario}
                    currentIndex={currentIndex}
                    maxIndex={currentTimeline.points.length - 1}
                    onSeek={(idx) => {
                      setIsPlaying(false);
                      setCurrentIndex(idx);
                    }}
                    isPlaying={isPlaying}
                    onTogglePlay={handleTogglePlay}
                    guardrailEnabled={guardrailEnabled}
                    onToggleGuardrail={() => setGuardrailEnabled((v) => !v)}
                    simulateCoFault={simulateCoFault}
                    onToggleCoFault={() => setSimulateCoFault((v) => !v)}
                    evaluation={evaluation}
                    currentPoint={currentPoint}
                    timelineDate={currentTimeline.date}
                    t={t}
                    compact
                  />
                </div>
              )}
            </section>
          </>
        ) : (
          <AboutTechView t={t} modelMeta={data.modelMeta} />
        )}
      </main>

      {/* Bottom 2-Tab Navigation Bar */}
      <nav className="fixed md:static bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-stone-200/90 bg-white/95 backdrop-blur-md px-6 py-2.5 shrink-0">
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className={`flex flex-col items-center gap-1 px-5 py-1 rounded-2xl transition-colors cursor-pointer ${
            activeTab === 'home'
              ? 'text-stone-900 font-bold'
              : 'text-stone-400 hover:text-stone-600 font-medium'
          }`}
        >
          <Home className="h-5 w-5" />
          <span className="text-[11px]">{t.tabs.home}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('tech')}
          className={`flex flex-col items-center gap-1 px-5 py-1 rounded-2xl transition-colors cursor-pointer ${
            activeTab === 'tech'
              ? 'text-stone-900 font-bold'
              : 'text-stone-400 hover:text-stone-600 font-medium'
          }`}
        >
          <Info className="h-5 w-5" />
          <span className="text-[11px]">{t.tabs.tech}</span>
        </button>
      </nav>
    </MobileFrame>
  );
}

export default App;
