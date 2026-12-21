import type { LineExplanation } from '../types';

export interface NumberedSourceLine {
  lineNumber: number;
  text: string;
  isBlank: boolean;
}

export function splitPreservingLineNumbers(sourceCode: string): NumberedSourceLine[] {
  const rawLines = sourceCode.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  return rawLines.map((text, idx) => ({
    lineNumber: idx + 1,
    text,
    isBlank: text.trim().length === 0,
  }));
}

export function findExplanationIndexForLine(
  explanations: LineExplanation[],
  lineNumber: number,
): number {
  if (explanations.length === 0) return -1;
  const exact = explanations.findIndex((item) => item.lineNumber === lineNumber);
  if (exact !== -1) return exact;

  // Fall back to nearest preceding line if user clicks a blank line
  let bestIdx = -1;
  let bestDist = Number.POSITIVE_INFINITY;
  for (let i = 0; i < explanations.length; i++) {
    const dist = Math.abs(explanations[i].lineNumber - lineNumber);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export function buildNarrationText(explanation: LineExplanation): string {
  if (explanation.narrationScript && explanation.narrationScript.trim().length > 0) {
    return explanation.narrationScript.trim();
  }
  const parts = [
    `Line ${explanation.lineNumber}: ${explanation.concept}.`,
    explanation.what,
    explanation.why,
    explanation.how,
  ].filter(Boolean);
  return parts.join(' ');
}

export function sanitizeMermaidCode(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:mermaid)?\s*([\s\S]*?)```/i);
  const body = (fenced ? fenced[1] : trimmed).trim();
  if (!body) {
    return 'flowchart TD\n  Start([Start]) --> End([End])';
  }
  if (/^(flowchart|graph)\s+/i.test(body)) {
    return body;
  }
  return `flowchart TD\n${body}`;
}

export function estimateTokenCount(text: string): number {
  if (!text) return 0;
  return Math.max(1, Math.ceil(text.length / 4));
}

export function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Recently';
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
