import { useEffect, useRef, useState } from 'react';
import { Info, Play, Square, Terminal } from 'lucide-react';
import type { SupportedLanguage } from '../types';
import { getLanguageMeta } from '../utils/languageDetect';

interface SandboxPlaygroundProps {
  code: string;
  language: SupportedLanguage;
  simulatedOutput?: string;
}

interface SandboxRunOutput {
  logs: string[];
  error: string | null;
  durationMs: number | null;
  status: 'idle' | 'running' | 'done' | 'timeout' | 'error';
}

export function SandboxPlayground({
  code,
  language,
  simulatedOutput,
}: SandboxPlaygroundProps) {
  const [editableCode, setEditableCode] = useState(code);
  const [result, setResult] = useState<SandboxRunOutput>({
    logs: [],
    error: null,
    durationMs: null,
    status: 'idle',
  });
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const timeoutRef = useRef<number | null>(null);
  const runTokenRef = useRef<string>('');
  const startedAtRef = useRef<number>(0);

  const meta = getLanguageMeta(language);

  useEffect(() => {
    setEditableCode(code);
  }, [code]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data as {
        source?: string;
        token?: string;
        type?: 'done' | 'error';
        logs?: string[];
        error?: string;
      };
      if (!data || data.source !== 'codetutor-sandbox' || data.token !== runTokenRef.current) {
        return;
      }
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      const durationMs = Math.max(1, Math.round(performance.now() - startedAtRef.current));
      setResult({
        logs: Array.isArray(data.logs) ? data.logs : [],
        error: data.type === 'error' ? data.error || 'Runtime error' : null,
        durationMs,
        status: data.type === 'error' ? 'error' : 'done',
      });
    };

    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  const stopExecution = () => {
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    runTokenRef.current = '';
    if (iframeRef.current) {
      iframeRef.current.srcdoc = '';
    }
    setResult((prev) => ({
      ...prev,
      status: prev.status === 'running' ? 'timeout' : prev.status,
      error: prev.status === 'running' ? 'Execution stopped by user or timeout (3s limit).' : prev.error,
    }));
  };

  const runSandbox = () => {
    if (!meta.supportsSandboxExecution) return;
    if (timeoutRef.current) window.clearTimeout(timeoutRef.current);

    const token = `run_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    runTokenRef.current = token;
    startedAtRef.current = performance.now();
    setResult({ logs: [], error: null, durationMs: null, status: 'running' });

    const safeEncodedCode = JSON.stringify(editableCode);
    const srcdoc = `<!doctype html><html><body><script>
      (function () {
        const logs = [];
        const fmt = (val) => {
          if (typeof val === 'string') return val;
          try { return JSON.stringify(val); } catch { return String(val); }
        };
        const fakeConsole = {
          log: (...args) => logs.push(args.map(fmt).join(' ')),
          warn: (...args) => logs.push('[warn] ' + args.map(fmt).join(' ')),
          error: (...args) => logs.push('[error] ' + args.map(fmt).join(' ')),
        };
        try {
          const fn = new Function('console', ${safeEncodedCode});
          fn(fakeConsole);
          parent.postMessage({ source: 'codetutor-sandbox', token: ${JSON.stringify(token)}, type: 'done', logs }, '*');
        } catch (err) {
          parent.postMessage({ source: 'codetutor-sandbox', token: ${JSON.stringify(token)}, type: 'error', logs, error: err && err.message ? err.message : String(err) }, '*');
        }
      })();
    </script></body></html>`;

    if (iframeRef.current) {
      iframeRef.current.srcdoc = srcdoc;
    }

    timeoutRef.current = window.setTimeout(() => {
      if (runTokenRef.current === token) {
        stopExecution();
      }
    }, 3000);
  };

  if (!meta.supportsSandboxExecution) {
    return (
      <div className="space-y-4">
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <div className="space-y-1 text-sm">
              <h3 className="font-display font-semibold text-slate-900 dark:text-white">
                {meta.label} — Explanation & AI trace mode
              </h3>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                To keep your workspace safe, student code is never executed on the main server. Live isolated sandbox execution currently supports <strong>JavaScript</strong> in your browser; for {meta.label}, use the <strong>Execution</strong> tab to inspect the step-by-step simulated trace.
              </p>
            </div>
          </div>
        </div>

        {simulatedOutput && (
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              AI-simulated expected output (not compiler-verified)
            </span>
            <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-950 p-4 font-mono text-xs text-slate-100 dark:border-slate-800">
              {simulatedOutput}
            </pre>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Isolated JavaScript Sandbox
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Runs strictly inside a sandboxed browser iframe (3s timeout, no server access).
          </p>
        </div>
        <div className="flex items-center gap-2">
          {result.status === 'running' && (
            <button
              type="button"
              onClick={stopExecution}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300 cursor-pointer"
            >
              <Square className="h-3 w-3 fill-current" />
              Stop
            </button>
          )}
          <button
            type="button"
            onClick={runSandbox}
            disabled={result.status === 'running'}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="h-3 w-3 fill-current" />
            Run JavaScript
          </button>
        </div>
      </div>

      <textarea
        aria-label="Sandbox JavaScript code"
        value={editableCode}
        onChange={(e) => setEditableCode(e.target.value)}
        rows={10}
        className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
      />

      <div className="rounded-lg border border-slate-200 bg-slate-950 p-4 text-xs font-mono text-slate-100 dark:border-slate-800">
        <div className="mb-2 flex items-center justify-between text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Terminal className="h-3.5 w-3.5" />
            Sandbox output
          </span>
          {result.durationMs !== null && (
            <span className="tabular-nums">
              {result.status === 'done' ? 'Completed' : 'Stopped'} · {result.durationMs}ms
            </span>
          )}
        </div>
        {result.status === 'idle' && (
          <p className="text-slate-500">Click Run JavaScript to execute in an isolated frame.</p>
        )}
        {result.logs.map((line, i) => (
          <div key={i} className="whitespace-pre-wrap text-emerald-300">
            {line}
          </div>
        ))}
        {result.error && (
          <div className="mt-1 whitespace-pre-wrap text-rose-400">
            Error: {result.error}
          </div>
        )}
        {result.status === 'done' && result.logs.length === 0 && !result.error && (
          <p className="text-slate-400">(Program finished with no console.log output.)</p>
        )}
      </div>

      {/* Sandboxed iframe without allow-same-origin so student code cannot access parent DOM/storage */}
      <iframe
        ref={iframeRef}
        title="CodeTutor isolated JavaScript runner"
        sandbox="allow-scripts"
        className="hidden"
      />
    </div>
  );
}
