import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Modality, type LiveServerMessage } from '@google/genai';
import { WebSocketServer, type WebSocket } from 'ws';
import {
  ai,
  audioAi,
  liveAi,
  ANALYSIS_MODEL,
  CHAT_MODEL,
  TTS_MODEL,
  LIVE_MODEL,
  hasGeminiApiKey,
  withRetry,
  formatGeminiError,
  extractJsonObject,
  getTeachingLanguageDirective,
  getSkillLevelDirective,
} from './server/gemini.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Simple sliding-window rate limiter per IP for AI endpoints
const rateBuckets = new Map<string, number[]>();
function checkRateLimit(ip: string, maxRequests = 40, windowMs = 60_000): boolean {
  const now = Date.now();
  const prev = rateBuckets.get(ip) ?? [];
  const active = prev.filter((ts) => now - ts < windowMs);
  if (active.length >= maxRequests) {
    rateBuckets.set(ip, active);
    return false;
  }
  active.push(now);
  rateBuckets.set(ip, active);
  return true;
}

// Server-side LRU cache for TTS WAV chunks (avoids regenerating unchanged narration)
const ttsCache = new Map<string, { audioBase64: string; mimeType: string; modelUsed: string }>();
const MAX_TTS_CACHE_ITEMS = 60;

function setTtsCache(key: string, val: { audioBase64: string; mimeType: string; modelUsed: string }) {
  if (ttsCache.size >= MAX_TTS_CACHE_ITEMS) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey) ttsCache.delete(oldestKey);
  }
  ttsCache.set(key, val);
}

const ALLOWED_VOICES = new Set(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);
const ALLOWED_OCR_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_CODE_CHARS = 25_000;

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '6mb' }));

function guardApi(req: express.Request, res: express.Response): boolean {
  if (!hasGeminiApiKey()) {
    res.status(503).json({
      error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
    });
    return false;
  }
  const ip = req.ip || 'local';
  if (!checkRateLimit(ip)) {
    res.status(429).json({
      error: 'Too many requests in a short window. Please pause a few seconds and try again.',
    });
    return false;
  }
  return true;
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    configured: hasGeminiApiKey(),
    models: {
      analysis: ANALYSIS_MODEL,
      chat: CHAT_MODEL,
      tts: TTS_MODEL,
      live: LIVE_MODEL,
    },
  });
});

const ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    detectedLanguage: { type: 'string' },
    summary: { type: 'string' },
    difficulty: { type: 'string', enum: ['Beginner', 'Intermediate', 'Advanced'] },
    keyTakeaways: { type: 'array', items: { type: 'string' } },
    logicBreakdown: {
      type: 'object',
      properties: {
        overview: { type: 'string' },
        interactions: { type: 'string' },
        pseudocode: { type: 'string' },
        components: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              category: { type: 'string' },
              name: { type: 'string' },
              lines: { type: 'array', items: { type: 'integer' } },
              summary: { type: 'string' },
            },
            required: ['category', 'name', 'lines', 'summary'],
          },
        },
      },
      required: ['overview', 'interactions', 'pseudocode', 'components'],
    },
    lineExplanations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          lineNumber: { type: 'integer' },
          code: { type: 'string' },
          concept: { type: 'string' },
          what: { type: 'string' },
          why: { type: 'string' },
          how: { type: 'string' },
          syntaxBreakdown: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                token: { type: 'string' },
                role: { type: 'string' },
                explanation: { type: 'string' },
              },
              required: ['token', 'role', 'explanation'],
            },
          },
          analogy: { type: 'string' },
          commonMistakes: { type: 'array', items: { type: 'string' } },
          relatedConcepts: { type: 'array', items: { type: 'string' } },
          narrationScript: { type: 'string' },
          isStructural: { type: 'boolean' },
        },
        required: [
          'lineNumber',
          'code',
          'concept',
          'what',
          'why',
          'how',
          'syntaxBreakdown',
          'analogy',
          'commonMistakes',
          'relatedConcepts',
          'narrationScript',
        ],
      },
    },
    executionTrace: {
      type: 'object',
      properties: {
        disclaimer: { type: 'string' },
        expectedOutput: { type: 'string' },
        loopTable: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              iteration: { type: 'integer' },
              variableSummary: { type: 'string' },
              condition: { type: 'string' },
              output: { type: 'string' },
            },
            required: ['iteration', 'variableSummary', 'condition', 'output'],
          },
        },
        steps: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              step: { type: 'integer' },
              lineNumber: { type: 'integer' },
              action: { type: 'string' },
              conditionLabel: { type: 'string' },
              conditionResult: { type: 'string', enum: ['True', 'False', 'N/A'] },
              iteration: { type: 'integer' },
              callStack: { type: 'array', items: { type: 'string' } },
              variables: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    type: { type: 'string' },
                    value: { type: 'string' },
                    changed: { type: 'boolean' },
                  },
                  required: ['name', 'type', 'value', 'changed'],
                },
              },
              output: { type: 'string' },
            },
            required: ['step', 'lineNumber', 'action', 'conditionResult', 'callStack', 'variables', 'output'],
          },
        },
      },
      required: ['disclaimer', 'expectedOutput', 'steps'],
    },
    bugs: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          lineNumber: { type: 'integer' },
          severity: { type: 'string', enum: ['error', 'warning', 'edge-case'] },
          category: {
            type: 'string',
            enum: ['syntax', 'runtime', 'logical', 'type', 'edge-case', 'beginner-mistake'],
          },
          title: { type: 'string' },
          rootCause: { type: 'string' },
          whyItHappens: { type: 'string' },
          correctedLine: { type: 'string' },
          whyCorrectionWorks: { type: 'string' },
        },
        required: [
          'lineNumber',
          'severity',
          'category',
          'title',
          'rootCause',
          'whyItHappens',
          'correctedLine',
          'whyCorrectionWorks',
        ],
      },
    },
    improvements: {
      type: 'object',
      properties: {
        beginner: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            code: { type: 'string' },
            readabilityNote: { type: 'string' },
            performanceNote: { type: 'string' },
            complexity: { type: 'string' },
          },
          required: ['title', 'code', 'readabilityNote', 'performanceNote', 'complexity'],
        },
        clean: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            code: { type: 'string' },
            readabilityNote: { type: 'string' },
            performanceNote: { type: 'string' },
            complexity: { type: 'string' },
          },
          required: ['title', 'code', 'readabilityNote', 'performanceNote', 'complexity'],
        },
        optimized: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            code: { type: 'string' },
            readabilityNote: { type: 'string' },
            performanceNote: { type: 'string' },
            complexity: { type: 'string' },
          },
          required: ['title', 'code', 'readabilityNote', 'performanceNote', 'complexity'],
        },
      },
      required: ['beginner', 'clean', 'optimized'],
    },
    mermaidFlowchart: { type: 'string' },
    suggestedQuestions: { type: 'array', items: { type: 'string' } },
  },
  required: [
    'title',
    'detectedLanguage',
    'summary',
    'difficulty',
    'keyTakeaways',
    'logicBreakdown',
    'lineExplanations',
    'executionTrace',
    'bugs',
    'improvements',
    'mermaidFlowchart',
    'suggestedQuestions',
  ],
};

