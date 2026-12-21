import type { SupportedLanguage } from '../types';

export interface LanguageMeta {
  id: SupportedLanguage;
  label: string;
  monacoId: string;
  extensions: string[];
  supportsSandboxExecution: boolean;
}

export const SUPPORTED_LANGUAGES: LanguageMeta[] = [
  { id: 'java', label: 'Java', monacoId: 'java', extensions: ['.java'], supportsSandboxExecution: false },
  { id: 'python', label: 'Python', monacoId: 'python', extensions: ['.py'], supportsSandboxExecution: false },
  { id: 'javascript', label: 'JavaScript', monacoId: 'javascript', extensions: ['.js', '.mjs', '.cjs'], supportsSandboxExecution: true },
  { id: 'typescript', label: 'TypeScript', monacoId: 'typescript', extensions: ['.ts', '.tsx'], supportsSandboxExecution: false },
  { id: 'c', label: 'C', monacoId: 'c', extensions: ['.c', '.h'], supportsSandboxExecution: false },
  { id: 'cpp', label: 'C++', monacoId: 'cpp', extensions: ['.cpp', '.cc', '.cxx', '.hpp'], supportsSandboxExecution: false },
  { id: 'csharp', label: 'C#', monacoId: 'csharp', extensions: ['.cs'], supportsSandboxExecution: false },
  { id: 'php', label: 'PHP', monacoId: 'php', extensions: ['.php'], supportsSandboxExecution: false },
  { id: 'dart', label: 'Dart', monacoId: 'dart', extensions: ['.dart'], supportsSandboxExecution: false },
  { id: 'go', label: 'Go', monacoId: 'go', extensions: ['.go'], supportsSandboxExecution: false },
  { id: 'rust', label: 'Rust', monacoId: 'rust', extensions: ['.rs'], supportsSandboxExecution: false },
  { id: 'kotlin', label: 'Kotlin', monacoId: 'kotlin', extensions: ['.kt', '.kts'], supportsSandboxExecution: false },
  { id: 'swift', label: 'Swift', monacoId: 'swift', extensions: ['.swift'], supportsSandboxExecution: false },
  { id: 'ruby', label: 'Ruby', monacoId: 'ruby', extensions: ['.rb'], supportsSandboxExecution: false },
  { id: 'html', label: 'HTML', monacoId: 'html', extensions: ['.html', '.htm'], supportsSandboxExecution: false },
  { id: 'css', label: 'CSS', monacoId: 'css', extensions: ['.css'], supportsSandboxExecution: false },
  { id: 'sql', label: 'SQL', monacoId: 'sql', extensions: ['.sql'], supportsSandboxExecution: false },
  { id: 'bash', label: 'Bash', monacoId: 'shell', extensions: ['.sh', '.bash'], supportsSandboxExecution: false },
  { id: 'r', label: 'R', monacoId: 'r', extensions: ['.r', '.R'], supportsSandboxExecution: false },
  { id: 'matlab', label: 'MATLAB', monacoId: 'matlab', extensions: ['.m'], supportsSandboxExecution: false },
];

export const ACCEPTED_UPLOAD_EXTENSIONS = SUPPORTED_LANGUAGES.flatMap((l) => l.extensions).join(',');

export function getLanguageMeta(id: SupportedLanguage): LanguageMeta {
  return SUPPORTED_LANGUAGES.find((l) => l.id === id) ?? SUPPORTED_LANGUAGES[0];
}

export function detectLanguageFromFilename(filename: string): SupportedLanguage | null {
  const lower = filename.trim().toLowerCase();
  for (const lang of SUPPORTED_LANGUAGES) {
    if (lang.extensions.some((ext) => lower.endsWith(ext.toLowerCase()))) {
      return lang.id;
    }
  }
  return null;
}

