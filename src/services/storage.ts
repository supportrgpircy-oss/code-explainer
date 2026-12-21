import { SEED_LESSONS } from '../data/seedLessons';
import type {
  BookmarkItem,
  LessonRecord,
  QuizAttempt,
  UsageStats,
  UserPreferences,
} from '../types';

const KEYS = {
  lessons: 'codetutor_lessons_v1',
  bookmarks: 'codetutor_bookmarks_v1',
  quizAttempts: 'codetutor_quiz_attempts_v1',
  preferences: 'codetutor_preferences_v1',
  usage: 'codetutor_usage_v1',
  activeLessonId: 'codetutor_active_lesson_v1',
} as const;

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'light',
  teachingLanguage: 'bn-en',
  skillLevel: 'beginner',
  voiceEnabled: true,
  voiceSpeed: 1.0,
  voicePreference: 'Kore',
  voiceMode: 'listen',
  guidedPause: false,
  volume: 0.9,
};

export const DEFAULT_USAGE: UsageStats = {
  analysesRun: 0,
  chatMessages: 0,
  ttsSegmentsGenerated: 0,
  liveSessionsStarted: 0,
  ocrExtractions: 0,
  estimatedTokens: 0,
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLessons(): LessonRecord[] {
  const saved = safeRead<LessonRecord[] | null>(KEYS.lessons, null);
  if (!saved || saved.length === 0) {
    safeWrite(KEYS.lessons, SEED_LESSONS);
    return SEED_LESSONS;
  }
  return saved;
}

export function saveLessons(lessons: LessonRecord[]): void {
  safeWrite(KEYS.lessons, lessons);
}

export function loadActiveLessonId(fallbackId: string): string {
  return safeRead<string>(KEYS.activeLessonId, fallbackId);
}

export function saveActiveLessonId(id: string): void {
  safeWrite(KEYS.activeLessonId, id);
}

export function loadBookmarks(): BookmarkItem[] {
  return safeRead<BookmarkItem[]>(KEYS.bookmarks, []);
}

export function saveBookmarks(bookmarks: BookmarkItem[]): void {
  safeWrite(KEYS.bookmarks, bookmarks);
}

export function loadQuizAttempts(): QuizAttempt[] {
  return safeRead<QuizAttempt[]>(KEYS.quizAttempts, []);
}

export function saveQuizAttempts(attempts: QuizAttempt[]): void {
  safeWrite(KEYS.quizAttempts, attempts);
}

export function loadPreferences(): UserPreferences {
  const saved = safeRead<Partial<UserPreferences>>(KEYS.preferences, {});
  return { ...DEFAULT_PREFERENCES, ...saved };
}

export function savePreferences(prefs: UserPreferences): void {
  safeWrite(KEYS.preferences, prefs);
}

export function loadUsage(): UsageStats {
  const saved = safeRead<Partial<UsageStats>>(KEYS.usage, {});
  return { ...DEFAULT_USAGE, ...saved };
}

export function saveUsage(stats: UsageStats): void {
  safeWrite(KEYS.usage, stats);
}

export function clearAllLocalData(): void {
  Object.values(KEYS).forEach((k) => {
    try {
      window.localStorage.removeItem(k);
    } catch {
      // ignore
    }
  });
}
