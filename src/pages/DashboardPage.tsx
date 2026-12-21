import { useRef, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  Clock,
  ImagePlus,
  Loader2,
  Play,
  Sparkles,
  Upload,
} from 'lucide-react';
import { CODE_TEMPLATES } from '../data/seedLessons';
import type {
  LessonRecord,
  RoutePath,
  SkillLevel,
  SupportedLanguage,
  TeachingLanguage,
  UsageStats,
} from '../types';
import {
  ACCEPTED_UPLOAD_EXTENSIONS,
  SUPPORTED_LANGUAGES,
  detectLanguageFromFilename,
  detectProgrammingLanguage,
  getLanguageMeta,
} from '../utils/languageDetect';
import { formatRelativeDate } from '../utils/codeLineHelpers';

interface DashboardPageProps {
  lessons: LessonRecord[];
  usage: UsageStats;
  teachingLanguage: TeachingLanguage;
  skillLevel: SkillLevel;
  isAnalyzing: boolean;
  analysisError: string | null;
  onChangeTeachingLanguage: (lang: TeachingLanguage) => void;
  onChangeSkillLevel: (level: SkillLevel) => void;
  onExplainCode: (code: string, language: SupportedLanguage) => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenOcr: () => void;
  onNavigate: (route: RoutePath) => void;
}

export function DashboardPage({
  lessons,
  usage,
  teachingLanguage,
  skillLevel,
  isAnalyzing,
  analysisError,
  onChangeTeachingLanguage,
  onChangeSkillLevel,
  onExplainCode,
  onOpenLesson,
  onOpenOcr,
  onNavigate,
}: DashboardPageProps) {
  const [code, setCode] = useState(CODE_TEMPLATES[0].code);
  const [language, setLanguage] = useState<SupportedLanguage>('java');
  const [manualLang, setManualLang] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleCodeChange = (next: string) => {
    setCode(next);
    if (!manualLang && next.trim().length > 12) {
      setLanguage(detectProgrammingLanguage(next));
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 200_000) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setCode(content);
      const detected = detectLanguageFromFilename(file.name) ?? detectProgrammingLanguage(content);
      setLanguage(detected);
      setManualLang(true);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const langMeta = getLanguageMeta(language);

  return (
    <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 space-y-10 pb-16">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Student Dashboard
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Paste code, upload a source file, or scan a screenshot to start an interactive lesson.
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
          <span>{lessons.length} lessons</span>
          <span aria-hidden="true">·</span>
          <span>{usage.analysesRun} analyses</span>
          <span aria-hidden="true">·</span>
          <span>{usage.ttsSegmentsGenerated} audio clips</span>
        </div>
      </div>

      {/* Main Smart Code Input Card */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-[#0F1524]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="dash-lang" className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Language
              </label>
              <select
                id="dash-lang"
                value={language}
                onChange={(e) => {
                  setLanguage(e.target.value as SupportedLanguage);
                  setManualLang(true);
                }}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="dash-teach-lang" className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Teach in
              </label>
              <select
                id="dash-teach-lang"
                value={teachingLanguage}
                onChange={(e) => onChangeTeachingLanguage(e.target.value as TeachingLanguage)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="bn-en">Bangla-English</option>
                <option value="bn">Bangla</option>
                <option value="en">English</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="dash-level" className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Level
              </label>
              <select
                id="dash-level"
                value={skillLevel}
                onChange={(e) => onChangeSkillLevel(e.target.value as SkillLevel)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="beginner">Beginner</option>
                <option value="polytechnic">Polytechnic / Diploma</option>
                <option value="university">University CS</option>
                <option value="developer">Developer</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept={ACCEPTED_UPLOAD_EXTENSIONS}
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload File
            </button>
            <button
              type="button"
              onClick={onOpenOcr}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              Screenshot OCR
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {manualLang ? 'Manual language selected' : `Auto-detected: ${langMeta.label}`}
              {' · '}
              {langMeta.supportsSandboxExecution ? 'Supports live JS sandbox' : 'Explanation & simulated trace'}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {CODE_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => {
                    setCode(tpl.code);
                    setLanguage(tpl.language);
                    setManualLang(true);
                  }}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer whitespace-nowrap"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          <label htmlFor="dashboard-code-input" className="sr-only">
            Paste your source code
          </label>
          <textarea
            id="dashboard-code-input"
            value={code}
            onChange={(e) => handleCodeChange(e.target.value)}
            rows={11}
            placeholder="Paste your Java, Python, C, C++, JavaScript, or any supported code here..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
          />

          {analysisError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {analysisError}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setCode('');
                setManualLang(false);
              }}
              className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
            >
              Clear code
            </button>
            <button
              type="button"
              disabled={!code.trim() || isAnalyzing}
              onClick={() => onExplainCode(code, language)}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-50 dark:bg-indigo-500 dark:text-slate-950 dark:hover:bg-indigo-400 cursor-pointer whitespace-nowrap"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing code...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Explain My Code
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Recent Lessons & Learning Tools */}
      <div className="grid gap-8 lg:grid-cols-12">
        <section className="space-y-4 lg:col-span-8">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Recent Lessons
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('/history')}
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
            >
              View all →
            </button>
          </div>

          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white overflow-hidden dark:divide-slate-800 dark:border-slate-800 dark:bg-[#0F1524]">
            {lessons.slice(0, 4).map((lesson) => (
              <button
                key={lesson.id}
                type="button"
                onClick={() => onOpenLesson(lesson.id)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
              >
                <div className="min-w-0 space-y-1">
                  <div className="font-medium text-sm text-slate-900 truncate dark:text-white">
                    {lesson.title}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{getLanguageMeta(lesson.language).label}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {lesson.analysis.lineExplanations.length} explained lines
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatRelativeDate(lesson.updatedAt)}</span>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-4 lg:col-span-4">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Learning Tools
          </h2>
          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white overflow-hidden dark:divide-slate-800 dark:border-slate-800 dark:bg-[#0F1524]">
            <button
              type="button"
              onClick={() => onNavigate('/practice')}
              className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
            >
              <Play className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <div>
                <div className="text-sm font-medium text-slate-900 dark:text-white">Practice Quiz</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Adaptive output &amp; logic questions</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/bookmarks')}
              className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
            >
              <BookMarked className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <div>
                <div className="text-sm font-medium text-slate-900 dark:text-white">Saved Bookmarks</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Review starred code lines</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/settings')}
              className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer"
            >
              <Clock className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <div>
                <div className="text-sm font-medium text-slate-900 dark:text-white">Preferences &amp; Voice</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Theme, Bangla/English, voice speed</div>
              </div>
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
