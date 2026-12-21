import { ShieldCheck, Trash2 } from 'lucide-react';
import type {
  SkillLevel,
  TeachingLanguage,
  UsageStats,
  UserPreferences,
  VoiceMode,
  VoiceName,
} from '../types';

interface SettingsPageProps {
  preferences: UserPreferences;
  usage: UsageStats;
  onUpdate: (patch: Partial<UserPreferences>) => void;
  onResetAllData: () => void;
}

export function SettingsPage({
  preferences,
  usage,
  onUpdate,
  onResetAllData,
}: SettingsPageProps) {
  return (
    <main className="mx-auto max-w-[820px] px-4 py-8 sm:px-6 space-y-8 pb-16">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Preferences &amp; Privacy
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Customize your teaching language, student level, theme, and voice narration defaults.
        </p>
      </div>

      {/* Appearance & Teaching */}
      <section className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-200 dark:border-slate-800 dark:bg-[#0F1524] dark:divide-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Theme</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Choose light neutral studio or deep charcoal dark mode.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {(['light', 'dark'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onUpdate({ theme: t })}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium capitalize cursor-pointer ${
                  preferences.theme === t
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <label htmlFor="pref-teach-lang" className="text-sm font-semibold text-slate-900 dark:text-white">
              Explanation &amp; Voice Language
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Technical terms remain clear in English for natural learning.
            </p>
          </div>
          <select
            id="pref-teach-lang"
            value={preferences.teachingLanguage}
            onChange={(e) => onUpdate({ teachingLanguage: e.target.value as TeachingLanguage })}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="bn-en">Bangla-English Mixed</option>
            <option value="bn">Bangla (বাংলা)</option>
            <option value="en">English</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <label htmlFor="pref-level" className="text-sm font-semibold text-slate-900 dark:text-white">
              Knowledge Level
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Adapts explanation depth, analogies, and quiz difficulty.
            </p>
          </div>
          <select
            id="pref-level"
            value={preferences.skillLevel}
            onChange={(e) => onUpdate({ skillLevel: e.target.value as SkillLevel })}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="beginner">Complete Beginner</option>
            <option value="polytechnic">Polytechnic / Diploma</option>
            <option value="university">University CS</option>
            <option value="developer">Developer</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <label htmlFor="pref-voice" className="text-sm font-semibold text-slate-900 dark:text-white">
              Default Voice Character
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Used for Gemini TTS narration and Live Voice tutoring.
            </p>
          </div>
          <select
            id="pref-voice"
            value={preferences.voicePreference}
            onChange={(e) => onUpdate({ voicePreference: e.target.value as VoiceName })}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'] as VoiceName[]).map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <label htmlFor="pref-mode" className="text-sm font-semibold text-slate-900 dark:text-white">
              Default Voice Teaching Mode
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Listen &amp; Learn auto-advances across lines; Step pauses after each line.
            </p>
          </div>
          <select
            id="pref-mode"
            value={preferences.voiceMode}
            onChange={(e) => onUpdate({ voiceMode: e.target.value as VoiceMode })}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="listen">Listen &amp; Learn (Continuous)</option>
            <option value="line-by-line">Line-by-Line Tutor (Paused)</option>
            <option value="live">Live Conversation</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <label htmlFor="pref-speed" className="text-sm font-semibold text-slate-900 dark:text-white">
              Narration Speed
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Current speed: <span className="font-mono tabular-nums">{preferences.voiceSpeed}x</span>
            </p>
          </div>
          <input
            id="pref-speed"
            type="range"
            min={0.75}
            max={1.5}
            step={0.25}
            value={preferences.voiceSpeed}
            onChange={(e) => onUpdate({ voiceSpeed: Number(e.target.value) })}
            className="w-40 accent-indigo-600"
          />
        </div>
      </section>

      {/* Usage Overview */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-[#0F1524]">
        <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
          Local Usage Summary
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 text-xs">
          <div>
            <div className="text-slate-500 dark:text-slate-400">Analyses</div>
            <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
              {usage.analysesRun}
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">Tutor Messages</div>
            <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
              {usage.chatMessages}
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">Audio Clips</div>
            <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
              {usage.ttsSegmentsGenerated}
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">Live Sessions</div>
            <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
              {usage.liveSessionsStarted}
            </div>
          </div>
        </div>
      </section>

      {/* Privacy & Data */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-[#0F1524]">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <h2 className="font-semibold text-sm text-slate-900 dark:text-white">
              Audio Privacy &amp; Storage
            </h2>
            <p>
              Microphone audio is never recorded continuously. Audio streams only when you explicitly start a Live Voice session, and closes immediately when you press End. Your lessons, bookmarks, and preferences are stored locally in your browser.
            </p>
          </div>
        </div>
        <div className="pt-2">
          <button
            type="button"
            onClick={onResetAllData}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-300 dark:hover:bg-rose-950/30 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Reset Local Lessons &amp; Preferences
          </button>
        </div>
      </section>
    </main>
  );
}
