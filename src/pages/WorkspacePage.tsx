import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Headphones,
  Loader2,
  Moon,
  Pause,
  Sun,
  Volume2,
} from 'lucide-react';
import { CodeEditorPanel } from '../components/CodeEditorPanel';
import { ExecutionVisualizer } from '../components/ExecutionVisualizer';
import { MermaidFlowchart } from '../components/MermaidFlowchart';
import { SandboxPlayground } from '../components/SandboxPlayground';
import { SafeRichText } from '../components/SafeRichText';
import { TutorChatPanel } from '../components/TutorChatPanel';
import { VoiceTeachingBar, type HearRequest } from '../components/VoiceTeachingBar';
import type {
  BookmarkItem,
  ChatMessage,
  LessonRecord,
  SupportedLanguage,
  UserPreferences,
} from '../types';
import { findExplanationIndexForLine } from '../utils/codeLineHelpers';
import { getLanguageMeta } from '../utils/languageDetect';

type CenterTab =
  | 'lines'
  | 'overview'
  | 'execution'
  | 'bugs'
  | 'improve'
  | 'flowchart'
  | 'playground';

type MobilePane = 'code' | 'explain' | 'trace' | 'tutor';
type ImproveTier = 'beginner' | 'clean' | 'optimized';

interface WorkspacePageProps {
  lesson: LessonRecord;
  bookmarks: BookmarkItem[];
  preferences: UserPreferences;
  isAnalyzing: boolean;
  analysisError: string | null;
  chatSending: boolean;
  chatError: string | null;
  onUpdateCode: (code: string) => void;
  onUpdateLanguage: (lang: SupportedLanguage) => void;
  onAnalyze: () => void;
  onSelectLine: (lineNumber: number) => void;
  onToggleBookmark: (lineNumber: number) => void;
  onSendChat: (text: string) => void;
  onClearChatError: () => void;
  onSaveVoiceTranscript: (role: 'user' | 'assistant', text: string) => void;
  onOpenOcr: () => void;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onTtsGenerated: () => void;
  onLiveStarted: () => void;
  onGoPractice: () => void;
}

