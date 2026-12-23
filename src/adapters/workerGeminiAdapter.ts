import type {
  CareAssistantAdapter,
  CareAssistantResponse,
  CareContextPayload,
} from './careAssistant';
import { buildLocalCareBrief } from './mockCareAdapter';

/**
 * v2 Production Adapter (Reserved Interface for Cloudflare Pages Functions / Workers).
 * Calls POST /api/care-brief which securely holds GEMINI_API_KEY in Worker Secrets.
 * Automatically falls back to the deterministic local brief if the Worker times out (> 3s).
 */
export class WorkerGeminiAdapter implements CareAssistantAdapter {
  private endpoint: string;
  private timeoutMs: number;

  constructor(endpoint = '/api/care-brief', timeoutMs = 3000) {
    this.endpoint = endpoint;
    this.timeoutMs = timeoutMs;
  }

  async generateBrief(payload: CareContextPayload): Promise<CareAssistantResponse> {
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
        throw new Error(`Worker responded with ${res.status}`);
      }

      const data = (await res.json()) as CareAssistantResponse;
      return { ...data, source: 'llm-worker' };
    } catch {
      return buildLocalCareBrief(payload);
    } finally {
      window.clearTimeout(timer);
    }
  }
}
