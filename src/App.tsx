import { useCallback, useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { OcrModal } from './components/OcrModal';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { WorkspacePage } from './pages/WorkspacePage';
import { HistoryPage } from './pages/HistoryPage';
import { PracticePage } from './pages/PracticePage';
import { BookmarksPage } from './pages/BookmarksPage';
import { SettingsPage } from './pages/SettingsPage';
import { analyzeCode, askTutorChat } from './services/api';
import {
  DEFAULT_PREFERENCES,
  DEFAULT_USAGE,
  clearAllLocalData,
  loadActiveLessonId,
  loadBookmarks,
  loadLessons,
  loadPreferences,
  loadQuizAttempts,
  loadUsage,
  saveActiveLessonId,
  saveBookmarks,
  saveLessons,
  savePreferences,
  saveQuizAttempts,
  saveUsage,
} from './services/storage';
import type {
  BookmarkItem,
  ChatMessage,
  LessonRecord,
  QuizAttempt,
  RoutePath,
  SupportedLanguage,
  UsageStats,
  UserPreferences,
} from './types';
import { estimateTokenCount } from './utils/codeLineHelpers';

const VALID_ROUTES: RoutePath[] = [
  '/',
  '/dashboard',
  '/learn',
  '/history',
  '/practice',
  '/bookmarks',
  '/settings',
];

function parseRoute(pathname: string): RoutePath {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return VALID_ROUTES.includes(clean as RoutePath) ? (clean as RoutePath) : '/';
}

export default function App() {
  const [route, setRoute] = useState<RoutePath>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return '/learn';
    return parseRoute(window.location.pathname);
  });

  const [lessons, setLessons] = useState<LessonRecord[]>(() => loadLessons());
  const [activeLessonId, setActiveLessonId] = useState<string>(() => {
    const initial = loadLessons();
    return loadActiveLessonId(initial[0]?.id ?? 'seed-java-for-loop');
  });
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() => loadBookmarks());
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>(() => loadQuizAttempts());
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadPreferences());
  const [usage, setUsage] = useState<UsageStats>(() => loadUsage());

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [chatSending, setChatSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [ocrOpen, setOcrOpen] = useState(false);

  // Sync Tailwind .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    savePreferences(preferences);
  }, [preferences]);

  useEffect(() => { saveLessons(lessons); }, [lessons]);
  useEffect(() => { saveActiveLessonId(activeLessonId); }, [activeLessonId]);
  useEffect(() => { saveBookmarks(bookmarks); }, [bookmarks]);
  useEffect(() => { saveQuizAttempts(quizAttempts); }, [quizAttempts]);
  useEffect(() => { saveUsage(usage); }, [usage]);

  useEffect(() => {
    const onPopState = () => setRoute(parseRoute(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((next: RoutePath) => {
    setRoute(next);
    if (window.location.pathname !== next) {
      window.history.pushState({}, '', next);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const activeLesson = lessons.find((l) => l.id === activeLessonId) ?? lessons[0];

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setPreferences((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateActiveLesson = useCallback(
    (updater: (lesson: LessonRecord) => LessonRecord) => {
      setLessons((prev) =>
        prev.map((l) => (l.id === activeLessonId ? updater(l) : l)),
      );
    },
    [activeLessonId],
  );

  const handleAnalyzeNewCode = useCallback(
    async (code: string, language: SupportedLanguage, createNewLesson = true) => {
      if (!code.trim()) return;
      setAnalysisError(null);
      setIsAnalyzing(true);
      try {
        const result = await analyzeCode({
          code,
          language,
          teachingLanguage: preferences.teachingLanguage,
          skillLevel: preferences.skillLevel,
        });
        const now = new Date().toISOString();
        const resolvedLang = (result.detectedLanguage || language) as SupportedLanguage;

        if (createNewLesson) {
          const newLesson: LessonRecord = {
            id: `lesson_${Date.now()}`,
            title: result.title || `${resolvedLang.toUpperCase()} Lesson`,
            language: resolvedLang,
            sourceCode: code,
            teachingLanguage: preferences.teachingLanguage,
            skillLevel: preferences.skillLevel,
            analysis: result,
            chatMessages: [
              {
                id: `msg_init_${Date.now()}`,
                role: 'assistant',
                content: result.summary,
                interactionType: 'text',
                followUpSuggestions: result.suggestedQuestions.slice(0, 2),
                createdAt: now,
              },
            ],
            lastActiveLine: result.lineExplanations[0]?.lineNumber || 1,
            narrationSegmentIndex: 0,
            createdAt: now,
            updatedAt: now,
          };
          setLessons((prev) => [newLesson, ...prev]);
          setActiveLessonId(newLesson.id);
          navigate('/learn');
        } else {
          updateActiveLesson((l) => ({
            ...l,
            title: result.title || l.title,
            language: resolvedLang,
            sourceCode: code,
            analysis: result,
            lastActiveLine: result.lineExplanations[0]?.lineNumber || 1,
            updatedAt: now,
          }));
        }

        setUsage((prev) => ({
          ...prev,
          analysesRun: prev.analysesRun + 1,
          estimatedTokens: prev.estimatedTokens + estimateTokenCount(code) * 4,
        }));
      } catch (err) {
        setAnalysisError(err instanceof Error ? err.message : 'Analysis failed. Please retry.');
      } finally {
        setIsAnalyzing(false);
      }
    },
    [navigate, preferences.skillLevel, preferences.teachingLanguage, updateActiveLesson],
  );

  const handleToggleBookmark = useCallback(
    (lineNumber: number) => {
      if (!activeLesson) return;
      setBookmarks((prev) => {
        const existing = prev.find(
          (b) => b.lessonId === activeLesson.id && b.lineNumber === lineNumber,
        );
        if (existing) {
          return prev.filter((b) => b.id !== existing.id);
        }
        const rawLines = activeLesson.sourceCode.split('\n');
        const exp = activeLesson.analysis.lineExplanations.find(
          (e) => e.lineNumber === lineNumber,
        );
        const item: BookmarkItem = {
          id: `bm_${Date.now()}`,
          lessonId: activeLesson.id,
          lessonTitle: activeLesson.title,
          language: activeLesson.language,
          lineNumber,
          codeLine: rawLines[lineNumber - 1] ?? exp?.code ?? '',
          concept: exp?.concept ?? `Line ${lineNumber}`,
          note: exp?.what ?? '',
          createdAt: new Date().toISOString(),
        };
        return [item, ...prev];
      });
    },
    [activeLesson],
  );

  const handleSendChat = useCallback(
    async (text: string) => {
      if (!activeLesson) return;
      const userMsg: ChatMessage = {
        id: `u_${Date.now()}`,
        role: 'user',
        content: text,
        selectedLine: activeLesson.lastActiveLine,
        interactionType: 'text',
        createdAt: new Date().toISOString(),
      };
      updateActiveLesson((l) => ({
        ...l,
        chatMessages: [...l.chatMessages, userMsg],
        updatedAt: new Date().toISOString(),
      }));
      setChatSending(true);
      setChatError(null);
      try {
        const resp = await askTutorChat({
          code: activeLesson.sourceCode,
          language: activeLesson.language,
          selectedLine: activeLesson.lastActiveLine,
          teachingLanguage: preferences.teachingLanguage,
          skillLevel: preferences.skillLevel,
          history: activeLesson.chatMessages.slice(-8).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          message: text,
        });
        const aiMsg: ChatMessage = {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: resp.reply,
          selectedLine: activeLesson.lastActiveLine,
          interactionType: 'text',
          followUpSuggestions: resp.followUpSuggestions,
          createdAt: new Date().toISOString(),
        };
        updateActiveLesson((l) => ({
          ...l,
          chatMessages: [...l.chatMessages, aiMsg],
          updatedAt: new Date().toISOString(),
        }));
        setUsage((prev) => ({
          ...prev,
          chatMessages: prev.chatMessages + 1,
          estimatedTokens: prev.estimatedTokens + estimateTokenCount(text + resp.reply),
        }));
      } catch (err) {
        setChatError(err instanceof Error ? err.message : 'Unable to get tutor reply.');
      } finally {
        setChatSending(false);
      }
    },
    [activeLesson, preferences.skillLevel, preferences.teachingLanguage, updateActiveLesson],
  );

  const handleSaveVoiceTranscript = useCallback(
    (role: 'user' | 'assistant', text: string) => {
      updateActiveLesson((l) => ({
        ...l,
        chatMessages: [
          ...l.chatMessages,
          {
            id: `vt_${Date.now()}_${Math.random()}`,
            role,
            content: text,
            selectedLine: l.lastActiveLine,
            interactionType: 'voice',
            createdAt: new Date().toISOString(),
          },
        ],
      }));
    },
    [updateActiveLesson],
  );

  const handleDeleteLesson = useCallback(
    (id: string) => {
      setLessons((prev) => {
        const next = prev.filter((l) => l.id !== id);
        if (id === activeLessonId && next[0]) {
          setActiveLessonId(next[0].id);
        }
        return next;
      });
    },
    [activeLessonId],
  );

  const handleResetAll = () => {
    clearAllLocalData();
    const fresh = loadLessons();
    setLessons(fresh);
    setActiveLessonId(fresh[0].id);
    setBookmarks([]);
    setQuizAttempts([]);
    setPreferences(DEFAULT_PREFERENCES);
    setUsage(DEFAULT_USAGE);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0B0F19] dark:text-slate-100">
      <Navbar
        currentRoute={route}
        onNavigate={navigate}
        onPrimaryAction={() =>
          navigate(route === '/learn' ? '/settings' : route === '/dashboard' ? '/learn' : '/dashboard')
        }
        primaryLabel={
          route === '/learn' ? 'Settings' : route === '/dashboard' ? 'Open Workspace' : 'Start Learning'
        }
      />

      {route === '/' && (
        <LandingPage
          onNavigate={navigate}
          onTrySample={(id) => {
            setActiveLessonId(id);
            navigate('/learn');
          }}
        />
      )}

      {route === '/dashboard' && (
        <DashboardPage
          lessons={lessons}
          usage={usage}
          teachingLanguage={preferences.teachingLanguage}
          skillLevel={preferences.skillLevel}
          isAnalyzing={isAnalyzing}
          analysisError={analysisError}
          onChangeTeachingLanguage={(teachingLanguage) => updatePreferences({ teachingLanguage })}
          onChangeSkillLevel={(skillLevel) => updatePreferences({ skillLevel })}
          onExplainCode={(code, lang) => void handleAnalyzeNewCode(code, lang, true)}
          onOpenLesson={(id) => {
            setActiveLessonId(id);
            navigate('/learn');
          }}
          onOpenOcr={() => setOcrOpen(true)}
          onNavigate={navigate}
        />
      )}

      {route === '/learn' && activeLesson && (
        <WorkspacePage
          lesson={activeLesson}
          bookmarks={bookmarks}
          preferences={preferences}
          isAnalyzing={isAnalyzing}
          analysisError={analysisError}
          chatSending={chatSending}
          chatError={chatError}
          onUpdateCode={(sourceCode) =>
            updateActiveLesson((l) => ({ ...l, sourceCode, updatedAt: new Date().toISOString() }))
          }
          onUpdateLanguage={(language) =>
            updateActiveLesson((l) => ({ ...l, language, updatedAt: new Date().toISOString() }))
          }
          onAnalyze={() =>
            void handleAnalyzeNewCode(activeLesson.sourceCode, activeLesson.language, false)
          }
          onSelectLine={(lineNumber) =>
            updateActiveLesson((l) => ({ ...l, lastActiveLine: lineNumber }))
          }
          onToggleBookmark={handleToggleBookmark}
          onSendChat={(text) => void handleSendChat(text)}
          onClearChatError={() => setChatError(null)}
          onSaveVoiceTranscript={handleSaveVoiceTranscript}
          onOpenOcr={() => setOcrOpen(true)}
          onUpdatePreferences={updatePreferences}
          onTtsGenerated={() =>
            setUsage((prev) => ({ ...prev, ttsSegmentsGenerated: prev.ttsSegmentsGenerated + 1 }))
          }
          onLiveStarted={() =>
            setUsage((prev) => ({ ...prev, liveSessionsStarted: prev.liveSessionsStarted + 1 }))
          }
          onGoPractice={() => navigate('/practice')}
        />
      )}

      {route === '/history' && (
        <HistoryPage
          lessons={lessons}
          activeLessonId={activeLessonId}
          onOpenLesson={(id) => {
            setActiveLessonId(id);
            navigate('/learn');
          }}
          onDeleteLesson={handleDeleteLesson}
          onGoDashboard={() => navigate('/dashboard')}
        />
      )}

      {route === '/practice' && activeLesson && (
        <PracticePage
          lessons={lessons}
          activeLesson={activeLesson}
          attempts={quizAttempts}
          teachingLanguage={preferences.teachingLanguage}
          skillLevel={preferences.skillLevel}
          onSelectLesson={(id) => setActiveLessonId(id)}
          onRecordAttempt={(attempt) => setQuizAttempts((prev) => [attempt, ...prev])}
        />
      )}

      {route === '/bookmarks' && (
        <BookmarksPage
          bookmarks={bookmarks}
          onJumpToBookmark={(lessonId, lineNumber) => {
            setActiveLessonId(lessonId);
            setLessons((prev) =>
              prev.map((l) => (l.id === lessonId ? { ...l, lastActiveLine: lineNumber } : l)),
            );
            navigate('/learn');
          }}
          onRemoveBookmark={(id) =>
            setBookmarks((prev) => prev.filter((b) => b.id !== id))
          }
        />
      )}

      {route === '/settings' && (
        <SettingsPage
          preferences={preferences}
          usage={usage}
          onUpdate={updatePreferences}
          onResetAllData={handleResetAll}
        />
      )}

      <OcrModal
        open={ocrOpen}
        onClose={() => setOcrOpen(false)}
        onApplyCode={(code, language) => {
          void handleAnalyzeNewCode(code, language, true);
        }}
        onOcrUsed={() =>
          setUsage((prev) => ({ ...prev, ocrExtractions: prev.ocrExtractions + 1 }))
        }
      />
    </div>
  );
}
