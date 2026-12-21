import { useState, useRef } from 'react';
import { AlertTriangle, Check, ImagePlus, Loader2, X } from 'lucide-react';
import { extractCodeFromScreenshot } from '../services/api';
import { detectProgrammingLanguage } from '../utils/languageDetect';
import type { SupportedLanguage } from '../types';

interface OcrModalProps {
  open: boolean;
  onClose: () => void;
  onApplyCode: (code: string, language: SupportedLanguage) => void;
  onOcrUsed: () => void;
}

export function OcrModal({ open, onClose, onApplyCode, onOcrUsed }: OcrModalProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [extractedCode, setExtractedCode] = useState('');
  const [detectedLang, setDetectedLang] = useState<SupportedLanguage>('java');
  const [uncertainLines, setUncertainLines] = useState<Array<{ lineNumber: number; reason: string }>>([]);
  const [confidenceNote, setConfidenceNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleFile = async (file: File) => {
    setError(null);
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Please upload a PNG, JPEG, or WebP screenshot image.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setError('Image must be smaller than 4 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      setPreviewUrl(dataUrl);
      const base64 = dataUrl.split(',')[1] || '';
      setLoading(true);
      try {
        const result = await extractCodeFromScreenshot({
          imageBase64: base64,
          mimeType: file.type,
        });
        setExtractedCode(result.extractedCode || '');
        setDetectedLang(detectProgrammingLanguage(result.extractedCode || ''));
        setUncertainLines(result.uncertainLines || []);
        setConfidenceNote(result.confidenceNote || '');
        onOcrUsed();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Screenshot extraction failed.');
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleApply = () => {
    if (!extractedCode.trim()) return;
    onApplyCode(extractedCode, detectedLang);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Extract code from screenshot"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0F1524]">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Extract code from screenshot
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Upload a PNG, JPEG, or WebP image. Review and fix any uncertain lines before analyzing.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close screenshot modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
              e.target.value = '';
            }}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-sm text-slate-600 transition-colors hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:border-indigo-500 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="h-6 w-6 animate-spin text-indigo-600 dark:text-indigo-400" />
                <span>Reading code from screenshot...</span>
              </>
            ) : (
              <>
                <ImagePlus className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
                <span className="font-medium text-slate-800 dark:text-slate-100">
                  {previewUrl ? 'Replace screenshot image' : 'Choose a code screenshot'}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  PNG, JPEG, or WebP · Max 4 MB
                </span>
              </>
            )}
          </button>

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          )}

          {previewUrl && (
            <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
              <img
                src={previewUrl}
                alt="Uploaded code screenshot preview"
                className="max-h-44 w-full object-contain bg-slate-950/5 dark:bg-slate-950"
              />
            </div>
          )}

          {uncertainLines.length > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle className="h-3.5 w-3.5" />
                Please double-check uncertain OCR lines
              </div>
              <ul className="mt-1.5 space-y-1 pl-5 list-disc">
                {uncertainLines.map((u, idx) => (
                  <li key={`${u.lineNumber}-${idx}`}>
                    Line {u.lineNumber}: {u.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(extractedCode || confidenceNote) && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="ocr-code-editor" className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Extracted code (editable)
                </label>
                {confidenceNote && (
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {confidenceNote}
                  </span>
                )}
              </div>
              <textarea
                id="ocr-code-editor"
                value={extractedCode}
                onChange={(e) => setExtractedCode(e.target.value)}
                rows={9}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!extractedCode.trim() || loading}
            onClick={handleApply}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 dark:bg-indigo-500 dark:text-slate-950 cursor-pointer"
          >
            <Check className="h-3.5 w-3.5" />
            Use Extracted Code
          </button>
        </div>
      </div>
    </div>
  );
}
