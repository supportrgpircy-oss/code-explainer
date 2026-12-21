import { useEffect, useRef } from 'react';
import Editor, { type OnMount } from '@monaco-editor/react';
import {
  Bookmark,
  Copy,
  ImagePlus,
  Play,
  Trash2,
  Upload,
} from 'lucide-react';
import type { SupportedLanguage } from '../types';
import {
  ACCEPTED_UPLOAD_EXTENSIONS,
  SUPPORTED_LANGUAGES,
  detectLanguageFromFilename,
  getLanguageMeta,
} from '../utils/languageDetect';

interface CodeEditorPanelProps {
  code: string;
  language: SupportedLanguage;
  activeLine: number;
  bugLines: number[];
  bookmarkedLines: number[];
  theme: 'light' | 'dark';
  isAnalyzing: boolean;
  onChangeCode: (nextCode: string) => void;
  onChangeLanguage: (nextLang: SupportedLanguage) => void;
  onSelectLine: (lineNumber: number) => void;
  onBookmarkLine: (lineNumber: number) => void;
  onOpenOcr: () => void;
  onAnalyze: () => void;
}

export function CodeEditorPanel({
  code,
  language,
  activeLine,
  bugLines,
  bookmarkedLines,
  theme,
  isAnalyzing,
  onChangeCode,
  onChangeLanguage,
  onSelectLine,
  onBookmarkLine,
  onOpenOcr,
  onAnalyze,
}: CodeEditorPanelProps) {
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);
  const monacoRef = useRef<Parameters<OnMount>[1] | null>(null);
  const decorationsRef = useRef<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const lineCount = code ? code.split('\n').length : 0;
  const langMeta = getLanguageMeta(language);
  const isCurrentBookmarked = bookmarkedLines.includes(activeLine);

  const applyDecorations = (
    editor: Parameters<OnMount>[0],
    monaco: Parameters<OnMount>[1],
  ) => {
    const decorations: Array<{
      range: InstanceType<typeof monaco.Range>;
      options: Record<string, unknown>;
    }> = [];

    const total = Math.max(1, editor.getModel()?.getLineCount() ?? lineCount);

    if (activeLine >= 1 && activeLine <= total) {
      decorations.push({
        range: new monaco.Range(activeLine, 1, activeLine, 1),
        options: {
          isWholeLine: true,
          className: 'codetutor-active-line',
          glyphMarginClassName: 'codetutor-active-glyph',
        },
      });
    }

    for (const line of bugLines) {
      if (line >= 1 && line <= total && line !== activeLine) {
        decorations.push({
          range: new monaco.Range(line, 1, line, 1),
          options: {
            isWholeLine: true,
            className: 'codetutor-bug-line',
          },
        });
      }
    }

    for (const line of bookmarkedLines) {
      if (line >= 1 && line <= total) {
        decorations.push({
          range: new monaco.Range(line, 1, line, 1),
          options: {
            glyphMarginClassName: 'codetutor-bookmark-glyph',
          },
        });
      }
    }

    decorationsRef.current = editor.deltaDecorations(decorationsRef.current, decorations);
    if (activeLine >= 1 && activeLine <= total) {
      editor.revealLineInCenterIfOutsideViewport(activeLine);
    }
  };

  const handleMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    applyDecorations(editor, monaco);

    editor.onMouseDown((e) => {
      const lineNum = e.target.position?.lineNumber;
      if (typeof lineNum === 'number' && lineNum > 0) {
        onSelectLine(lineNum);
      }
    });

    editor.onDidChangeCursorPosition((e) => {
      if (e.reason === 3 /* Explicit */) {
        onSelectLine(e.position.lineNumber);
      }
    });
  };

  useEffect(() => {
    const editor = editorRef.current;
    const monaco = monacoRef.current;
    if (!editor || !monaco) return;
    applyDecorations(editor, monaco);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLine, bugLines, bookmarkedLines, lineCount, code]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 200_000) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      onChangeCode(content);
      const detected = detectLanguageFromFilename(file.name);
      if (detected) onChangeLanguage(detected);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCopy = () => {
    if (!code) return;
    navigator.clipboard?.writeText(code).catch(() => {});
  };

  return (
    <section
      aria-label="Source code editor"
      className="flex h-full min-h-[380px] flex-col bg-white dark:bg-[#0F1524]"
    >
      {/* Compact Editor Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-3 py-2 dark:border-slate-800">
        <div className="flex items-center gap-2 min-w-0">
          <label htmlFor="workspace-language" className="sr-only">
            Programming language
          </label>
          <select
            id="workspace-language"
            value={language}
            onChange={(e) => onChangeLanguage(e.target.value as SupportedLanguage)}
            className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.id} value={lang.id}>
                {lang.label}
              </option>
            ))}
          </select>
          <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums whitespace-nowrap">
            {lineCount} lines
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_UPLOAD_EXTENSIONS}
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Upload source file"
            aria-label="Upload source file"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenOcr}
            title="Extract code from screenshot"
            aria-label="Extract code from screenshot"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ImagePlus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onBookmarkLine(activeLine)}
            title={isCurrentBookmarked ? `Line ${activeLine} bookmarked` : `Bookmark line ${activeLine}`}
            aria-label={`Bookmark line ${activeLine}`}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-md cursor-pointer ${
              isCurrentBookmarked
                ? 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${isCurrentBookmarked ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleCopy}
            title="Copy code"
            aria-label="Copy source code"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChangeCode('')}
            title="Clear code"
            aria-label="Clear source code"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-300 dark:hover:bg-rose-500/15 dark:hover:text-rose-400 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Monaco Editor Surface */}
      <div className="relative flex-1 min-h-0">
        <Editor
          height="100%"
          language={langMeta.monacoId}
          value={code}
          theme={theme === 'dark' ? 'vs-dark' : 'vs'}
          onChange={(val) => onChangeCode(val ?? '')}
          onMount={handleMount}
          options={{
            fontSize: 13,
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
            lineNumbers: 'on',
            glyphMargin: true,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            wordWrap: 'on',
            padding: { top: 12, bottom: 12 },
            renderLineHighlight: 'none',
            automaticLayout: true,
            tabSize: 2,
          }}
          loading={
            <div className="flex h-full items-center justify-center text-sm text-slate-500 dark:text-slate-400">
              Loading code editor...
            </div>
          }
        />
      </div>

      {/* Footer Action Bar */}
      <div className="flex items-center justify-between gap-2 border-t border-slate-200 px-3 py-2 dark:border-slate-800">
        <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
          Line <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">{activeLine}</span>
          {' · '}
          {langMeta.supportsSandboxExecution ? 'JS runnable' : 'Explain & trace'}
        </span>
        <button
          type="button"
          onClick={onAnalyze}
          disabled={isAnalyzing || !code.trim()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-50 dark:bg-indigo-500 dark:text-slate-950 dark:hover:bg-indigo-400 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Play className="h-3 w-3 fill-current" />
          {isAnalyzing ? 'Analyzing...' : 'Analyze Code'}
        </button>
      </div>
    </section>
  );
}
