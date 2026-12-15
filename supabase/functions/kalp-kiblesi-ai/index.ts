// Supabase Edge Function: kalp-kiblesi-ai
// Deploy:
//   supabase secrets set GEMINI_API_KEY=AIzaSy...
//   supabase functions deploy kalp-kiblesi-ai
//
// Keeps your Google Gemini API key completely hidden on the server in production.

// @ts-nocheck
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-flash-lite-latest'];

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('GEMINI_API_KEY');
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'Server GEMINI_API_KEY secret is not configured.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { messages } = await req.json();
    if (!Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Invalid messages payload.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const systemTexts = messages
      .filter((m: any) => m.role === 'system' && typeof m.content === 'string')
      .map((m: any) => m.content.trim())
      .filter(Boolean);

    const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
    for (const msg of messages) {
      if (msg.role === 'system' || typeof msg.content !== 'string') continue;
      const text = msg.content.trim();
      if (!text) continue;
      const role = msg.role === 'assistant' ? 'model' : 'user';
      if (contents.length === 0 && role === 'model') continue;

      const prev = contents[contents.length - 1];
      if (prev && prev.role === role) {
        prev.parts[0].text += `\n\n${text}`;
      } else {
        contents.push({ role, parts: [{ text }] });
      }
    }

    const payload = {
      ...(systemTexts.length > 0 && {
        systemInstruction: { parts: [{ text: systemTexts.join('\n\n') }] },
      }),
      contents,
      generationConfig: { temperature: 0.65, maxOutputTokens: 1024 },
    };

    for (const model of MODELS) {
      const res = await fetch(`${GEMINI_API_BASE}/${model}:generateContent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        const reply = data.candidates?.[0]?.content?.parts
          ?.map((p: any) => p.text ?? '')
          .join('')
          .trim();
        return new Response(
          JSON.stringify({ reply: reply || 'Üzgünüm, şu an yanıt oluşturulamadı.' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (res.status !== 429 && res.status !== 404 && res.status !== 503) {
        const errText = await res.text();
        return new Response(
          JSON.stringify({ error: errText }),
          { status: res.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    return new Response(
      JSON.stringify({ error: 'Rate limit exceeded across fallback models.' }),
      { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err?.message || 'Internal error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
