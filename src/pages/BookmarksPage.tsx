import { ArrowRight, Bookmark, Trash2 } from 'lucide-react';
import type { BookmarkItem } from '../types';
import { getLanguageMeta } from '../utils/languageDetect';
import { formatRelativeDate } from '../utils/codeLineHelpers';

interface BookmarksPageProps {
  bookmarks: BookmarkItem[];
  onJumpToBookmark: (lessonId: string, lineNumber: number) => void;
  onRemoveBookmark: (id: string) => void;
}

export function BookmarksPage({
  bookmarks,
  onJumpToBookmark,
  onRemoveBookmark,
}: BookmarksPageProps) {
  return (
    <main className="mx-auto max-w-[1040px] px-4 py-8 sm:px-6 space-y-6 pb-16">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Saved Bookmarks
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Important lines and explanations you saved while studying.
        </p>
      </div>

      {bookmarks.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-2 dark:border-slate-800 dark:bg-[#0F1524]">
          <Bookmark className="mx-auto h-6 w-6 text-slate-400" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            No bookmarks saved yet
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Click the bookmark icon next to any line inside the Workspace to save it here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white overflow-hidden dark:divide-slate-800 dark:border-slate-800 dark:bg-[#0F1524]">
          {bookmarks.map((bm) => (
            <div
              key={bm.id}
              className="flex flex-wrap items-start justify-between gap-4 px-5 py-4"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {bm.lessonTitle}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{getLanguageMeta(bm.language).label}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">Line {bm.lineNumber}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatRelativeDate(bm.createdAt)}</span>
                </div>
                <div className="text-xs font-medium text-indigo-700 dark:text-indigo-300">
                  {bm.concept}
                </div>
                <pre className="overflow-x-auto rounded-md border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100">
                  {bm.codeLine}
                </pre>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onJumpToBookmark(bm.lessonId, bm.lineNumber)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-800 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:text-slate-100 cursor-pointer"
                >
                  Open
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveBookmark(bm.id)}
                  aria-label={`Remove bookmark for line ${bm.lineNumber}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