export function WorkspacePage({
  lesson,
  bookmarks,
  preferences,
  isAnalyzing,
  analysisError,
  chatSending,
  chatError,
  onUpdateCode,
  onUpdateLanguage,
  onAnalyze,
  onSelectLine,
  onToggleBookmark,
  onSendChat,
  onClearChatError,
  onSaveVoiceTranscript,
  onOpenOcr,
  onUpdatePreferences,
  onTtsGenerated,
  onLiveStarted,
  onGoPractice,
}: WorkspacePageProps) {
  const [centerTab, setCenterTab] = useState<CenterTab>('lines');
  const [mobilePane, setMobilePane] = useState<MobilePane>('explain');
  const [improveTier, setImproveTier] = useState<ImproveTier>('clean');
  const [openLiveSignal, setOpenLiveSignal] = useState(0);
  const [hearRequest, setHearRequest] = useState<HearRequest | null>(null);
  const [voiceState, setVoiceState] = useState({ isPlaying: false, isLoading: false });
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const triggerHear = (options: {
    segmentIndex?: number;
    autoAdvance: boolean;
    toggleIfPlaying?: boolean;
  }) => {
    setHearRequest({
      nonce: Date.now() + Math.random(),
      ...options,
    });
  };

  const explanations = lesson.analysis.lineExplanations;
  const activeLine = lesson.lastActiveLine || explanations[0]?.lineNumber || 1;
  const activeSegIdx = useMemo(() => {
    const idx = findExplanationIndexForLine(explanations, activeLine);
    return idx >= 0 ? idx : 0;
  }, [explanations, activeLine]);
  const activeExp = explanations[activeSegIdx];

  const bugLines = useMemo(
    () => lesson.analysis.bugs.map((b) => b.lineNumber),
    [lesson.analysis.bugs],
  );

  const bookmarkedLines = useMemo(
    () => bookmarks.filter((b) => b.lessonId === lesson.id).map((b) => b.lineNumber),
    [bookmarks, lesson.id],
  );

  const langMeta = getLanguageMeta(lesson.language);

  const handleSelectSegment = (idx: number) => {
    const seg = explanations[idx];
    if (seg) {
      onSelectLine(seg.lineNumber);
    }
  };

  const copySnippet = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1500);
  };

  const tabItems: Array<{ id: CenterTab; label: string }> = [
    { id: 'lines', label: 'Line-by-Line' },
    { id: 'overview', label: 'Logic' },
    { id: 'execution', label: 'Execution' },
    { id: 'bugs', label: `Bugs (${lesson.analysis.bugs.length})` },
    { id: 'improve', label: 'Improve' },
    { id: 'flowchart', label: 'Flowchart' },
    { id: 'playground', label: 'Playground' },
  ];

  const renderCenterContent = (forceTab?: CenterTab) => {
    const tab = forceTab ?? centerTab;

    if (isAnalyzing) {
      return (
        <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-3 p-8 text-center">
          <Loader2 className="h-7 w-7 animate-spin text-indigo-600 dark:text-indigo-400" />
          <div className="space-y-1">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Analyzing your {langMeta.label} code
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Generating line-by-line breakdowns, syntax tokens, simulated execution trace, and flowchart...
            </p>
          </div>
        </div>
      );
    }

    if (tab === 'overview') {
      const logic = lesson.analysis.logicBreakdown;
      return (
        <div className="space-y-6">
          <div className="space-y-2">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {lesson.analysis.title}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {langMeta.label} · {lesson.analysis.difficulty} · {explanations.length} explained lines
            </p>
            <SafeRichText text={lesson.analysis.summary} className="text-sm text-slate-700 dark:text-slate-200" />
          </div>

          <div className="space-y-2 border-t border-slate-200 pt-5 dark:border-slate-800">
            <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Key Takeaways
            </h4>
            <ul className="space-y-1.5 list-disc pl-5 text-sm text-slate-700 dark:text-slate-300">
              {lesson.analysis.keyTakeaways.map((tip, i) => (
                <li key={i}>
                  <SafeRichText text={tip} />
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2 border-t border-slate-200 pt-5 dark:border-slate-800">
            <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Algorithmic Thinking &amp; Interactions
            </h4>
            <SafeRichText text={logic.overview} className="text-sm text-slate-700 dark:text-slate-300" />
            <SafeRichText text={logic.interactions} className="text-sm text-slate-600 dark:text-slate-400" />
          </div>

          <div className="space-y-3 border-t border-slate-200 pt-5 dark:border-slate-800">
            <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Program Components
            </h4>
            <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 overflow-hidden dark:divide-slate-800 dark:border-slate-800">
              {logic.components.map((comp, idx) => (
                <div
                  key={`${comp.name}-${idx}`}
                  className="flex flex-wrap items-start justify-between gap-2 bg-white px-4 py-3 text-xs dark:bg-[#0F1524]"
                >
                  <div className="space-y-0.5 max-w-[75%]">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {comp.name}{' '}
                      <span className="font-normal text-slate-500 dark:text-slate-400">
                        · {comp.category}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">{comp.summary}</p>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {comp.lines.slice(0, 4).map((ln) => (
                      <button
                        key={ln}
                        type="button"
                        onClick={() => {
                          onSelectLine(ln);
                          setCenterTab('lines');
                        }}
                        className="rounded border border-slate-200 px-2 py-0.5 font-mono text-[11px] text-indigo-700 hover:bg-indigo-50 dark:border-slate-700 dark:text-indigo-300 cursor-pointer"
                      >
                        L{ln}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-200 pt-5 dark:border-slate-800">
            <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Simplified Pseudocode
            </h4>
            <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100 dark:border-slate-800">
              {logic.pseudocode}
            </pre>
          </div>
        </div>
      );
    }

    if (tab === 'execution') {
      return (
        <ExecutionVisualizer
          trace={lesson.analysis.executionTrace}
          onHighlightLine={onSelectLine}
        />
      );
    }

    if (tab === 'bugs') {
      if (lesson.analysis.bugs.length === 0) {
        return (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-4 w-4" />
              No major bugs detected
            </div>
            <p className="mt-1 text-xs">
              This code looks structurally sound for the current example. Use the Improve tab to explore cleaner or faster variations.
            </p>
          </div>
        );
      }

      return (
        <div className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Bug Detective highlights potential errors and edge cases without silently changing your code.
          </p>
          {lesson.analysis.bugs.map((bug, idx) => (
            <article
              key={`${bug.lineNumber}-${idx}`}
              className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-[#0F1524]"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-xs">
                    <AlertTriangle
                      className={`h-3.5 w-3.5 ${
                        bug.severity === 'error'
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    />
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {bug.title}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Line {bug.lineNumber} · {bug.category} · {bug.severity}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectLine(bug.lineNumber)}
                  className="rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-indigo-700 hover:bg-indigo-50 dark:border-slate-700 dark:text-indigo-300 cursor-pointer"
                >
                  Jump to Line {bug.lineNumber}
                </button>
              </div>
              <div className="text-xs space-y-1.5 text-slate-700 dark:text-slate-300">
                <p><strong>Root cause:</strong> {bug.rootCause}</p>
                <p><strong>Why it happens:</strong> {bug.whyItHappens}</p>
                <p><strong>Why fix works:</strong> {bug.whyCorrectionWorks}</p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Suggested correction</span>
                  <button
                    type="button"
                    onClick={() => copySnippet(`bug-${idx}`, bug.correctedLine)}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <Copy className="h-3 w-3" />
                    {copiedKey === `bug-${idx}` ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="overflow-x-auto rounded-md bg-slate-950 p-3 font-mono text-xs text-emerald-300">
                  {bug.correctedLine}
                </pre>
              </div>
            </article>
          ))}
        </div>
      );
    }

    if (tab === 'improve') {
      const imp = lesson.analysis.improvements[improveTier];
      return (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit dark:bg-slate-800/80">
            {([
              ['beginner', 'Beginner-friendly'],
              ['clean', 'Clean & Readable'],
              ['optimized', 'Optimized'],
            ] as Array<[ImproveTier, string]>).map(([tier, label]) => (
              <button
                key={tier}
                type="button"
                onClick={() => setImproveTier(tier)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
                  improveTier === tier
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 dark:border-slate-800 dark:bg-[#0F1524]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  {imp.title}
                </h3>
                <p className="text-xs font-mono text-indigo-700 dark:text-indigo-300">
                  {imp.complexity}
                </p>
              </div>
              <button
                type="button"
                onClick={() => copySnippet(`imp-${improveTier}`, imp.code)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedKey === `imp-${improveTier}` ? 'Copied' : 'Copy Code'}
              </button>
            </div>
            <div className="grid gap-3 text-xs text-slate-600 dark:text-slate-300 sm:grid-cols-2">
              <div>
                <span className="font-semibold text-slate-800 dark:text-slate-100">Readability: </span>
                {imp.readabilityNote}
              </div>
              <div>
                <span className="font-semibold text-slate-800 dark:text-slate-100">Performance: </span>
                {imp.performanceNote}
              </div>
            </div>
            <pre className="overflow-x-auto rounded-lg bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
              {imp.code}
            </pre>
          </div>
        </div>
      );
    }

    if (tab === 'flowchart') {
      return (
        <MermaidFlowchart
          chartCode={lesson.analysis.mermaidFlowchart}
          theme={preferences.theme}
        />
      );
    }

    if (tab === 'playground') {
      return (
        <SandboxPlayground
          code={lesson.sourceCode}
          language={lesson.language}
          simulatedOutput={lesson.analysis.executionTrace.expectedOutput}
        />
      );
    }

    // Default: Line-by-Line Explanation
    if (!activeExp) {
      return (
        <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
          Click Analyze Code in the editor to generate line-by-line explanations.
        </div>
      );
    }

    const isBookmarked = bookmarkedLines.includes(activeExp.lineNumber);

    return (
      <div className="space-y-5">
        {/* Active Line Detailed Inspector */}
        <article className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-4 dark:border-indigo-500/30 dark:bg-indigo-500/5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-indigo-700 dark:text-indigo-300 font-medium">
                <span className="font-mono tabular-nums">Line {activeExp.lineNumber}</span>
                <span aria-hidden="true">·</span>
                <span>{activeExp.concept}</span>
                {activeExp.isStructural && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-500 dark:text-slate-400">Structural</span>
                  </>
                )}
              </div>
              <pre className="w-full overflow-x-auto font-mono text-xs text-slate-900 bg-white border border-slate-200 rounded-md px-3 py-2 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-100">
                {activeExp.code.trim()}
              </pre>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() =>
                  triggerHear({
                    segmentIndex: activeSegIdx,
                    autoAdvance: false,
                    toggleIfPlaying: true,
                  })
                }
                disabled={voiceState.isLoading}
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-indigo-600 px-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 dark:bg-indigo-500 dark:text-slate-950 cursor-pointer whitespace-nowrap"
              >
                {voiceState.isLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : voiceState.isPlaying ? (
                  <Pause className="h-3.5 w-3.5" />
                ) : (
                  <Headphones className="h-3.5 w-3.5" />
                )}
                <span>{voiceState.isLoading ? 'Loading' : voiceState.isPlaying ? 'Pause' : 'Hear'}</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleBookmark(activeExp.lineNumber)}
                aria-label={isBookmarked ? 'Remove line bookmark' : 'Bookmark this line'}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-md border cursor-pointer ${
                  isBookmarked
                    ? 'border-amber-300 bg-amber-50 text-amber-600 dark:border-amber-600 dark:bg-amber-950/50 dark:text-amber-400'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
              </button>
              <button
                type="button"
                disabled={activeSegIdx <= 0}
                onClick={() => handleSelectSegment(activeSegIdx - 1)}
                aria-label="Previous explained line"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={activeSegIdx >= explanations.length - 1}
                onClick={() => handleSelectSegment(activeSegIdx + 1)}
                aria-label="Next explained line"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* What / Why / How */}
          <dl className="grid gap-3 text-sm text-slate-800 dark:text-slate-200">
            <div>
              <dt className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">What it does</dt>
              <dd className="mt-0.5"><SafeRichText text={activeExp.what} /></dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Why it is needed</dt>
              <dd className="mt-0.5"><SafeRichText text={activeExp.why} /></dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">How it works</dt>
              <dd className="mt-0.5"><SafeRichText text={activeExp.how} /></dd>
            </div>
          </dl>

          {/* Syntax Breakdown Table */}
          {activeExp.syntaxBreakdown.length > 0 && (
            <div className="space-y-1.5">
              <h4 className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Syntax breakdown
              </h4>
              <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
                <table className="w-full text-left text-xs">
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {activeExp.syntaxBreakdown.map((tok, i) => (
                      <tr key={`${tok.token}-${i}`}>
                        <td className="px-3 py-2 font-mono font-semibold text-indigo-700 dark:text-indigo-300 whitespace-nowrap">
                          {tok.token}
                        </td>
                        <td className="px-3 py-2 font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {tok.role}
                        </td>
                        <td className="px-3 py-2 text-slate-700 dark:text-slate-300">
                          {tok.explanation}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Analogy & Mistakes */}
          <div className="grid gap-3 pt-1 sm:grid-cols-2 text-xs">
            <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1 dark:border-slate-800 dark:bg-slate-950">
              <div className="font-semibold text-slate-800 dark:text-slate-100">Real-life analogy</div>
              <SafeRichText text={activeExp.analogy} className="leading-relaxed text-slate-600 dark:text-slate-300" />
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-1 dark:border-slate-800 dark:bg-slate-950">
              <div className="font-semibold text-slate-800 dark:text-slate-100">Common mistakes</div>
              <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                {activeExp.commonMistakes.map((m, i) => (
                  <li key={i}>
                    <SafeRichText text={m} />
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {activeExp.relatedConcepts.length > 0 && (
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Related: {activeExp.relatedConcepts.join(' · ')}
            </div>
          )}
        </article>

        {/* All Lines Quick Index */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              All Explained Lines
            </h3>
            <button
              type="button"
              onClick={onGoPractice}
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
            >
              Quiz me on this code →
            </button>
          </div>
          <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 overflow-hidden dark:divide-slate-800 dark:border-slate-800">
            {explanations.map((item, idx) => {
              const selected = idx === activeSegIdx;
              const isRowPlaying = selected && voiceState.isPlaying;
              return (
                <div
                  key={`${item.lineNumber}-${idx}`}
                  className={`flex items-center gap-2 pr-2.5 transition-colors ${
                    selected
                      ? 'bg-indigo-50 text-slate-900 dark:bg-indigo-500/15 dark:text-white'
                      : 'bg-white hover:bg-slate-50 text-slate-700 dark:bg-[#0F1524] dark:text-slate-300 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectLine(item.lineNumber)}
                    className="flex min-w-0 flex-1 items-center gap-3 px-3.5 py-2.5 text-left text-xs cursor-pointer"
                  >
                    <span className="w-6 text-right font-mono tabular-nums text-slate-400 shrink-0">
                      {item.lineNumber}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="font-medium truncate">{item.concept}</div>
                      <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {item.code.trim()}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerHear({
                        segmentIndex: idx,
                        autoAdvance: false,
                        toggleIfPlaying: true,
                      })
                    }
                    aria-label={isRowPlaying ? `Pause line ${item.lineNumber}` : `Hear line ${item.lineNumber}`}
                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border cursor-pointer transition-colors ${
                      isRowPlaying
                        ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-400 dark:bg-indigo-500 dark:text-slate-950'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {isRowPlaying ? <Pause className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-[calc(100vh-3.5rem)] pb-[56px]">
      {/* Subtle Workspace Sub-toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2 text-xs dark:border-slate-800 dark:bg-[#0B0F19]">
        <div className="flex items-center gap-2 min-w-0">
          <h1 className="font-display text-sm font-semibold text-slate-900 truncate dark:text-white">
            {lesson.title}
          </h1>
          <span className="hidden sm:inline text-slate-400">·</span>
          <span className="hidden sm:inline text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {langMeta.label} · {preferences.teachingLanguage === 'bn-en' ? 'Bangla-English' : preferences.teachingLanguage === 'bn' ? 'Bangla' : 'English'}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={explanations.length === 0 || voiceState.isLoading}
            onClick={() =>
              triggerHear({
                autoAdvance: true,
                toggleIfPlaying: true,
              })
            }
            className="inline-flex h-7 items-center gap-1.5 rounded-md bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-indigo-500 dark:text-slate-950 dark:hover:bg-indigo-400 cursor-pointer whitespace-nowrap"
          >
            {voiceState.isLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : voiceState.isPlaying ? (
              <Pause className="h-3.5 w-3.5" />
            ) : (
              <Headphones className="h-3.5 w-3.5" />
            )}
            <span>
              {voiceState.isLoading
                ? 'Loading audio...'
                : voiceState.isPlaying
                  ? 'Pause Voice'
                  : 'Hear Line-by-Line'}
            </span>
          </button>
          <button
            type="button"
            onClick={() =>
              onUpdatePreferences({
                theme: preferences.theme === 'dark' ? 'light' : 'dark',
              })
            }
            aria-label={preferences.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            {preferences.theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {analysisError && (
        <div className="border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          {analysisError}
        </div>
      )}

      {/* Mobile Tab Switcher (Code / Explanation / Trace / Tutor) */}
      <div
        role="tablist"
        aria-label="Mobile workspace panels"
        className="flex border-b border-slate-200 bg-slate-50 lg:hidden dark:border-slate-800 dark:bg-[#0F1524]"
      >
        {([
          ['code', 'Code'],
          ['explain', 'Explain'],
          ['trace', 'Trace'],
          ['tutor', 'Tutor'],
        ] as Array<[MobilePane, string]>).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={mobilePane === id}
            onClick={() => setMobilePane(id)}
            className={`flex-1 py-2.5 text-xs font-semibold border-b-2 cursor-pointer ${
              mobilePane === id
                ? 'border-indigo-600 text-indigo-700 bg-white dark:border-indigo-400 dark:text-indigo-300 dark:bg-[#0B0F19]'
                : 'border-transparent text-slate-600 dark:text-slate-400'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Desktop 3-Column Layout */}
      <div className="hidden lg:grid flex-1 min-h-0 lg:grid-cols-12 divide-x divide-slate-200 dark:divide-slate-800">
        {/* Left: Monaco Editor */}
        <div className="lg:col-span-4 min-h-0 overflow-hidden">
          <CodeEditorPanel
            code={lesson.sourceCode}
            language={lesson.language}
            activeLine={activeLine}
            bugLines={bugLines}
            bookmarkedLines={bookmarkedLines}
            theme={preferences.theme}
            isAnalyzing={isAnalyzing}
            onChangeCode={onUpdateCode}
            onChangeLanguage={onUpdateLanguage}
            onSelectLine={onSelectLine}
            onBookmarkLine={onToggleBookmark}
            onOpenOcr={onOpenOcr}
            onAnalyze={onAnalyze}
          />
        </div>

        {/* Center: Analysis Panels */}
        <main className="lg:col-span-5 flex flex-col min-h-0 bg-slate-50/50 dark:bg-[#0B0F19]">
          <div
            role="tablist"
            aria-label="Analysis views"
            className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 bg-white px-3 py-1.5 dark:border-slate-800 dark:bg-[#0F1524]"
          >
            {tabItems.map((tab) => (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={centerTab === tab.id}
                onClick={() => setCenterTab(tab.id)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  centerTab === tab.id
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto p-4 sm:p-5">
            {renderCenterContent()}
          </div>
        </main>

        {/* Right: AI Tutor Chat */}
        <div className="lg:col-span-3 min-h-0 overflow-hidden">
          <TutorChatPanel
            messages={lesson.chatMessages}
            suggestedQuestions={lesson.analysis.suggestedQuestions}
            selectedLine={activeLine}
            sending={chatSending}
            error={chatError}
            onSend={onSendChat}
            onStartLiveVoice={() => setOpenLiveSignal((n) => n + 1)}
            onClearError={onClearChatError}
          />
        </div>
      </div>

      {/* Mobile Single-Pane Layout */}
      <div className="flex-1 min-h-0 overflow-y-auto lg:hidden bg-slate-50 dark:bg-[#0B0F19]">
        {mobilePane === 'code' && (
          <div className="h-full min-h-[420px]">
            <CodeEditorPanel
              code={lesson.sourceCode}
              language={lesson.language}
              activeLine={activeLine}
              bugLines={bugLines}
              bookmarkedLines={bookmarkedLines}
              theme={preferences.theme}
              isAnalyzing={isAnalyzing}
              onChangeCode={onUpdateCode}
              onChangeLanguage={onUpdateLanguage}
              onSelectLine={onSelectLine}
              onBookmarkLine={onToggleBookmark}
              onOpenOcr={onOpenOcr}
              onAnalyze={() => {
                setMobilePane('explain');
                onAnalyze();
              }}
            />
          </div>
        )}
        {mobilePane === 'explain' && (
          <div className="p-4 space-y-4">
            <div className="flex gap-1 overflow-x-auto pb-1">
              {tabItems
                .filter((t) => t.id !== 'execution')
                .map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCenterTab(tab.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                      centerTab === tab.id
                        ? 'bg-indigo-600 text-white dark:bg-indigo-500 dark:text-slate-950'
                        : 'bg-white border border-slate-200 text-slate-700 dark:bg-slate-900 dark:border-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
            </div>
            {renderCenterContent(centerTab === 'execution' ? 'lines' : centerTab)}
          </div>
        )}
        {mobilePane === 'trace' && (
          <div className="p-4">{renderCenterContent('execution')}</div>
        )}
        {mobilePane === 'tutor' && (
          <div className="h-full min-h-[420px]">
            <TutorChatPanel
              messages={lesson.chatMessages}
              suggestedQuestions={lesson.analysis.suggestedQuestions}
              selectedLine={activeLine}
              sending={chatSending}
              error={chatError}
              onSend={onSendChat}
              onStartLiveVoice={() => setOpenLiveSignal((n) => n + 1)}
              onClearError={onClearChatError}
            />
          </div>
        )}
      </div>

      {/* Persistent Synchronized Voice Teaching Bar */}
      <VoiceTeachingBar
        explanations={explanations}
        activeSegmentIndex={activeSegIdx}
        sourceCode={lesson.sourceCode}
        languageLabel={langMeta.label}
        teachingLanguage={preferences.teachingLanguage}
        voiceMode={preferences.voiceMode}
        voicePreference={preferences.voicePreference}
        voiceSpeed={preferences.voiceSpeed}
        volume={preferences.volume}
        guidedPause={preferences.guidedPause}
        onChangeMode={(mode) => onUpdatePreferences({ voiceMode: mode })}
        onChangeSpeed={(speed) => onUpdatePreferences({ voiceSpeed: speed })}
        onChangeVoice={(voice) => onUpdatePreferences({ voicePreference: voice })}
        onChangeVolume={(volume) => onUpdatePreferences({ volume })}
        onSelectSegment={handleSelectSegment}
        onTtsGenerated={onTtsGenerated}
        onLiveStarted={onLiveStarted}
        onSaveTranscriptMessage={onSaveVoiceTranscript}
        openLiveSignal={openLiveSignal}
        hearRequest={hearRequest}
        onPlaybackStateChange={setVoiceState}
      />
    </div>
  );
}
