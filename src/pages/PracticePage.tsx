import { useState } from 'react';
import { CheckCircle2, HelpCircle, Loader2, Sparkles, XCircle } from 'lucide-react';
import { evaluateQuizAnswer, generateQuizQuestion } from '../services/api';
import { SafeRichText } from '../components/SafeRichText';
import type {
  LessonRecord,
  QuizAttempt,
  QuizQuestion,
  SkillLevel,
  TeachingLanguage,
} from '../types';
import { formatRelativeDate } from '../utils/codeLineHelpers';
import { getLanguageMeta } from '../utils/languageDetect';

interface PracticePageProps {
  lessons: LessonRecord[];
  activeLesson: LessonRecord;
  attempts: QuizAttempt[];
  teachingLanguage: TeachingLanguage;
  skillLevel: SkillLevel;
  onSelectLesson: (id: string) => void;
  onRecordAttempt: (attempt: QuizAttempt) => void;
}

const DEFAULT_SAMPLE_QUESTION: QuizQuestion = {
  id: 'starter-q-1',
  type: 'output',
  difficulty: 'easy',
  question: 'What is the final value printed by `sum` after the `for` loop completes from `i = 1` to `i <= 5`?',
  options: ['10', '15', '20', '5'],
  hint: 'Add 1 + 2 + 3 + 4 + 5 step by step.',
  expectedConcept: '15 (sum of integers from 1 through 5)',
  lineReference: 5,
};

export function PracticePage({
  lessons,
  activeLesson,
  attempts,
  teachingLanguage,
  skillLevel,
  onSelectLesson,
  onRecordAttempt,
}: PracticePageProps) {
  const [questionType, setQuestionType] = useState<QuizQuestion['type']>('conceptual');
  const [currentQ, setCurrentQ] = useState<QuizQuestion>(DEFAULT_SAMPLE_QUESTION);
  const [answer, setAnswer] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [loadingQ, setLoadingQ] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; score: number; feedback: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const recentScores = attempts.slice(0, 5).map((a) => a.score);
  const avgScore =
    recentScores.length > 0
      ? Math.round(recentScores.reduce((s, n) => s + n, 0) / recentScores.length)
      : null;

  const performanceHint =
    avgScore === null ? 'balanced' : avgScore >= 85 ? 'increase difficulty slightly' : avgScore < 60 ? 'give simpler step-by-step practice' : 'balanced';

  const handleGenerate = async () => {
    setError(null);
    setFeedback(null);
    setAnswer('');
    setShowHint(false);
    setLoadingQ(true);
    try {
      const next = await generateQuizQuestion({
        code: activeLesson.sourceCode,
        language: activeLesson.language,
        teachingLanguage,
        skillLevel,
        previousQuestions: [currentQ.question, ...attempts.slice(0, 6).map((a) => a.question)],
        preferredType: questionType,
        performanceHint,
      });
      setCurrentQ(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate quiz question.');
    } finally {
      setLoadingQ(false);
    }
  };

  const handleEvaluate = async () => {
    if (!answer.trim()) return;
    setError(null);
    setEvaluating(true);
    try {
      const result = await evaluateQuizAnswer({
        code: activeLesson.sourceCode,
        question: currentQ.question,
        expectedConcept: currentQ.expectedConcept,
        studentAnswer: answer.trim(),
        teachingLanguage,
      });
      setFeedback(result);
      onRecordAttempt({
        id: `att_${Date.now()}`,
        lessonId: activeLesson.id,
        lessonTitle: activeLesson.title,
        question: currentQ.question,
        type: currentQ.type,
        submittedAnswer: answer.trim(),
        isCorrect: result.isCorrect,
        score: result.score,
        feedback: result.feedback,
        createdAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not evaluate answer.');
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <main className="mx-auto max-w-[1040px] px-4 py-8 sm:px-6 space-y-8 pb-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Practice &amp; Guided Exercises
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Test your understanding one question at a time based on any saved lesson.
          </p>
        </div>
        {avgScore !== null && (
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {attempts.length} attempts · Avg {avgScore}%
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0F1524]">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="practice-lesson" className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Lesson
            </label>
            <select
              id="practice-lesson"
              value={activeLesson.id}
              onChange={(e) => onSelectLesson(e.target.value)}
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title} ({getLanguageMeta(l.language).label})
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="practice-type" className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Type
            </label>
            <select
              id="practice-type"
              value={questionType}
              onChange={(e) => setQuestionType(e.target.value as QuizQuestion['type'])}
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              <option value="conceptual">Conceptual</option>
              <option value="syntax">Syntax</option>
              <option value="logic">Logic</option>
              <option value="output">Output Prediction</option>
              <option value="coding">Coding Challenge</option>
            </select>
          </div>
        </div>
        <button
          type="button"
          disabled={loadingQ}
          onClick={() => void handleGenerate()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-indigo-500 dark:text-slate-950 cursor-pointer whitespace-nowrap"
        >
          {loadingQ ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          New Question
        </button>
      </div>

      {/* Question Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5 dark:border-slate-800 dark:bg-[#0F1524]">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            {currentQ.type.toUpperCase()} · {currentQ.difficulty}
            {currentQ.lineReference ? ` · Line ${currentQ.lineReference}` : ''}
          </span>
          <button
            type="button"
            onClick={() => setShowHint((h) => !h)}
            className="inline-flex items-center gap-1 text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            {showHint ? 'Hide Hint' : 'Show Hint'}
          </button>
        </div>

        <SafeRichText
          text={currentQ.question}
          className="text-base font-medium text-slate-900 dark:text-white"
        />

        {showHint && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
            <strong>Hint:</strong> {currentQ.hint}
          </div>
        )}

        {currentQ.options && currentQ.options.length > 0 && (
          <div className="grid gap-2 sm:grid-cols-2">
            {currentQ.options.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setAnswer(opt)}
                className={`rounded-lg border px-4 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                  answer === opt
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-900 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        )}

        <div className="space-y-2">
          <label htmlFor="quiz-answer" className="text-xs font-medium text-slate-700 dark:text-slate-300">
            Your answer
          </label>
          <textarea
            id="quiz-answer"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            rows={3}
            placeholder="Write your answer or explanation in Bangla or English..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={!answer.trim() || evaluating}
            onClick={() => void handleEvaluate()}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-indigo-500 dark:text-slate-950 cursor-pointer"
          >
            {evaluating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            Check Answer
          </button>
        </div>

        {feedback && (
          <div
            className={`rounded-lg border p-4 text-sm space-y-1.5 ${
              feedback.isCorrect
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200'
                : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold">
              {feedback.isCorrect ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <XCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              )}
              <span>
                {feedback.isCorrect ? 'Great understanding' : 'Keep practicing'} ·{' '}
                <span className="font-mono tabular-nums">{feedback.score}%</span>
              </span>
            </div>
            <SafeRichText text={feedback.feedback} className="text-xs leading-relaxed" />
          </div>
        )}
      </section>

      {/* Attempt History */}
      {attempts.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Recent Attempts
          </h2>
          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white overflow-hidden dark:divide-slate-800 dark:border-slate-800 dark:bg-[#0F1524]">
            {attempts.slice(0, 8).map((att) => (
              <div key={att.id} className="px-5 py-3.5 text-xs space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-slate-900 dark:text-white">
                    {att.lessonTitle} · {att.type}
                  </span>
                  <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {att.score}% · {formatRelativeDate(att.createdAt)}
                  </span>
                </div>
                <p className="text-slate-600 dark:text-slate-400 truncate">{att.question}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
