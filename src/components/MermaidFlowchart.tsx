import { useEffect, useId, useState } from 'react';
import mermaid from 'mermaid';
import { Code2, RefreshCw } from 'lucide-react';
import { sanitizeMermaidCode } from '../utils/codeLineHelpers';

interface MermaidFlowchartProps {
  chartCode: string;
  theme: 'light' | 'dark';
}

export function MermaidFlowchart({ chartCode, theme }: MermaidFlowchartProps) {
  const uniqueId = useId().replace(/[:]/g, '_');
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [renderError, setRenderError] = useState<string | null>(null);
  const [showRaw, setShowRaw] = useState(false);

  const sanitized = sanitizeMermaidCode(chartCode);

  useEffect(() => {
    let active = true;
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      theme: theme === 'dark' ? 'dark' : 'default',
      fontFamily: '"DM Sans", "Noto Sans Bengali", sans-serif',
      flowchart: {
        curve: 'basis',
        padding: 16,
      },
    });

    const renderDiagram = async () => {
      try {
        setRenderError(null);
        const { svg } = await mermaid.render(`ct_flow_${uniqueId}_${Date.now()}`, sanitized);
        if (active) {
          setSvgMarkup(svg);
        }
      } catch (err) {
        if (active) {
          setSvgMarkup('');
          setRenderError(err instanceof Error ? err.message : 'Could not render flowchart syntax.');
        }
      }
    };

    void renderDiagram();
    return () => {
      active = false;
    };
  }, [sanitized, theme, uniqueId]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Program Control Flowchart
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Visual flow generated from source logic using Mermaid (strict sandbox).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowRaw((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Code2 className="h-3.5 w-3.5" />
          {showRaw ? 'View Diagram' : 'View Source'}
        </button>
      </div>

      {showRaw ? (
        <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-xs text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
          {sanitized}
        </pre>
      ) : renderError ? (
        <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
          <div className="flex items-center gap-2 font-semibold">
            <RefreshCw className="h-3.5 w-3.5" />
            Flowchart diagram syntax could not be rendered
          </div>
          <p>{renderError}</p>
          <pre className="overflow-x-auto rounded-md bg-white/80 p-3 font-mono text-slate-800 dark:bg-slate-950 dark:text-slate-200">
            {sanitized}
          </pre>
        </div>
      ) : svgMarkup ? (
        <div
          className="overflow-x-auto rounded-lg border border-slate-200 bg-white p-5 flex justify-center dark:border-slate-800 dark:bg-slate-950 [&_svg]:max-w-full [&_svg]:h-auto"
          dangerouslySetInnerHTML={{ __html: svgMarkup }}
        />
      ) : (
        <div className="flex h-48 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
          Rendering flowchart...
        </div>
      )}
    </div>
  );
}