export function detectProgrammingLanguage(code: string, filename?: string): SupportedLanguage {
  if (filename) {
    const byExt = detectLanguageFromFilename(filename);
    if (byExt) return byExt;
  }

  const text = code.trim();
  if (!text) return 'javascript';

  const scores: Record<SupportedLanguage, number> = {
    c: 0,
    cpp: 0,
    java: 0,
    python: 0,
    javascript: 0,
    typescript: 0,
    csharp: 0,
    php: 0,
    dart: 0,
    go: 0,
    rust: 0,
    kotlin: 0,
    swift: 0,
    ruby: 0,
    html: 0,
    css: 0,
    sql: 0,
    bash: 0,
    r: 0,
    matlab: 0,
  };

  if (/<!doctype html>|<html\b|<body\b|<div\b|<head\b/i.test(text)) scores.html += 10;
  if (/^\s*<\?php/m.test(text) || /\$[a-zA-Z_]\w*\s*=/.test(text) && /echo\s+/.test(text)) scores.php += 10;
  if (/\b(SELECT|INSERT\s+INTO|UPDATE|DELETE\s+FROM|CREATE\s+TABLE)\b/i.test(text) && /\b(FROM|WHERE|VALUES|SET)\b/i.test(text)) scores.sql += 9;
  if (/^#!\/bin\/(ba)?sh\b/m.test(text) || /\bfi\b/.test(text) && /\bthen\b/.test(text)) scores.bash += 9;
  if (/\bpublic\s+static\s+void\s+main\s*\(\s*String/.test(text) || /\bSystem\.out\.println\b/.test(text)) scores.java += 12;
  if (/\bclass\s+\w+/.test(text) && /\b(public|private|protected)\s+(static\s+)?(int|void|String|double|boolean)\b/.test(text)) scores.java += 6;
  if (/#include\s*<iostream>|std::cout|std::cin|using\s+namespace\s+std/.test(text)) scores.cpp += 12;
  if (/#include\s*<stdio\.h>|\bprintf\s*\(|\bscanf\s*\(/.test(text)) scores.c += 10;
  if (/\busing\s+System;|Console\.WriteLine\b|\bnamespace\s+\w+/.test(text)) scores.csharp += 12;
  if (/\bpackage\s+main\b|\bfmt\.Print|\bfunc\s+\w+\s*\(/.test(text)) scores.go += 11;
  if (/\bfn\s+main\s*\(|\bprintln!\s*\(|\blet\s+mut\s+/.test(text)) scores.rust += 12;
  if (/\bfun\s+main\s*\(|\bval\s+\w+\s*:|\bprintln\s*\(/.test(text) && !/System\.out/.test(text)) scores.kotlin += 9;
  if (/\bvoid\s+main\s*\(|\bprint\s*\(/.test(text) && /\b(final|var|const)\s+\w+/.test(text) && /;\s*$/m.test(text)) scores.dart += 8;
  if (/\bimport\s+Foundation\b|\bguard\s+let\b|\bfunc\s+\w+\([^)]*\)\s*->/.test(text)) scores.swift += 10;
  if (/^\s*def\s+\w+\s*\(.*\)\s*:\s*$/m.test(text) || /^\s*from\s+\w+\s+import\s+/m.test(text) || /\belif\b/.test(text)) scores.python += 10;
  if (/\bprint\s*\(/.test(text) && !/;\s*$/m.test(text) && !/\{/.test(text)) scores.python += 5;
  if (/\binterface\s+\w+|\btype\s+\w+\s*=|:\s*(string|number|boolean|unknown|any)\b/.test(text)) scores.typescript += 8;
  if (/\bconsole\.log\s*\(|\b(const|let)\s+\w+\s*=|=>/.test(text)) scores.javascript += 6;
  if (/\bconsole\.log\s*\(/.test(text) && scores.typescript > 0) scores.typescript += 3;
  if (/\bdef\s+\w+[\s\S]*\bend\b/.test(text) && /\bputs\s+/.test(text)) scores.ruby += 9;
  if (/^\s*[.#]?[\w-]+\s*\{[^}]*:[^;]+;[^}]*\}/ms.test(text) && !/function\s+|=>|const\s+/.test(text)) scores.css += 8;
  if (/<-\s*/.test(text) && /\b(print|cat|library|c\()\b/.test(text)) scores.r += 8;
  if (/\bdisp\s*\(|\bfprintf\s*\(/.test(text) && /\bend\b/.test(text) && /%/.test(text)) scores.matlab += 8;

  // Tie-breakers
  if (scores.cpp > 0 && scores.c > 0 && /iostream|std::/.test(text)) scores.cpp += 4;
  if (scores.typescript >= 8 && scores.javascript >= 6) scores.typescript += 2;

  let best: SupportedLanguage = 'javascript';
  let bestScore = 0;
  for (const [lang, score] of Object.entries(scores) as Array<[SupportedLanguage, number]>) {
    if (score > bestScore) {
      bestScore = score;
      best = lang;
    }
  }

  return bestScore > 0 ? best : 'javascript';
}
