import type {
  CareAssistantAdapter,
  CareAssistantResponse,
  CareContextPayload,
} from './careAssistant';
import { buildLocalCareBrief } from './mockCareAdapter';

const briefCache = new Map<string, CareAssistantResponse>();

/**
 * Production Adapter for Cloudflare Workers AI (/api/care-brief).
 * - Caches responses per distinct (locale, reasonCode, sensorMode) to conserve free daily neurons.
 * - Automatically falls back to built-in deterministic care briefs if quota is exhausted or > 3.5s timeout.
 */
export class WorkerGeminiAdapter implements CareAssistantAdapter {
  private endpoint: string;
  private timeoutMs: number;

  constructor(endpoint = '/api/care-brief', timeoutMs = 3500) {
    this.endpoint = endpoint;
    this.timeoutMs = timeoutMs;
  }

  async generateBrief(payload: CareContextPayload): Promise<CareAssistantResponse> {
    const cacheKey = `${payload.locale}:${payload.reasonCode}:${payload.sensorMode}`;
    const cached = briefCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const res = await fetch(this.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new Error(`Worker fallback (${res.status})`);
      }

      const data = (await res.json()) as CareAssistantResponse;
      if (!data.headline || !data.explanation || !data.suggestedAction) {
        throw new Error('Incomplete AI response');
      }

      const normalized: CareAssistantResponse = {
        ...data,
        source: 'llm-worker',
      };
      briefCache.set(cacheKey, normalized);
      return normalized;
    } catch {
      return buildLocalCareBrief(payload);
    } finally {
      window.clearTimeout(timer);
    }
  }
}
