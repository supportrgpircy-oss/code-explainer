export type SupportedLanguage =
  | 'c'
  | 'cpp'
  | 'java'
  | 'python'
  | 'javascript'
  | 'typescript'
  | 'csharp'
  | 'php'
  | 'dart'
  | 'go'
  | 'rust'
  | 'kotlin'
  | 'swift'
  | 'ruby'
  | 'html'
  | 'css'
  | 'sql'
  | 'bash'
  | 'r'
  | 'matlab';

export type TeachingLanguage = 'bn-en' | 'bn' | 'en';
export type SkillLevel = 'beginner' | 'polytechnic' | 'university' | 'developer';
export type VoiceMode = 'listen' | 'line-by-line' | 'live';
export type VoiceName = 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';
export type RoutePath =
  | '/'
  | '/dashboard'
  | '/learn'
  | '/history'
  | '/practice'
  | '/bookmarks'
  | '/settings';

export interface SyntaxTokenBreakdown {
  token: string;
  role: string;
  explanation: string;
}

export interface LineExplanation {
  lineNumber: number;
  code: string;
  concept: string;
  what: string;
  why: string;
  how: string;
  syntaxBreakdown: SyntaxTokenBreakdown[];
  analogy: string;
  commonMistakes: string[];
  relatedConcepts: string[];
  narrationScript: string;
  isStructural?: boolean;
}

export interface LogicComponent {
  category: string;
  name: string;
  lines: number[];
  summary: string;
}

export interface ExecutionVariable {
  name: string;
  type: string;
  value: string;
  changed: boolean;
}

export interface ExecutionStep {
  step: number;
  lineNumber: number;
  action: string;
  conditionLabel?: string;
  conditionResult?: 'True' | 'False' | 'N/A';
  iteration?: number;
  callStack: string[];
  variables: ExecutionVariable[];
  output: string;
}

export interface BugReport {
  lineNumber: number;
  severity: 'error' | 'warning' | 'edge-case';
  category: 'syntax' | 'runtime' | 'logical' | 'type' | 'edge-case' | 'beginner-mistake';
  title: string;
  rootCause: string;
  whyItHappens: string;
  correctedLine: string;
  whyCorrectionWorks: string;
}

export interface CodeImprovement {
  title: string;
  code: string;
  readabilityNote: string;
  performanceNote: string;
  complexity: string;
}

export interface CodeAnalysisResult {
  title: string;
  detectedLanguage: SupportedLanguage;
  summary: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  keyTakeaways: string[];
  logicBreakdown: {
    overview: string;
    interactions: string;
    components: LogicComponent[];
    pseudocode: string;
  };
  lineExplanations: LineExplanation[];
  executionTrace: {
    traceType: 'simulated';
    disclaimer: string;
    expectedOutput: string;
    steps: ExecutionStep[];
    loopTable?: Array<{
      iteration: number;
      variableSummary: string;
      condition: string;
      output: string;
    }>;
  };
  bugs: BugReport[];
  improvements: {
    beginner: CodeImprovement;
    clean: CodeImprovement;
    optimized: CodeImprovement;
  };
  mermaidFlowchart: string;
  suggestedQuestions: string[];
  modelUsed: string;
  usage?: {
    promptTokens?: number;
    outputTokens?: number;
  };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  selectedLine?: number | null;
  interactionType: 'text' | 'voice';
  followUpSuggestions?: string[];
  createdAt: string;
}

export interface BookmarkItem {
  id: string;
  lessonId: string;
  lessonTitle: string;
  language: SupportedLanguage;
  lineNumber: number;
  codeLine: string;
  concept: string;
  note: string;
  createdAt: string;
}

export interface QuizQuestion {
  id: string;
  type: 'conceptual' | 'syntax' | 'logic' | 'output' | 'coding';
  difficulty: 'easy' | 'medium' | 'hard';
  question: string;
  options?: string[];
  hint: string;
  expectedConcept: string;
  lineReference?: number | null;
}

export interface QuizAttempt {
  id: string;
  lessonId: string;
  lessonTitle: string;
  question: string;
  type: QuizQuestion['type'];
  submittedAnswer: string;
  isCorrect: boolean;
  score: number;
  feedback: string;
  createdAt: string;
}

export interface LessonRecord {
  id: string;
  title: string;
  language: SupportedLanguage;
  sourceCode: string;
  teachingLanguage: TeachingLanguage;
  skillLevel: SkillLevel;
  analysis: CodeAnalysisResult;
  chatMessages: ChatMessage[];
  lastActiveLine: number;
  narrationSegmentIndex: number;
  createdAt: string;
  updatedAt: string;
}

export interface UserPreferences {
  theme: 'light' | 'dark';
  teachingLanguage: TeachingLanguage;
  skillLevel: SkillLevel;
  voiceEnabled: boolean;
  voiceSpeed: number;
  voicePreference: VoiceName;
  voiceMode: VoiceMode;
  guidedPause: boolean;
  volume: number;
}

export interface UsageStats {
  analysesRun: number;
  chatMessages: number;
  ttsSegmentsGenerated: number;
  liveSessionsStarted: number;
  ocrExtractions: number;
  estimatedTokens: number;
}
