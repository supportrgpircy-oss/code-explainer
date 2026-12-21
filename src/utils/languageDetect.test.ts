import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectLanguageFromFilename,
  detectProgrammingLanguage,
  getLanguageMeta,
} from './languageDetect';

test('detects language from file extensions', () => {
  assert.equal(detectLanguageFromFilename('Main.java'), 'java');
  assert.equal(detectLanguageFromFilename('script.py'), 'python');
  assert.equal(detectLanguageFromFilename('index.cpp'), 'cpp');
  assert.equal(detectLanguageFromFilename('app.dart'), 'dart');
  assert.equal(detectLanguageFromFilename('unknown.xyz'), null);
});

test('detects Java, Python, C++, TypeScript, SQL, and Rust from code snippets', () => {
  assert.equal(
    detectProgrammingLanguage('class Main { public static void main(String[] args) { System.out.println(1); } }'),
    'java',
  );
  assert.equal(
    detectProgrammingLanguage('def greet(name):\n    print(name)\n'),
    'python',
  );
  assert.equal(
    detectProgrammingLanguage('#include <iostream>\nusing namespace std;\nint main() { std::cout << 1; }'),
    'cpp',
  );
  assert.equal(
    detectProgrammingLanguage('interface User { name: string; age: number; }\nconsole.log("hi");'),
    'typescript',
  );
  assert.equal(
    detectProgrammingLanguage('SELECT id, name FROM students WHERE active = 1;'),
    'sql',
  );
  assert.equal(
    detectProgrammingLanguage('fn main() { let mut x = 1; println!("{}", x); }'),
    'rust',
  );
});

test('marks only JavaScript as sandbox-executable', () => {
  assert.equal(getLanguageMeta('javascript').supportsSandboxExecution, true);
  assert.equal(getLanguageMeta('java').supportsSandboxExecution, false);
  assert.equal(getLanguageMeta('python').supportsSandboxExecution, false);
});
