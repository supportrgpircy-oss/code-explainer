import type {
  CodeAnalysisResult,
  QuizQuestion,
  SkillLevel,
  SupportedLanguage,
  TeachingLanguage,
  VoiceName,
} from '../types';

async function readJsonOrThrow<T>(response: Response): Promise<T> {
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) {
    throw new Error(data?.error || `Request failed with status ${response.status}`);
  }
  return data;
}

export async function checkServerHealth(): Promise<{
  ok: boolean;
  configured: boolean;
  models: { analysis: string; chat: string; tts: string; live: string };
}> {
  const res = await fetch('/api/health');
  return readJsonOrThrow(res);
}

export async function analyzeCode(payload: {
  code: string;
  language: SupportedLanguage;
  teachingLanguage: TeachingLanguage;
  skillLevel: SkillLevel;
}): Promise<CodeAnalysisResult> {
  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return readJsonOrThrow<CodeAnalysisResult>(res);
}

export async function extractCodeFromScreenshot(payload: {
  imageBase64: string;
  mimeType: string;
}): Promise<{
  extractedCode: string;
  detectedLanguage: string;
  uncertainLines: Array<{ lineNumber: number; reason: string }>;
  confidenceNote: string;
}> {
  const res = await fetch('/api/ocr', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return readJsonOrThrow(res);
}

export async function askTutorChat(payload: {
  code: string;
  language: SupportedLanguage;
  selectedLine: number | null;
  teachingLanguage: TeachingLanguage;
  skillLevel: SkillLevel;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  message: string;
}): Promise<{
  reply: string;
  followUpSuggestions: string[];
  modelUsed: string;
}> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return readJsonOrThrow(res);
}

export async function synthesizeSpeech(payload: {
  text: string;
  voice: VoiceName;
  teachingLanguage: TeachingLanguage;
}): Promise<{
  audioBase64: string;
  mimeType: string;
  modelUsed: string;
  cached: boolean;
}> {
  const res = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return readJsonOrThrow(res);
}

export async function generateQuizQuestion(payload: {
  code: string;
  language: SupportedLanguage;
  teachingLanguage: TeachingLanguage;
  skillLevel: SkillLevel;
  previousQuestions: string[];
  preferredType: QuizQuestion['type'];
  performanceHint: string;
}): Promise<QuizQuestion> {
  const res = await fetch('/api/quiz/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return readJsonOrThrow<QuizQuestion>(res);
}

export async function evaluateQuizAnswer(payload: {
  code: string;
  question: string;
  expectedConcept: string;
  studentAnswer: string;
  teachingLanguage: TeachingLanguage;
}): Promise<{
  isCorrect: boolean;
  score: number;
  feedback: string;
}> {
  const res = await fetch('/api/quiz/evaluate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return readJsonOrThrow(res);
}
