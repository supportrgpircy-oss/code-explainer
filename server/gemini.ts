import { GoogleGenAI } from '@google/genai';

export const ANALYSIS_MODEL = process.env.GEMINI_ANALYSIS_MODEL || 'gemini-helium';
export const CHAT_MODEL = process.env.GEMINI_CHAT_MODEL || 'gemini-helium';
export const TTS_MODEL = process.env.GEMINI_TTS_MODEL || 'gemini-3.8-flash-lite-tts';
export const LIVE_MODEL = process.env.GEMINI_LIVE_MODEL || 'gemini-4-live';

function ensureKey(): string {
  const key = process.env.GEMINI_API_KEY?.trim() || '';
  return key;
}

export function hasGeminiApiKey(): boolean {
  return Boolean(ensureKey());
}

export const ai = new GoogleGenAI({
  apiKey: ensureKey(),
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

// TTS and audio transcription require v1beta
export const audioAi = new GoogleGenAI({
  apiKey: ensureKey(),
  apiVersion: 'v1beta',
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

// Live API (BidiGenerateContent) requires v1beta
export const liveAi = new GoogleGenAI({
  apiKey: ensureKey(),
  apiVersion: 'v1beta',
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

export async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = /429|500|502|503|504|ECONNRESET|ETIMEDOUT|overloaded/i.test(msg);
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      const delay = 500 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  throw lastError;
}

export function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|API key not valid|PERMISSION_DENIED/i.test(raw)) {
    return {
      status: 403,
      message: 'The server Gemini API key is invalid or unauthorized. Please check Settings > Secrets.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(raw)) {
    return {
      status: 429,
      message: 'Gemini API quota reached. Please wait a moment and try again, or check your billing key in Settings > Secrets.',
    };
  }
  if (/NOT_FOUND|404/i.test(raw)) {
    return {
      status: 404,
      message: `Configured Gemini model was not found: ${raw.slice(0, 180)}`,
    };
  }
  return {
    status: 500,
    message: raw.length > 260 ? raw.slice(0, 260) + '…' : raw || 'Unexpected server error while calling Gemini.',
  };
}

export function extractJsonObject<T>(rawText: string | undefined): T {
  const text = (rawText ?? '').trim();
  if (!text) {
    throw new Error('Gemini returned an empty response.');
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    const fenced = text.match(/```json\s*([\s\S]*?)\s*```/i) || text.match(/(\{[\s\S]*\})/);
    if (fenced) {
      return JSON.parse(fenced[1]) as T;
    }
    throw new Error('Unable to parse structured JSON from Gemini response.');
  }
}

export function getTeachingLanguageDirective(teachingLanguage: string): string {
  if (teachingLanguage === 'bn') {
    return 'Teach strictly in clear, natural, conversational Bangladeshi Bangla. Keep established English programming keywords and terms (variable, function, loop, condition, array, object, compiler, syntax, boolean, class, method) in English inside Bangla sentences rather than awkward translations.';
  }
  if (teachingLanguage === 'en') {
    return 'Teach in clear, warm, concise English like an experienced programming mentor.';
  }
  return 'Teach in natural Bangla-English mixed style (Banglish-friendly Bangladeshi classroom Bangla paired with crisp English programming terminology like variable, loop, function, condition, array, object, syntax, compiler). Sound like a warm, knowledgeable Bangladeshi programming teacher explaining directly to a student.';
}

export function getSkillLevelDirective(level: string): string {
  switch (level) {
    case 'polytechnic':
      return 'Target a polytechnic/diploma student: emphasize practical exam clarity, dry runs, syntax rules, and common lab mistakes.';
    case 'university':
      return 'Target a university CS student: include data-flow reasoning, time/space complexity, and clean design principles.';
    case 'developer':
      return 'Target a working developer learning an unfamiliar language or pattern: stay crisp, idiomatic, focus on trade-offs, edge cases, and optimization.';
    default:
      return 'Target a complete beginner: define every new concept gently using everyday real-life analogies and avoid unexplained jargon.';
  }
}
