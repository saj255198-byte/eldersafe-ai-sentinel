interface AiBinding {
  run(
    model: string,
    input: {
      messages: Array<{ role: 'system' | 'user'; content: string }>;
      max_tokens?: number;
      temperature?: number;
    }
  ): Promise<{ response?: string }>;
}

interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

interface Env {
  AI?: AiBinding;
  ASSETS: AssetsBinding;
}

interface CareContextPayload {
  locale: 'zh-TW' | 'en-US';
  safetyLevel: 'SAFE' | 'ATTENTION' | 'DANGER';
  sensorMode: 'PRIMARY' | 'VIRTUAL_BACKUP';
  reasonCode: string;
  disconnectHours?: number | null;
  warmupRemainingSec?: number;
  consecutiveAlertSec: number;
  localTime: string;
}

function deriveCtaType(
  safetyLevel: CareContextPayload['safetyLevel']
): 'NONE' | 'ACKNOWLEDGE' | 'CALL_ELDER' {
  if (safetyLevel === 'DANGER') return 'CALL_ELDER';
  if (safetyLevel === 'ATTENTION') return 'ACKNOWLEDGE';
  return 'NONE';
}

function extractJsonObject(raw: string): Record<string, unknown> | null {
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(raw.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/care-brief' && request.method === 'POST') {
      // Basic same-origin guard so third-party sites cannot abuse Workers AI quota
      const origin = request.headers.get('Origin');
      if (origin && origin !== url.origin) {
        return Response.json({ error: 'Forbidden origin' }, { status: 403 });
      }

      if (!env.AI) {
        return Response.json({ fallback: true, reason: 'AI binding unavailable' }, { status: 503 });
      }

      let payload: CareContextPayload;
      try {
        payload = (await request.json()) as CareContextPayload;
      } catch {
        return Response.json({ error: 'Invalid JSON' }, { status: 400 });
      }

      const isZh = payload.locale === 'zh-TW';
      const systemPrompt = isZh
        ? [
            '你是「獨居長輩居家安全 AI 哨兵」的貼心家庭關懷小幫手，對話對象是忙碌的台灣上班族子女。',
            '請用自然、溫暖、簡潔的台灣繁體中文回答，絕對不要出現任何工程或統計名詞（例如 IsolationForest、MOX、RMSE、演算法）。',
            '嚴格只輸出一段 JSON，格式為：{"headline":"14字內重點","explanation":"35字內白話原因","suggestedAction":"25字內具體建議"}。',
          ].join('\n')
        : [
            'You are a warm family care assistant for ElderSafe AI Sentinel speaking to busy adult children.',
            'Use concise, reassuring everyday English. Never mention ML algorithms, MOX, RMSE, or sensor jargon.',
            'Output strictly valid JSON only: {"headline":"<=10 words","explanation":"<=25 words","suggestedAction":"<=18 words"}.',
          ].join('\n');

      const userPrompt = JSON.stringify({
        safetyLevel: payload.safetyLevel,
        sensorMode: payload.sensorMode,
        reasonCode: payload.reasonCode,
        disconnectHours: payload.disconnectHours ?? null,
        warmupMinutesLeft: payload.warmupRemainingSec
          ? Math.max(1, Math.ceil(payload.warmupRemainingSec / 60))
          : null,
        localTime: payload.localTime,
      });

      try {
        const aiResult = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          max_tokens: 220,
          temperature: 0.25,
        });

        const parsed = aiResult?.response
          ? extractJsonObject(aiResult.response)
          : null;

        if (
          !parsed ||
          typeof parsed.headline !== 'string' ||
          typeof parsed.explanation !== 'string' ||
          typeof parsed.suggestedAction !== 'string'
        ) {
          return Response.json({ fallback: true }, { status: 503 });
        }

        return Response.json({
          headline: parsed.headline.trim(),
          explanation: parsed.explanation.trim(),
          suggestedAction: parsed.suggestedAction.trim(),
          ctaType: deriveCtaType(payload.safetyLevel),
          source: 'llm-worker',
        });
      } catch {
        // Quota exhausted or transient Workers AI error -> signal client to use built-in brief
        return Response.json({ fallback: true }, { status: 503 });
      }
    }

    return env.ASSETS.fetch(request);
  },
};