app.post('/api/analyze', async (req, res) => {
  if (!guardApi(req, res)) return;

  const { code, language, teachingLanguage = 'bn-en', skillLevel = 'beginner' } = req.body ?? {};
  if (typeof code !== 'string' || !code.trim()) {
    res.status(400).json({ error: 'Please provide non-empty source code to analyze.' });
    return;
  }
  if (code.length > MAX_CODE_CHARS) {
    res.status(400).json({ error: `Code exceeds maximum supported length (${MAX_CODE_CHARS} characters).` });
    return;
  }

  const numberedSource = code
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line, i) => `${i + 1}: ${line}`)
    .join('\n');

  const systemInstruction = `You are CodeTutor AI, a master programming teacher.
${getTeachingLanguageDirective(String(teachingLanguage))}
${getSkillLevelDirective(String(skillLevel))}

Rules:
1. Preserve EXACT original 1-based line numbers shown in the numbered input. Skip completely blank lines in lineExplanations, explain structural lines (braces, end markers) briefly by their role (set isStructural=true).
2. For every meaningful line, explain What, Why, How, granular syntaxBreakdown tokens, a concrete real-life analogy, common mistakes, related concepts, and a natural spoken narrationScript (2-3 warm conversational sentences, never mechanically reading punctuation like "semicolon brace").
3. In executionTrace, simulate step-by-step execution clearly and set disclaimer to start with "Simulated Execution Trace —" so students know it is AI-derived rather than live compiler output. Include loopTable whenever loops exist.
4. In bugs, detect genuine syntax/runtime/logical/type/edge-case/beginner issues without inventing fake problems. Never silently alter the student's code.
5. In mermaidFlowchart, return valid Mermaid syntax starting with "flowchart TD" using simple alphanumeric node IDs and short quoted labels without parentheses inside square brackets (avoid syntax errors).`;

  try {
    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: ANALYSIS_MODEL,
        system_instruction: systemInstruction,
        input: `Declared language hint: ${String(language || 'auto')}\n\nNumbered source code:\n${numberedSource}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ANALYSIS_SCHEMA,
        },
        generation_config: { thinking_level: 'medium' },
        store: false,
      }),
    );

    const parsed = extractJsonObject<Record<string, unknown>>(interaction.output_text);
    const trace = (parsed.executionTrace as Record<string, unknown>) || {};
    res.json({
      ...parsed,
      executionTrace: {
        ...trace,
        traceType: 'simulated',
        disclaimer:
          typeof trace.disclaimer === 'string' && trace.disclaimer.trim()
            ? trace.disclaimer
            : 'Simulated Execution Trace — AI-derived dry run for learning, not verified compiler output.',
      },
      modelUsed: ANALYSIS_MODEL,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/ocr', async (req, res) => {
  if (!guardApi(req, res)) return;

  const { imageBase64, mimeType } = req.body ?? {};
  if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
    res.status(400).json({ error: 'Image payload is required.' });
    return;
  }
  const cleanMime = typeof mimeType === 'string' ? mimeType.toLowerCase() : '';
  if (!ALLOWED_OCR_MIMES.has(cleanMime)) {
    res.status(400).json({ error: 'Only PNG, JPEG, and WebP code screenshots are supported.' });
    return;
  }
  if (imageBase64.length > 5_500_000) {
    res.status(400).json({ error: 'Screenshot file is too large. Please upload an image under 4 MB.' });
    return;
  }

  try {
    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: ANALYSIS_MODEL,
        system_instruction:
          'You are a precision code OCR extractor. Extract the exact source code visible in the screenshot while preserving indentation and line breaks. Flag any line numbers with blurry or uncertain characters in uncertainLines. Do not invent code that is not visible.',
        input: [
          {
            type: 'image',
            mime_type: cleanMime as 'image/png' | 'image/jpeg' | 'image/webp',
            data: imageBase64,
          },
          {
            type: 'text',
            text: 'Extract all source code from this image and identify the programming language.',
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              extractedCode: { type: 'string' },
              detectedLanguage: { type: 'string' },
              uncertainLines: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    lineNumber: { type: 'integer' },
                    reason: { type: 'string' },
                  },
                  required: ['lineNumber', 'reason'],
                },
              },
              confidenceNote: { type: 'string' },
            },
            required: ['extractedCode', 'detectedLanguage', 'uncertainLines', 'confidenceNote'],
          },
        },
        generation_config: { thinking_level: 'low' },
        store: false,
      }),
    );

    const parsed = extractJsonObject<Record<string, unknown>>(interaction.output_text);
    res.json({ ...parsed, modelUsed: ANALYSIS_MODEL });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/chat', async (req, res) => {
  if (!guardApi(req, res)) return;

  const {
    code = '',
    language = 'java',
    selectedLine = null,
    teachingLanguage = 'bn-en',
    skillLevel = 'beginner',
    history = [],
    message = '',
  } = req.body ?? {};

  if (typeof message !== 'string' || !message.trim()) {
    res.status(400).json({ error: 'Question cannot be empty.' });
    return;
  }
  if (message.length > 2000) {
    res.status(400).json({ error: 'Question is too long (max 2000 characters).' });
    return;
  }

  const safeHistory = Array.isArray(history)
    ? history
        .slice(-10)
        .filter((h) => h && (h.role === 'user' || h.role === 'assistant') && typeof h.content === 'string')
        .map((h) => `${h.role === 'user' ? 'Student' : 'Tutor'}: ${h.content.slice(0, 1000)}`)
        .join('\n')
    : '';

  const numbered = String(code)
    .slice(0, MAX_CODE_CHARS)
    .split('\n')
    .map((line, i) => `${i + 1}: ${line}`)
    .join('\n');

  const systemInstruction = `You are CodeTutor AI, a warm, interactive programming tutor answering a student's question about their code.
${getTeachingLanguageDirective(String(teachingLanguage))}
${getSkillLevelDirective(String(skillLevel))}
Keep answers focused, clear, well-structured (short paragraphs or compact code examples), and directly tied to the student's code. If a selected line number is provided, prioritize explaining that line's role in the program. Also return 2-3 short follow-up question suggestions.`;

  try {
    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: CHAT_MODEL,
        system_instruction: systemInstruction,
        input: `Language: ${String(language)}\nSelected line: ${selectedLine ? `Line ${Number(selectedLine)}` : 'None'}\n\nSource code:\n${numbered}\n\nRecent conversation:\n${safeHistory || '(start)'}\n\nStudent question: ${message.trim()}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reply: { type: 'string' },
              followUpSuggestions: { type: 'array', items: { type: 'string' } },
            },
            required: ['reply', 'followUpSuggestions'],
          },
        },
        generation_config: { thinking_level: 'low' },
        store: false,
      }),
    );

    const parsed = extractJsonObject<{ reply: string; followUpSuggestions: string[] }>(
      interaction.output_text,
    );
    res.json({
      reply: parsed.reply,
      followUpSuggestions: Array.isArray(parsed.followUpSuggestions)
        ? parsed.followUpSuggestions.slice(0, 3)
        : [],
      modelUsed: CHAT_MODEL,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/tts', async (req, res) => {
  if (!guardApi(req, res)) return;

  const { text, voice = 'Kore', teachingLanguage = 'bn-en' } = req.body ?? {};
  if (typeof text !== 'string' || !text.trim()) {
    res.status(400).json({ error: 'Narration text is required.' });
    return;
  }
  const cleanText = text.trim().slice(0, 1200);
  const safeVoice = ALLOWED_VOICES.has(String(voice)) ? String(voice) : 'Kore';
  const langCode = teachingLanguage === 'en' ? 'en-US' : 'bn-BD';

  const cacheKey = crypto
    .createHash('sha256')
    .update(`${TTS_MODEL}|${safeVoice}|${langCode}|${cleanText}`)
    .digest('hex');

  const cached = ttsCache.get(cacheKey);
  if (cached) {
    res.json({ ...cached, cached: true });
    return;
  }

  const stylePrompt =
    teachingLanguage === 'en'
      ? 'Warm, patient, natural programming mentor explaining clearly with gentle pacing and natural pauses.'
      : 'Warm, friendly Bangladeshi programming teacher speaking naturally in Bangla with crisp, accurate English pronunciation for technical terms like variable, loop, function, syntax, array, and class. Avoid robotic reading.';

  try {
    const interaction = await withRetry(() =>
      audioAi.interactions.create({
        model: TTS_MODEL,
        input: [
          {
            type: 'text',
            text: cleanText,
            annotations: [
              {
                type: 'speech_metadata',
                style: stylePrompt,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: langCode,
              voice: safeVoice,
            },
          ],
        },
        store: false,
      }),
    );

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'Gemini TTS did not return audio data for this segment.' });
      return;
    }

    const payload = {
      audioBase64: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
      modelUsed: TTS_MODEL,
    };
    setTtsCache(cacheKey, payload);
    res.json({ ...payload, cached: false });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/quiz/generate', async (req, res) => {
  if (!guardApi(req, res)) return;

  const {
    code = '',
    language = 'java',
    teachingLanguage = 'bn-en',
    skillLevel = 'beginner',
    previousQuestions = [],
    preferredType = 'conceptual',
    performanceHint = 'balanced',
  } = req.body ?? {};

  const numbered = String(code)
    .slice(0, MAX_CODE_CHARS)
    .split('\n')
    .map((line, i) => `${i + 1}: ${line}`)
    .join('\n');

  const systemInstruction = `You are CodeTutor AI generating ONE adaptive programming quiz question at a time.
${getTeachingLanguageDirective(String(teachingLanguage))}
${getSkillLevelDirective(String(skillLevel))}
Performance hint: ${String(performanceHint)}. Adjust difficulty accordingly.
Do not repeat previous questions.`;

  try {
    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: CHAT_MODEL,
        system_instruction: systemInstruction,
        input: `Language: ${String(language)}\nPreferred question type: ${String(preferredType)}\nPrevious questions: ${JSON.stringify(Array.isArray(previousQuestions) ? previousQuestions.slice(-8) : [])}\n\nCode:\n${numbered}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              type: { type: 'string', enum: ['conceptual', 'syntax', 'logic', 'output', 'coding'] },
              difficulty: { type: 'string', enum: ['easy', 'medium', 'hard'] },
              question: { type: 'string' },
              options: { type: 'array', items: { type: 'string' } },
              hint: { type: 'string' },
              expectedConcept: { type: 'string' },
              lineReference: { type: 'integer' },
            },
            required: ['type', 'difficulty', 'question', 'hint', 'expectedConcept'],
          },
        },
        generation_config: { thinking_level: 'low' },
        store: false,
      }),
    );

    const parsed = extractJsonObject<Record<string, unknown>>(interaction.output_text);
    res.json({
      id: `q_${Date.now()}`,
      ...parsed,
    });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/quiz/evaluate', async (req, res) => {
  if (!guardApi(req, res)) return;

  const {
    code = '',
    question = '',
    expectedConcept = '',
    studentAnswer = '',
    teachingLanguage = 'bn-en',
  } = req.body ?? {};

  if (typeof studentAnswer !== 'string' || !studentAnswer.trim()) {
    res.status(400).json({ error: 'Please enter an answer before submitting.' });
    return;
  }

  const systemInstruction = `You are CodeTutor AI grading a student's answer constructively.
${getTeachingLanguageDirective(String(teachingLanguage))}
Score from 0 to 100. Mark isCorrect true if score >= 70. Explain clearly what was right, what was missed, and give a concise encouraging tip.`;

  try {
    const interaction = await withRetry(() =>
      ai.interactions.create({
        model: CHAT_MODEL,
        system_instruction: systemInstruction,
        input: `Question: ${String(question).slice(0, 1000)}\nExpected concept: ${String(expectedConcept).slice(0, 1000)}\nStudent answer: ${studentAnswer.trim().slice(0, 1500)}\n\nCode context:\n${String(code).slice(0, 6000)}`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              isCorrect: { type: 'boolean' },
              score: { type: 'integer' },
              feedback: { type: 'string' },
            },
            required: ['isCorrect', 'score', 'feedback'],
          },
        },
        generation_config: { thinking_level: 'low' },
        store: false,
      }),
    );

    const parsed = extractJsonObject<{ isCorrect: boolean; score: number; feedback: string }>(
      interaction.output_text,
    );
    res.json(parsed);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

const server = http.createServer(app);

// Real-time Gemini Live API WebSocket bridge at /api/live
const wss = new WebSocketServer({ server, path: '/api/live' });

wss.on('connection', async (clientWs: WebSocket, req) => {
  const url = new URL(req.url || '/api/live', `http://${req.headers.host || 'localhost'}`);
  const voiceParam = url.searchParams.get('voice') || 'Zephyr';
  const safeVoice = ALLOWED_VOICES.has(voiceParam) ? voiceParam : 'Zephyr';
  const teachingLanguage = url.searchParams.get('lang') || 'bn-en';

  if (!hasGeminiApiKey()) {
    clientWs.send(
      JSON.stringify({
        type: 'error',
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      }),
    );
    clientWs.close();
    return;
  }

  let closed = false;
  let sessionRef: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;

  const baseInstruction = `You are CodeTutor AI conducting a real-time spoken programming lesson.
${getTeachingLanguageDirective(teachingLanguage)}
Keep spoken responses concise (2-4 natural sentences), warm, and easy to follow without reading punctuation mechanically. Pause naturally so the student can interrupt and ask follow-up questions.`;

  try {
    sessionRef = await liveAi.live.connect({
      model: LIVE_MODEL,
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: safeVoice } },
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        systemInstruction: baseInstruction,
      },
      callbacks: {
        onmessage: (message: LiveServerMessage) => {
          if (closed || clientWs.readyState !== 1) return;
          const content = message.serverContent;
          if (content?.inputTranscription?.text) {
            clientWs.send(
              JSON.stringify({ type: 'inputTranscript', text: content.inputTranscription.text }),
            );
          }
          if (content?.outputTranscription?.text) {
            clientWs.send(
              JSON.stringify({ type: 'outputTranscript', text: content.outputTranscription.text }),
            );
          }
          for (const part of content?.modelTurn?.parts ?? []) {
            if (part.inlineData?.data) {
              clientWs.send(
                JSON.stringify({ type: 'audio', data: part.inlineData.data }),
              );
            }
          }
          if (content?.interrupted) {
            clientWs.send(JSON.stringify({ type: 'interrupted' }));
          }
          if (content?.turnComplete) {
            clientWs.send(JSON.stringify({ type: 'turnComplete' }));
          }
        },
        onerror: (err: unknown) => {
          if (closed || clientWs.readyState !== 1) return;
          const msg = err instanceof Error ? err.message : 'Live voice session error.';
          clientWs.send(JSON.stringify({ type: 'error', error: msg }));
        },
        onclose: () => {
          if (!closed && clientWs.readyState === 1) {
            clientWs.send(JSON.stringify({ type: 'closed' }));
          }
        },
      },
    });

    if (clientWs.readyState === 1) {
      clientWs.send(JSON.stringify({ type: 'ready', model: LIVE_MODEL, voice: safeVoice }));
    }
  } catch (err) {
    const formatted = formatGeminiError(err);
    if (clientWs.readyState === 1) {
      clientWs.send(JSON.stringify({ type: 'error', error: formatted.message }));
      clientWs.close();
    }
    return;
  }

  clientWs.on('message', (raw) => {
    if (!sessionRef || closed) return;
    try {
      const msg = JSON.parse(raw.toString()) as {
        type?: string;
        audio?: string;
        text?: string;
        context?: string;
      };
      if (msg.type === 'audio' && typeof msg.audio === 'string' && msg.audio.length > 0) {
        sessionRef.sendRealtimeInput({
          audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
        });
      } else if (msg.type === 'text' && typeof msg.text === 'string' && msg.text.trim()) {
        sessionRef.sendRealtimeInput({ text: msg.text.trim().slice(0, 1200) });
      } else if (msg.type === 'context' && typeof msg.context === 'string') {
        sessionRef.sendContextUpdate({
          systemInstruction: `${baseInstruction}\n\nCurrent lesson context:\n${msg.context.slice(0, 6000)}`,
        });
      }
    } catch {
      // Ignore malformed client frames
    }
  });

  clientWs.on('close', () => {
    closed = true;
    try {
      sessionRef?.close();
    } catch {
      // Ignore close errors
    }
    sessionRef = null;
  });
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`CodeTutor AI server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
