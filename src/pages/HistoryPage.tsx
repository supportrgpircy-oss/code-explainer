import { useMemo, useState } from 'react';
import { ArrowRight, Search, Trash2 } from 'lucide-react';
import type { LessonRecord, SupportedLanguage } from '../types';
import { getLanguageMeta } from '../utils/languageDetect';
import { formatRelativeDate } from '../utils/codeLineHelpers';

interface HistoryPageProps {
  lessons: LessonRecord[];
  activeLessonId: string;
  onOpenLesson: (id: string) => void;
  onDeleteLesson: (id: string) => void;
  onGoDashboard: () => void;
}

export function HistoryPage({
  lessons,
  activeLessonId,
  onOpenLesson,
  onDeleteLesson,
  onGoDashboard,
}: HistoryPageProps) {
  const [query, setQuery] = useState('');
  const [langFilter, setLangFilter] = useState<'all' | SupportedLanguage>('all');

  const availableLangs = useMemo(() => {
    const set = new Set<SupportedLanguage>();
    lessons.forEach((l) => set.add(l.language));
    return Array.from(set);
  }, [lessons]);

  const filtered = useMemo(() => {
    return lessons.filter((lesson) => {
      if (langFilter !== 'all' && lesson.language !== langFilter) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          lesson.title.toLowerCase().includes(q) ||
          lesson.sourceCode.toLowerCase().includes(q) ||
          lesson.language.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [lessons, query, langFilter]);

  return (
    <main className="mx-auto max-w-[1040px] px-4 py-8 sm:px-6 space-y-6 pb-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Learning History
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Reopen any previous code analysis and resume from your last active line.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoDashboard}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:text-slate-950 cursor-pointer whitespace-nowrap"
        >
          New Analysis
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <label htmlFor="history-search" className="sr-only">
            Search lessons
          </label>
          <input
            id="history-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, code, or language..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-800 dark:bg-[#0F1524] dark:text-slate-100"
          />
        </div>

        <label htmlFor="history-lang-filter" className="sr-only">
          Filter by language
        </label>
        <select
          id="history-lang-filter"
          value={langFilter}
          onChange={(e) => setLangFilter(e.target.value as 'all' | SupportedLanguage)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 dark:border-slate-800 dark:bg-[#0F1524] dark:text-slate-100"
        >
          <option value="all">All Languages</option>
          {availableLangs.map((l) => (
            <option key={l} value={l}>
              {getLanguageMeta(l).label}
            </option>
          ))}
        </select>
      </div>

      {/* Lesson List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#0F1524] dark:text-slate-400">
          No lessons match your current filter.
        </div>
      ) : (
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white overflow-hidden dark:divide-slate-800 dark:border-slate-800 dark:bg-[#0F1524]">
          {filtered.map((lesson) => {
            const isCurrent = lesson.id === activeLessonId;
            return (
              <div
                key={lesson.id}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <h2 className="font-medium text-sm text-slate-900 truncate dark:text-white">
                      {lesson.title}
                    </h2>
                    {isCurrent && (
                      <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                        · Active
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{getLanguageMeta(lesson.language).label}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {lesson.analysis.lineExplanations.length} lines
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Last line {lesson.lastActiveLine}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatRelativeDate(lesson.updatedAt)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenLesson(lesson.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 cursor-pointer"
                  >
                    Resume
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  {lessons.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteLesson(lesson.id)}
                      aria-label={`Delete lesson ${lesson.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
