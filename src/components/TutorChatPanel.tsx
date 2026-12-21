import { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, Send } from 'lucide-react';
import type { ChatMessage } from '../types';
import { SafeRichText } from './SafeRichText';

interface TutorChatPanelProps {
  messages: ChatMessage[];
  suggestedQuestions: string[];
  selectedLine: number | null;
  sending: boolean;
  error: string | null;
  onSend: (text: string) => void;
  onStartLiveVoice: () => void;
  onClearError: () => void;
}

export function TutorChatPanel({
  messages,
  suggestedQuestions,
  selectedLine,
  sending,
  error,
  onSend,
  onStartLiveVoice,
  onClearError,
}: TutorChatPanelProps) {
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  const submit = (text?: string) => {
    const query = (text ?? input).trim();
    if (!query || sending) return;
    setInput('');
    onClearError();
    onSend(query);
  };

  const latestSuggestions =
    messages.length > 0 && messages[messages.length - 1]?.followUpSuggestions?.length
      ? messages[messages.length - 1].followUpSuggestions!
      : suggestedQuestions;

  return (
    <aside
      aria-label="AI programming tutor chat"
      className="flex h-full min-h-[380px] flex-col bg-white dark:bg-[#0F1524]"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5 dark:border-slate-800">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            AI Tutor
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {selectedLine ? `Context: Line ${selectedLine}` : 'Full program context'}
          </p>
        </div>
        <button
          type="button"
          onClick={onStartLiveVoice}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:text-slate-200 dark:hover:border-indigo-500 dark:hover:text-indigo-300 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Mic className="h-3.5 w-3.5" />
          Voice Chat
        </button>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {messages.length === 0 && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-300">
            Ask anything about this code in Bangla, English, or mixed Banglish. Select any line in the editor to ask focused follow-ups.
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div className="mb-1 text-[11px] text-slate-400">
              {msg.role === 'user' ? 'You' : 'Tutor'}
              {msg.interactionType === 'voice' ? ' · Voice' : ''}
              {msg.selectedLine ? ` · Line ${msg.selectedLine}` : ''}
            </div>
            <div
              className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-xs ${
                msg.role === 'user'
                  ? 'bg-indigo-600 text-white dark:bg-indigo-500 dark:text-slate-950'
                  : 'border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-100'
              }`}
            >
              {msg.role === 'user' ? (
                <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
              ) : (
                <SafeRichText text={msg.content} />
              )}
            </div>
          </div>
        ))}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600 dark:text-indigo-400" />
            Thinking...
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
            {error}
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Quick Suggestions */}
      {latestSuggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5 border-t border-slate-100 px-3 py-2 dark:border-slate-800/80">
          {latestSuggestions.slice(0, 3).map((q, idx) => (
            <button
              key={`${q}-${idx}`}
              type="button"
              onClick={() => submit(q)}
              disabled={sending}
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-left text-[11px] font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:border-indigo-500 cursor-pointer"
            >
              {q.replace(/`/g, '')}
            </button>
          ))}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex items-center gap-2 border-t border-slate-200 p-3 dark:border-slate-800"
      >
        <label htmlFor="tutor-chat-input" className="sr-only">
          Ask the AI tutor a question
        </label>
        <input
          id="tutor-chat-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            selectedLine ? `Ask about Line ${selectedLine}...` : 'Ask in Bangla or English...'
          }
          className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
        <button
          type="submit"
          disabled={!input.trim() || sending}
          aria-label="Send question to AI tutor"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 dark:bg-indigo-500 dark:text-slate-950 cursor-pointer"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </aside>
  );
}
