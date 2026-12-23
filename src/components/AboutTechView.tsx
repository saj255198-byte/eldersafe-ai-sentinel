import {
  Cloud,
  Cpu,
  Database,
  EyeOff,
  GitBranch,
  ShieldCheck,
} from 'lucide-react';
import type { ModelMeta } from '../types/telemetry';
import type { Translations } from '../i18n/translations';

interface AboutTechViewProps {
  t: Translations;
  modelMeta?: ModelMeta;
}

export function AboutTechView({ t, modelMeta }: AboutTechViewProps) {
  const tp = t.techPage;

  return (
    <div className="space-y-3.5 pb-4">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-stone-900 to-stone-800 text-white p-5 shadow-sm">
        <h2 className="text-lg font-bold tracking-tight">{tp.title}</h2>
        <p className="mt-1 text-xs text-stone-300 leading-relaxed">
          {tp.subtitle}
        </p>
      </div>

      {/* Privacy Card */}
      <div className="rounded-3xl bg-white border border-stone-200/80 p-4 shadow-sm">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <EyeOff className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-bold text-stone-900">{tp.privacyTitle}</h3>
        </div>
        <p className="text-xs text-stone-600 leading-relaxed">{tp.privacyBody}</p>
      </div>

      {/* Dataset Card */}
      <div className="rounded-3xl bg-white border border-stone-200/80 p-4 shadow-sm">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Database className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-stone-900">{tp.datasetTitle}</h3>
            <p className="text-[11px] font-medium text-amber-700">{tp.datasetRows}</p>
          </div>
        </div>
        <p className="text-xs text-stone-600 leading-relaxed">{tp.datasetSource}</p>
      </div>

      {/* Engine 1: Unsupervised Anomaly Detection + Guardrails */}
      <div className="rounded-3xl bg-white border border-stone-200/80 p-4 shadow-sm">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-bold text-stone-900 leading-snug">
              {tp.engine1Title}
            </h3>
          </div>
        </div>
        <span className="inline-block mb-2 rounded-full bg-stone-100 px-2.5 py-0.5 text-[10.5px] font-mono font-semibold text-stone-600">
          {tp.engine1Badge}
        </span>
        <p className="text-xs text-stone-600 leading-relaxed mb-3">{tp.engine1Body}</p>
        <div className="flex items-center justify-between rounded-2xl bg-[#F7F5F0] px-3.5 py-2.5">
          <span className="text-[11.5px] font-medium text-stone-600">
            {tp.engine1MetricLabel}
          </span>
          <span className="text-sm font-bold text-emerald-700 font-mono">
            {modelMeta
              ? `${(modelMeta.isoHighCoCaptureRate * 100).toFixed(2)}%`
              : tp.engine1MetricValue}
          </span>
        </div>
      </div>

      {/* Engine 2: Virtual Backup Sensor */}
      <div className="rounded-3xl bg-white border border-stone-200/80 p-4 shadow-sm">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Cpu className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-bold text-stone-900 leading-snug">
            {tp.engine2Title}
          </h3>
        </div>
        <span className="inline-block mb-2 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10.5px] font-mono font-semibold text-indigo-700">
          {tp.engine2Badge}
        </span>
        <p className="text-xs text-stone-600 leading-relaxed mb-3">{tp.engine2Body}</p>
        <div className="flex items-center justify-between rounded-2xl bg-[#F7F5F0] px-3.5 py-2.5">
          <span className="text-[11.5px] font-medium text-stone-600">
            {tp.engine2MetricLabel}
          </span>
          <span className="text-sm font-bold text-indigo-700 font-mono">
            {modelMeta
              ? `${modelMeta.rfMetrics.rmse} / ${modelMeta.rfMetrics.mae}`
              : tp.engine2MetricValue}
          </span>
        </div>
      </div>

      {/* Sensor Drift Insight */}
      <div className="rounded-3xl bg-white border border-stone-200/80 p-4 shadow-sm">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <GitBranch className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-bold text-stone-900">{tp.driftTitle}</h3>
        </div>
        <p className="text-xs text-stone-600 leading-relaxed">{tp.driftBody}</p>
      </div>

      {/* Cloudflare Workers LLM Extension */}
      <div className="rounded-3xl bg-white border border-stone-200/80 p-4 shadow-sm">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <Cloud className="h-4 w-4" />
          </div>
          <h3 className="text-sm font-bold text-stone-900">{tp.workerTitle}</h3>
        </div>
        <p className="text-xs text-stone-600 leading-relaxed">{tp.workerBody}</p>
      </div>

      <p className="text-center text-[11px] text-stone-400 pt-1">{tp.footerNote}</p>
    </div>
  );
}
