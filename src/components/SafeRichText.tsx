import React from 'react';

interface SafeRichTextProps {
  text: string;
  className?: string;
}

function renderInline(segment: string, keyPrefix: string): React.ReactNode[] {
  const parts = segment.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={`${keyPrefix}-${i}`}
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.9em] text-indigo-700 dark:bg-slate-800 dark:text-indigo-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-${i}`} className="font-semibold text-slate-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={`${keyPrefix}-${i}`}>{part}</React.Fragment>;
  });
}

export function SafeRichText({ text, className = '' }: SafeRichTextProps) {
  const blocks = text.split(/(```[\s\S]*?```)/g);

  return (
    <div className={`space-y-2 ${className}`}>
      {blocks.map((block, idx) => {
        if (block.startsWith('```') && block.endsWith('```')) {
          const inner = block.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, '').trim();
          return (
            <pre
              key={`code-${idx}`}
              className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-950 p-3 font-mono text-xs leading-relaxed text-slate-100 dark:border-slate-800"
            >
              <code>{inner}</code>
            </pre>
          );
        }

        const paragraphs = block.split(/\n{2,}/).filter((p) => p.trim().length > 0);
        return paragraphs.map((p, pIdx) => (
          <p key={`p-${idx}-${pIdx}`} className="whitespace-pre-line leading-relaxed">
            {renderInline(p.trim(), `inline-${idx}-${pIdx}`)}
          </p>
        ));
      })}
    </div>
  );
}
