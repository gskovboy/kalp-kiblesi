import { isSupabaseConfigured, supabase } from '@/lib/supabase';

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const PRIMARY_MODEL = process.env.EXPO_PUBLIC_GEMINI_MODEL || 'gemini-3.5-flash-lite';
const FALLBACK_MODELS = ['gemini-3.5-flash', 'gemini-flash-lite-latest'];

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface GeminiContentTurn {
  role: 'user' | 'model';
  parts: Array<{ text: string }>;
}

interface GeminiApiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
    finishReason?: string;
  }>;
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

export type GeminiErrorCode =
  | 'MISSING_API_KEY'
  | 'RATE_LIMITED'
  | 'NETWORK_ERROR'
  | 'API_ERROR';

export class GeminiServiceError extends Error {
  code: GeminiErrorCode;

  constructor(code: GeminiErrorCode, message: string) {
    super(message);
    this.name = 'GeminiServiceError';
    this.code = code;
  }
}

/**
 * Converts OpenAI-style chat messages into Google Gemini's `systemInstruction` + `contents` format.
 * Guarantees that `contents` starts with a `user` turn and strictly alternates `user` / `model`
 * by merging consecutive turns with the same role (preventing HTTP 400 INVALID_ARGUMENT).
 */
function buildGeminiPayload(messages: ChatMessage[]) {
  const systemTexts = messages
    .filter((m) => m.role === 'system' && m.content.trim().length > 0)
    .map((m) => m.content.trim());

  const contents: GeminiContentTurn[] = [];

  for (const msg of messages) {
    if (msg.role === 'system') continue;
    const text = msg.content.trim();
    if (!text) continue;

    const geminiRole: 'user' | 'model' = msg.role === 'assistant' ? 'model' : 'user';

    // Gemini requires the conversation to begin with a 'user' turn
    if (contents.length === 0 && geminiRole === 'model') {
      continue;
    }

    const prev = contents[contents.length - 1];
    if (prev && prev.role === geminiRole) {
      prev.parts[0].text += `\n\n${text}`;
    } else {
      contents.push({
        role: geminiRole,
        parts: [{ text }],
      });
    }
  }

  return {
    ...(systemTexts.length > 0 && {
      systemInstruction: {
        parts: [{ text: systemTexts.join('\n\n') }],
      },
    }),
    contents,
    generationConfig: {
      temperature: 0.65,
      maxOutputTokens: 1024,
    },
  };
}

async function callGeminiModel(
  model: string,
  apiKey: string,
  payload: ReturnType<typeof buildGeminiPayload>
): Promise<{ ok: boolean; status: number; text?: string; errorMessage?: string }> {
  const response = await fetch(`${GEMINI_API_BASE}/${model}:generateContent`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as GeminiApiResponse;

  if (!response.ok) {
    return {
      ok: false,
      status: response.status,
      errorMessage: data.error?.message || `HTTP ${response.status}`,
    };
  }

  const replyText = data.candidates?.[0]?.content?.parts
    ?.map((p) => p.text ?? '')
    .join('')
    .trim();

  return {
    ok: true,
    status: response.status,
    text: replyText || 'Üzgünüm, şu an yanıt oluşturulamadı.',
  };
}

export const GeminiService = {
  async chat(messages: ChatMessage[]): Promise<string> {
    const useEdgeFunction = process.env.EXPO_PUBLIC_USE_AI_EDGE_FUNCTION === 'true';

    // 1. Production-safe Supabase Edge Function mode (keeps GEMINI_API_KEY on server)
    if (useEdgeFunction && isSupabaseConfigured) {
      const { data, error } = await supabase.functions.invoke<{ reply?: string; error?: string }>(
        'kalp-kiblesi-ai',
        { body: { messages } }
      );
      if (error) {
        throw new GeminiServiceError('API_ERROR', error.message || 'Edge Function hatası');
      }
      if (data?.reply) {
        return data.reply;
      }
      throw new GeminiServiceError(
        'API_ERROR',
        data?.error || 'Edge Function geçerli bir yanıt döndürmedi.'
      );
    }

    // 2. Direct Google Gemini API mode (configured via EXPO_PUBLIC_GEMINI_API_KEY in .env)
    const apiKey = (process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '').trim();
    if (!apiKey) {
      throw new GeminiServiceError(
        'MISSING_API_KEY',
        'EXPO_PUBLIC_GEMINI_API_KEY tanımlı değil. Lütfen .env dosyasına Google AI Studio API anahtarınızı ekleyin.'
      );
    }

    const payload = buildGeminiPayload(messages);
    if (payload.contents.length === 0) {
      return 'Lütfen bir soru yazın.';
    }

    const candidateModels = Array.from(new Set([PRIMARY_MODEL, ...FALLBACK_MODELS]));
    let lastStatus = 0;
    let lastError = 'Bilinmeyen hata';

    for (const model of candidateModels) {
      try {
        const result = await callGeminiModel(model, apiKey, payload);
        if (result.ok && result.text) {
          return result.text;
        }

        lastStatus = result.status;
        lastError = result.errorMessage || `HTTP ${result.status}`;

        // Retry with fallback model on rate-limit (429), model-not-found (404), or temporary overload (503)
        if (result.status === 429 || result.status === 404 || result.status === 503) {
          continue;
        }

        // For 400 / 401 / 403 (e.g., invalid API key), stop immediately
        break;
      } catch (networkErr: unknown) {
        const msg = networkErr instanceof Error ? networkErr.message : 'Ağ bağlantı hatası';
        throw new GeminiServiceError('NETWORK_ERROR', msg);
      }
    }

    if (lastStatus === 429) {
      throw new GeminiServiceError(
        'RATE_LIMITED',
        'Yoğunluk nedeniyle ücretsiz istek sınırına ulaşıldı. Lütfen birkaç saniye sonra tekrar deneyin.'
      );
    }

    throw new GeminiServiceError('API_ERROR', lastError);
  },
};
