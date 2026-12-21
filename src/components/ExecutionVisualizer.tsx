import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import type { CodeAnalysisResult } from '../types';

interface ExecutionVisualizerProps {
  trace: CodeAnalysisResult['executionTrace'];
  onHighlightLine: (lineNumber: number) => void;
}

export function ExecutionVisualizer({
  trace,
  onHighlightLine,
}: ExecutionVisualizerProps) {
  const steps = trace.steps || [];
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  const safeIdx = Math.min(stepIdx, Math.max(0, steps.length - 1));
  const current = steps[safeIdx];

  useEffect(() => {
    setStepIdx(0);
    setPlaying(false);
  }, [trace]);

  useEffect(() => {
    if (!playing || steps.length === 0) return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= steps.length - 1) {
          setPlaying(false);
          return prev;
        }
        const next = prev + 1;
        if (steps[next]?.lineNumber) {
          onHighlightLine(steps[next].lineNumber);
        }
        return next;
      });
    }, 1100);
    return () => window.clearInterval(timer);
  }, [playing, steps, onHighlightLine]);

  const goToStep = (next: number) => {
    const clamped = Math.max(0, Math.min(steps.length - 1, next));
    setStepIdx(clamped);
    if (steps[clamped]?.lineNumber) {
      onHighlightLine(steps[clamped].lineNumber);
    }
  };

  if (steps.length === 0) {
    return (
      <div className="rounded-lg border border-slate-200 p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
        No execution trace steps available for this snippet yet.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Explicit Simulated Trace Disclosure */}
      <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <span className="font-semibold">Simulated Execution Trace: </span>
          {trace.disclaimer}
        </div>
      </div>

      {/* Step Player Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/50">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              goToStep(0);
            }}
            aria-label="Reset execution trace"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => goToStep(safeIdx - 1)}
            disabled={safeIdx === 0}
            aria-label="Previous execution step"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (safeIdx >= steps.length - 1) {
                goToStep(0);
                setPlaying(true);
              } else {
                setPlaying((prev) => !prev);
              }
            }}
            aria-label={playing ? 'Pause execution trace' : 'Play execution trace'}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:text-slate-950 cursor-pointer whitespace-nowrap"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            {playing ? 'Pause' : 'Play Trace'}
          </button>
          <button
            type="button"
            onClick={() => goToStep(safeIdx + 1)}
            disabled={safeIdx >= steps.length - 1}
            aria-label="Next execution step"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums">
          Step {safeIdx + 1} / {steps.length} · Line {current.lineNumber}
          {typeof current.iteration === 'number' ? ` · Iter ${current.iteration}` : ''}
        </div>
      </div>

      {/* Progress Scrubber */}
      <input
        type="range"
        min={0}
        max={Math.max(0, steps.length - 1)}
        value={safeIdx}
        onChange={(e) => {
          setPlaying(false);
          goToStep(Number(e.target.value));
        }}
        aria-label="Execution step scrubber"
        className="w-full accent-indigo-600 dark:accent-indigo-400"
      />

      {/* Current Step Description */}
      <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-2 dark:border-slate-800 dark:bg-[#0F1524]">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Active Line <strong className="font-mono text-slate-900 dark:text-white">{current.lineNumber}</strong>
            {' · '}
            Call Stack: <span className="font-mono">{current.callStack.join(' → ')}</span>
          </span>
          {current.conditionResult && current.conditionResult !== 'N/A' && (
            <span
              className={`font-semibold ${
                current.conditionResult === 'True'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {current.conditionLabel ? `${current.conditionLabel} → ` : ''}
              {current.conditionResult}
            </span>
          )}
        </div>
        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
          {current.action}
        </p>
      </div>

      {/* Variable Memory Table & Console Output */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 overflow-hidden dark:border-slate-800">
          <div className="border-b border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200">
            Variable Memory Table
          </div>
          {current.variables.length === 0 ? (
            <div className="p-3.5 text-xs text-slate-500 dark:text-slate-400">
              No active variables at this step.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="px-3.5 py-2 font-medium">Variable</th>
                  <th className="px-3.5 py-2 font-medium">Type</th>
                  <th className="px-3.5 py-2 font-medium text-right">Value</th>
                  <th className="px-3.5 py-2 font-medium text-right">State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {current.variables.map((v) => (
                  <tr
                    key={v.name}
                    className={
                      v.changed ? 'bg-indigo-50/70 dark:bg-indigo-500/10' : 'bg-white dark:bg-[#0F1524]'
                    }
                  >
                    <td className="px-3.5 py-2 font-mono font-medium text-slate-900 dark:text-white">
                      {v.name}
                    </td>
                    <td className="px-3.5 py-2 font-mono text-slate-500 dark:text-slate-400">
                      {v.type}
                    </td>
                    <td className="px-3.5 py-2 font-mono tabular-nums text-right text-slate-900 dark:text-slate-100">
                      {v.value}
                    </td>
                    <td className="px-3.5 py-2 text-right font-medium">
                      {v.changed ? (
                        <span className="text-indigo-700 dark:text-indigo-300">Updated</span>
                      ) : (
                        <span className="text-slate-400">Unchanged</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="flex flex-col rounded-lg border border-slate-200 overflow-hidden dark:border-slate-800">
          <div className="border-b border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200">
            Simulated Console Output
          </div>
          <pre className="flex-1 bg-slate-950 p-3.5 font-mono text-xs text-emerald-300 whitespace-pre-wrap min-h-[110px]">
            {current.output || '(no output yet at this step)'}
          </pre>
        </div>
      </div>

      {/* Loop Iteration Summary Table */}
      {trace.loopTable && trace.loopTable.length > 0 && (
        <div className="rounded-lg border border-slate-200 overflow-hidden dark:border-slate-800">
          <div className="border-b border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200">
            Loop Iteration Summary
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <tr>
                  <th className="px-3.5 py-2 font-medium">Iteration</th>
                  <th className="px-3.5 py-2 font-medium">Variables</th>
                  <th className="px-3.5 py-2 font-medium">Condition</th>
                  <th className="px-3.5 py-2 font-medium text-right">Output</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {trace.loopTable.map((row) => {
                  const isActiveIter = current.iteration === row.iteration;
                  return (
                    <tr
                      key={row.iteration}
                      className={
                        isActiveIter
                          ? 'bg-indigo-50/80 dark:bg-indigo-500/15'
                          : 'bg-white dark:bg-[#0F1524]'
                      }
                    >
                      <td className="px-3.5 py-2 font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                        {row.iteration}
                      </td>
                      <td className="px-3.5 py-2 font-mono text-slate-700 dark:text-slate-300">
                        {row.variableSummary}
                      </td>
                      <td className="px-3.5 py-2 font-mono text-slate-700 dark:text-slate-300">
                        {row.condition}
                      </td>
                      <td className="px-3.5 py-2 font-mono text-right text-slate-900 dark:text-slate-100">
                        {row.output}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
