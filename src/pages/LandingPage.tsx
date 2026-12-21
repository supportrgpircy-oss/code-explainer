import { ArrowRight, BookOpen, GitBranch, Headphones, Mic, Play } from 'lucide-react';
import { motion } from 'framer-motion';
import type { RoutePath } from '../types';

interface LandingPageProps {
  onNavigate: (route: RoutePath) => void;
  onTrySample: (lessonId: string) => void;
}

const PREVIEW_LINES = [
  { num: 1, code: 'class Main {', role: 'Class wrapper required in Java.' },
  { num: 2, code: '  public static void main(String[] args) {', role: 'Program entry point invoked by the JVM.' },
  { num: 3, code: '    int sum = 0;', role: 'Creates an integer storage box initialized to 0.' },
  { num: 4, code: '    for (int i = 1; i <= 5; i++) {', role: 'Repeats the loop body five times (1 through 5).' },
  { num: 5, code: '      sum = sum + i;', role: 'Adds the current counter into the running total.' },
];

export function LandingPage({ onNavigate, onTrySample }: LandingPageProps) {
  return (
    <main className="bg-slate-50 text-slate-900 dark:bg-[#0B0F19] dark:text-slate-100">
      {/* Hero Section */}
      <section className="mx-auto max-w-[1280px] px-4 pt-12 pb-16 sm:px-6 lg:pt-16 lg:pb-24">
        <div className="grid items-stretch gap-10 lg:grid-cols-12">
          <div className="flex flex-col justify-center space-y-6 lg:col-span-6">
            <p className="text-xs font-medium tracking-wide text-indigo-700 dark:text-indigo-300">
              AI Programming Education · Bangla &amp; English
            </p>
            <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.08] tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
              Understand code line by line. Master logic.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Paste any source file or code screenshot to read structured explanations, hear natural Bangla-English voice narration, trace variables step by step, and ask your AI tutor live by typing or speaking.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('/dashboard')}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:text-slate-950 dark:hover:bg-indigo-400 cursor-pointer whitespace-nowrap"
              >
                Start Learning
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onTrySample('seed-java-for-loop')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-400 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-slate-500 cursor-pointer whitespace-nowrap"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Try Java Example
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 text-xs text-slate-500 dark:text-slate-400">
              <span>20 languages supported</span>
              <span aria-hidden="true">·</span>
              <span>Synchronized code &amp; voice</span>
              <span aria-hidden="true">·</span>
              <span>Safe JS sandbox</span>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
          >
            <img
              src="/src/assets/images/hero_codetutor_studio_1797773955254.jpg"
              alt="Clean developer study desk with structured code diagram on laptop screen"
              referrerPolicy="no-referrer"
              className="h-full min-h-[280px] w-full object-cover"
            />
          </motion.div>
        </div>
      </section>

      {/* Three Synchronized Experiences */}
      <section className="border-y border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-[#0F1524]">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="max-w-2xl space-y-2 mb-12">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              Three synchronized ways to learn
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Every line stays locked together across the code editor, written breakdown, and spoken audio narration.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            <article className="space-y-3 border-t border-slate-200 pt-6 dark:border-slate-800">
              <BookOpen className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                01. Read Every Line
              </h3>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Get what, why, how, syntax tokens, real-life analogies, and common beginner mistakes while preserving exact original line numbers.
              </p>
            </article>

            <article className="space-y-3 border-t border-slate-200 pt-6 dark:border-slate-800">
              <Headphones className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                02. Listen &amp; Converse
              </h3>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Switch between Listen &amp; Learn narration, step-by-step guided tutoring, and real-time two-way voice Q&amp;A where you can interrupt anytime.
              </p>
            </article>

            <article className="space-y-3 border-t border-slate-200 pt-6 dark:border-slate-800">
              <GitBranch className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                03. Visualize Execution
              </h3>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Walk through simulated variable memory tables, loop iteration tracking, control flowcharts, bug diagnostics, and three code improvements.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* Split Feature: Synchronized Line Inspector + Voice Studio */}
      <section className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 lg:py-24">
        <div className="grid items-stretch gap-10 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0F1524] lg:col-span-7">
            <div className="space-y-1 mb-5">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Interactive Code Highlighting
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Java · Sum accumulator loop · Synchronized editor preview
              </p>
            </div>
            <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 overflow-hidden dark:divide-slate-800/80 dark:border-slate-800">
              {PREVIEW_LINES.map((row) => (
                <div
                  key={row.num}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 text-xs ${
                    row.num === 3
                      ? 'bg-indigo-50/80 dark:bg-indigo-500/15'
                      : 'bg-white dark:bg-[#0F1524]'
                  }`}
                >
                  <div className="flex items-center gap-3 font-mono min-w-0">
                    <span className="w-5 text-right tabular-nums text-slate-400 shrink-0">
                      {row.num}
                    </span>
                    <code className="truncate text-slate-900 dark:text-slate-100">
                      {row.code}
                    </code>
                  </div>
                  <span className="text-slate-600 dark:text-slate-300 sm:text-right shrink-0 sm:max-w-[240px]">
                    {row.role}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-5 flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Includes syntax tokens, Bangla-English audio &amp; quiz practice
              </span>
              <button
                type="button"
                onClick={() => onTrySample('seed-java-for-loop')}
                className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer whitespace-nowrap"
              >
                Open in Workspace →
              </button>
            </div>
          </div>

          <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0F1524] lg:col-span-5">
            <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
              <img
                src="/src/assets/images/feature_voice_tutor_1797773979294.jpg"
                alt="Matte studio headphones beside aluminum microphone for voice-guided coding lessons"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-1 flex-col justify-between p-6 space-y-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                  <Mic className="h-3.5 w-3.5" />
                  Natural Bangla-English Tutoring
                </div>
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Talk directly with your code tutor
                </h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Ask why a keyword like <code className="font-mono text-xs">static</code> is needed, interrupt mid-sentence for clarification, and keep technical terms clearly pronounced.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onTrySample('seed-js-filter-sum')}
                className="self-start text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
              >
                Try Runnable JS Example →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 dark:border-slate-800 dark:bg-[#0B0F19]">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:px-6 dark:text-slate-400">
          <span className="font-display font-semibold text-slate-800 dark:text-slate-200">
            CodeTutor AI
          </span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => onNavigate('/dashboard')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/practice')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Practice
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/settings')}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              Settings
            </button>
          </div>
        </div>
      </footer>
    </main>
  );
}
