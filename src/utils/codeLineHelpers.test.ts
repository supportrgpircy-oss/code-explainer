import test from 'node:test';
import assert from 'node:assert/strict';
import {
  splitPreservingLineNumbers,
  findExplanationIndexForLine,
  sanitizeMermaidCode,
  estimateTokenCount,
} from './codeLineHelpers';
import { SEED_LESSONS } from '../data/seedLessons';

test('preserves exact 1-based line numbers including blank lines', () => {
  const lines = splitPreservingLineNumbers('int a = 1;\n\nint b = 2;');
  assert.equal(lines.length, 3);
  assert.equal(lines[0].lineNumber, 1);
  assert.equal(lines[1].isBlank, true);
  assert.equal(lines[2].lineNumber, 3);
});

test('finds exact and nearest explanation index for clicked source line', () => {
  const exps = SEED_LESSONS[1].analysis.lineExplanations;
  assert.equal(findExplanationIndexForLine(exps, 4), 3);
  // Line 7 is closing brace (omitted in seed 1), nearest should resolve to line 8 or 5
  const near = findExplanationIndexForLine(exps, 7);
  assert.ok(near >= 0 && near < exps.length);
});

test('sanitizes fenced Mermaid flowcharts cleanly', () => {
  const clean = sanitizeMermaidCode('```mermaid\nflowchart TD\n  A[Start] --> B[End]\n```');
  assert.ok(clean.startsWith('flowchart TD'));
  assert.ok(!clean.includes('```'));
});

test('estimates positive token count for non-empty text', () => {
  assert.equal(estimateTokenCount(''), 0);
  assert.equal(estimateTokenCount('abcdefgh'), 2);
});
