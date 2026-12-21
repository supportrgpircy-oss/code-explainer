import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Headphones,
  Loader2,
  Mic,
  MicOff,
  Pause,
  RotateCcw,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { synthesizeSpeech } from '../services/api';
import type {
  LineExplanation,
  TeachingLanguage,
  VoiceMode,
  VoiceName,
} from '../types';
import {
  base64Pcm16ToFloat32,
  computeRmsLevel,
  float32ToBase64Pcm16,
  makeTtsCacheKey,
} from '../utils/audioPcm';
import { buildNarrationText } from '../utils/codeLineHelpers';

interface LiveTranscriptEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

export interface HearRequest {
  nonce: number;
  segmentIndex?: number;
  autoAdvance: boolean;
  toggleIfPlaying?: boolean;
}

interface VoiceTeachingBarProps {
  explanations: LineExplanation[];
  activeSegmentIndex: number;
  sourceCode: string;
  languageLabel: string;
  teachingLanguage: TeachingLanguage;
  voiceMode: VoiceMode;
  voicePreference: VoiceName;
  voiceSpeed: number;
  volume: number;
  guidedPause: boolean;
  onChangeMode: (mode: VoiceMode) => void;
  onChangeSpeed: (speed: number) => void;
  onChangeVoice: (voice: VoiceName) => void;
  onChangeVolume: (vol: number) => void;
  onSelectSegment: (index: number) => void;
  onTtsGenerated: () => void;
  onLiveStarted: () => void;
  onSaveTranscriptMessage?: (role: 'user' | 'assistant', text: string) => void;
  openLiveSignal: number;
  hearRequest?: HearRequest | null;
  onPlaybackStateChange?: (state: { isPlaying: boolean; isLoading: boolean }) => void;
}

export function VoiceTeachingBar({
  explanations,
  activeSegmentIndex,
  sourceCode,
  languageLabel,
  teachingLanguage,
  voiceMode,
  voicePreference,
  voiceSpeed,
  volume,
  guidedPause,
  onChangeMode,
  onChangeSpeed,
  onChangeVoice,
  onChangeVolume,
  onSelectSegment,
  onTtsGenerated,
  onLiveStarted,
  onSaveTranscriptMessage,
  openLiveSignal,
  hearRequest,
  onPlaybackStateChange,
}: VoiceTeachingBarProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [muted, setMuted] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Live API WebSocket state
  const [liveStatus, setLiveStatus] = useState<'idle' | 'connecting' | 'connected' | 'error'>('idle');
  const [liveError, setLiveError] = useState<string | null>(null);
  const [micMuted, setMicMuted] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [transcript, setTranscript] = useState<LiveTranscriptEntry[]>([]);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const ttsCacheRef = useRef<Map<string, string>>(new Map());
  const continuousRef = useRef(false);
  const modeRef = useRef<VoiceMode>(voiceMode);
  const guidedPauseRef = useRef(guidedPause);
  const indexRef = useRef(activeSegmentIndex);
  const explanationsRef = useRef(explanations);
  const speedRef = useRef(voiceSpeed);
  const volumeRef = useRef(volume);
  const mutedRef = useRef(muted);

  // Live refs
  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextPlayTimeRef = useRef(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const micMutedRef = useRef(micMuted);

  useEffect(() => { modeRef.current = voiceMode; }, [voiceMode]);
  useEffect(() => { guidedPauseRef.current = guidedPause; }, [guidedPause]);
  useEffect(() => { indexRef.current = activeSegmentIndex; }, [activeSegmentIndex]);
  useEffect(() => { explanationsRef.current = explanations; }, [explanations]);
  useEffect(() => {
    speedRef.current = voiceSpeed;
    if (audioElRef.current) audioElRef.current.playbackRate = voiceSpeed;
  }, [voiceSpeed]);
  useEffect(() => {
    volumeRef.current = volume;
    mutedRef.current = muted;
    if (audioElRef.current) {
      audioElRef.current.volume = muted ? 0 : volume;
    }
  }, [volume, muted]);
  useEffect(() => { micMutedRef.current = micMuted; }, [micMuted]);

  const stopNarration = useCallback(() => {
    continuousRef.current = false;
    setIsPlaying(false);
    setIsLoadingAudio(false);
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
    }
  }, []);

  const stopLiveAudioPlayback = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // already stopped
      }
    }
    activeSourcesRef.current = [];
    if (outputCtxRef.current) {
      nextPlayTimeRef.current = outputCtxRef.current.currentTime;
    }
  }, []);

  const disconnectLive = useCallback(() => {
    stopLiveAudioPlayback();
    try { processorRef.current?.disconnect(); } catch { /* ignore */ }
    processorRef.current = null;
    try { mediaStreamRef.current?.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ }
    mediaStreamRef.current = null;
    try { inputCtxRef.current?.close(); } catch { /* ignore */ }
    inputCtxRef.current = null;
    try { outputCtxRef.current?.close(); } catch { /* ignore */ }
    outputCtxRef.current = null;
    try { wsRef.current?.close(); } catch { /* ignore */ }
    wsRef.current = null;
    setMicLevel(0);
    setLiveStatus('idle');
  }, [stopLiveAudioPlayback]);

  useEffect(() => {
    return () => {
      stopNarration();
      disconnectLive();
    };
  }, [stopNarration, disconnectLive]);

  const playSegmentAt = useCallback(
    async (targetIdx: number, autoAdvance: boolean) => {
      const list = explanationsRef.current;
      const seg = list[targetIdx];
      if (!seg) return;

      disconnectLive();
      onSelectSegment(targetIdx);
      indexRef.current = targetIdx;
      continuousRef.current = autoAdvance;
      setAudioError(null);

      const narrationText = buildNarrationText(seg);
      const cacheKey = makeTtsCacheKey(narrationText, voicePreference, teachingLanguage);

      try {
        let dataUrl = ttsCacheRef.current.get(cacheKey);
        if (!dataUrl) {
          setIsLoadingAudio(true);
          const resp = await synthesizeSpeech({
            text: narrationText,
            voice: voicePreference,
            teachingLanguage,
          });
          dataUrl = `data:${resp.mimeType};base64,${resp.audioBase64}`;
          ttsCacheRef.current.set(cacheKey, dataUrl);
          if (!resp.cached) onTtsGenerated();
        }
        setIsLoadingAudio(false);

        if (!audioElRef.current) {
          audioElRef.current = new Audio();
        }
        const el = audioElRef.current;
        el.src = dataUrl;
        el.playbackRate = speedRef.current;
        el.volume = mutedRef.current ? 0 : volumeRef.current;

        el.onended = () => {
          const shouldContinue =
            continuousRef.current &&
            modeRef.current === 'listen' &&
            !guidedPauseRef.current &&
            indexRef.current < explanationsRef.current.length - 1;

          if (shouldContinue) {
            void playSegmentAt(indexRef.current + 1, true);
          } else {
            setIsPlaying(false);
            continuousRef.current = false;
          }
        };

        el.onerror = () => {
          setIsPlaying(false);
          setAudioError('Audio playback failed in browser. Written explanations remain fully readable.');
        };

        await el.play();
        setIsPlaying(true);

        // Pre-fetch next line's audio while current line plays for smoother flow
        if (autoAdvance && targetIdx + 1 < list.length) {
          const nextSeg = list[targetIdx + 1];
          const nextText = buildNarrationText(nextSeg);
          const nextKey = makeTtsCacheKey(nextText, voicePreference, teachingLanguage);
          if (!ttsCacheRef.current.has(nextKey)) {
            void synthesizeSpeech({
              text: nextText,
              voice: voicePreference,
              teachingLanguage,
            })
              .then((nextResp) => {
                ttsCacheRef.current.set(
                  nextKey,
                  `data:${nextResp.mimeType};base64,${nextResp.audioBase64}`,
                );
                if (!nextResp.cached) onTtsGenerated();
              })
              .catch(() => {
                // Non-fatal: will retry on playback turn
              });
          }
        }
      } catch (err) {
        setIsLoadingAudio(false);
        setIsPlaying(false);
        continuousRef.current = false;
        setAudioError(err instanceof Error ? err.message : 'Unable to generate narration audio.');
      }
    },
    [disconnectLive, onSelectSegment, onTtsGenerated, teachingLanguage, voicePreference],
  );

  useEffect(() => {
    onPlaybackStateChange?.({ isPlaying, isLoading: isLoadingAudio });
  }, [isPlaying, isLoadingAudio, onPlaybackStateChange]);

  const lastHearNonceRef = useRef(0);
  useEffect(() => {
    if (!hearRequest || hearRequest.nonce === lastHearNonceRef.current) return;
    lastHearNonceRef.current = hearRequest.nonce;

    const targetIdx =
      typeof hearRequest.segmentIndex === 'number'
        ? hearRequest.segmentIndex
        : indexRef.current;

    if (
      hearRequest.toggleIfPlaying &&
      isPlaying &&
      (hearRequest.segmentIndex === undefined || hearRequest.segmentIndex === indexRef.current)
    ) {
      stopNarration();
      return;
    }

    if (hearRequest.autoAdvance && modeRef.current !== 'listen') {
      onChangeMode('listen');
    }
    setDrawerOpen(true);
    void playSegmentAt(targetIdx, hearRequest.autoAdvance);
  }, [hearRequest, isPlaying, onChangeMode, playSegmentAt, stopNarration]);

  const handlePlayPause = () => {
    if (isPlaying && audioElRef.current) {
      audioElRef.current.pause();
      continuousRef.current = false;
      setIsPlaying(false);
      return;
    }
    if (audioElRef.current && audioElRef.current.src && audioElRef.current.paused && audioElRef.current.currentTime > 0 && !audioElRef.current.ended) {
      audioElRef.current.playbackRate = speedRef.current;
      audioElRef.current.volume = mutedRef.current ? 0 : volumeRef.current;
      continuousRef.current = modeRef.current === 'listen';
      void audioElRef.current.play().then(() => setIsPlaying(true)).catch(() => {
        void playSegmentAt(activeSegmentIndex, modeRef.current === 'listen');
      });
      return;
    }
    void playSegmentAt(activeSegmentIndex, modeRef.current === 'listen');
  };

  const appendTranscript = useCallback(
    (role: 'user' | 'assistant', chunk: string) => {
      if (!chunk.trim()) return;
      setTranscript((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.role === role) {
          return [...prev.slice(0, -1), { ...last, text: `${last.text}${chunk}` }];
        }
        return [...prev.slice(-19), { id: `tr_${Date.now()}_${Math.random()}`, role, text: chunk }];
      });
      if (chunk.trim().length > 12) {
        onSaveTranscriptMessage?.(role, chunk.trim());
      }
    },
    [onSaveTranscriptMessage],
  );

  const startLiveConversation = useCallback(async () => {
    stopNarration();
    disconnectLive();
    onChangeMode('live');
    setDrawerOpen(true);
    setLiveError(null);
    setLiveStatus('connecting');

    if (!navigator.mediaDevices?.getUserMedia) {
      setLiveStatus('error');
      setLiveError('Microphone access is not available in this browser context.');
      return;
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
    } catch {
      setLiveStatus('error');
      setLiveError('Microphone permission denied. Please allow microphone access to talk live, or continue using text chat.');
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/api/live?voice=${encodeURIComponent(voicePreference)}&lang=${encodeURIComponent(teachingLanguage)}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    const inputCtx = new AudioContext({ sampleRate: 16000 });
    const outputCtx = new AudioContext({ sampleRate: 24000 });
    inputCtxRef.current = inputCtx;
    outputCtxRef.current = outputCtx;
    nextPlayTimeRef.current = outputCtx.currentTime;

    ws.onopen = () => {
      onLiveStarted();
      const activeExp = explanationsRef.current[indexRef.current];
      const contextSummary = [
        `Language: ${languageLabel}`,
        activeExp ? `Student is viewing Line ${activeExp.lineNumber} (${activeExp.concept}): ${activeExp.code}` : '',
        `Source code:\n${sourceCode.slice(0, 4000)}`,
      ]
        .filter(Boolean)
        .join('\n');
      ws.send(JSON.stringify({ type: 'context', context: contextSummary }));

      const source = inputCtx.createMediaStreamSource(stream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;
      source.connect(processor);
      processor.connect(inputCtx.destination);

      processor.onaudioprocess = (e) => {
        if (ws.readyState !== WebSocket.OPEN || micMutedRef.current) {
          setMicLevel(0);
          return;
        }
        const channel = e.inputBuffer.getChannelData(0);
        setMicLevel(computeRmsLevel(channel));
        const base64 = float32ToBase64Pcm16(channel);
        ws.send(JSON.stringify({ type: 'audio', audio: base64 }));
      };
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data as string) as {
          type?: string;
          data?: string;
          text?: string;
          error?: string;
        };
        if (msg.type === 'ready') {
          setLiveStatus('connected');
        } else if (msg.type === 'audio' && msg.data) {
          const samples = base64Pcm16ToFloat32(msg.data);
          const buffer = outputCtx.createBuffer(1, samples.length, 24000);
          buffer.getChannelData(0).set(samples);
          const src = outputCtx.createBufferSource();
          src.buffer = buffer;
          src.connect(outputCtx.destination);
          const startAt = Math.max(nextPlayTimeRef.current, outputCtx.currentTime);
          src.start(startAt);
          nextPlayTimeRef.current = startAt + buffer.duration;
          activeSourcesRef.current.push(src);
          src.onended = () => {
            activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== src);
          };
        } else if (msg.type === 'interrupted') {
          stopLiveAudioPlayback();
        } else if (msg.type === 'inputTranscript' && msg.text) {
          appendTranscript('user', msg.text);
        } else if (msg.type === 'outputTranscript' && msg.text) {
          appendTranscript('assistant', msg.text);
        } else if (msg.type === 'error') {
          setLiveStatus('error');
          setLiveError(msg.error || 'Live voice session encountered an error.');
          disconnectLive();
        }
      } catch {
        // ignore malformed frames
      }
    };

    ws.onerror = () => {
      setLiveStatus('error');
      setLiveError('Unable to reach live voice server. Text tutoring remains available.');
      disconnectLive();
    };

    ws.onclose = () => {
      setLiveStatus((prev) => (prev === 'error' ? 'error' : 'idle'));
    };
  }, [
    appendTranscript,
    disconnectLive,
    languageLabel,
    onChangeMode,
    onLiveStarted,
    sourceCode,
    stopLiveAudioPlayback,
    stopNarration,
    teachingLanguage,
    voicePreference,
  ]);

  // Allow external button (e.g., Tutor Chat "Voice Chat") to trigger Live Mode
  useEffect(() => {
    if (openLiveSignal > 0) {
      void startLiveConversation();
    }
  }, [openLiveSignal, startLiveConversation]);

  const activeSeg = explanations[activeSegmentIndex];
  const progressPct =
    explanations.length > 0 ? Math.round(((activeSegmentIndex + 1) / explanations.length) * 100) : 0;

  return (
    <div
      role="region"
      aria-label="Voice teaching controls"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-[#0B0F19]/95"
    >
      {/* Expandable Live Transcript / Narration Detail Drawer */}
      {drawerOpen && (
        <div className="mx-auto max-w-[1600px] border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
              {liveStatus === 'connected' ? (
                <span className="inline-flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Live Voice Session Active
                </span>
              ) : voiceMode === 'live' ? (
                'Live Voice Conversation'
              ) : activeSeg ? (
                `Segment Line ${activeSeg.lineNumber} — ${activeSeg.concept}`
              ) : (
                'Voice Narration'
              )}
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Collapse voice details"
              className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {voiceMode === 'live' ? (
            <div className="space-y-2">
              {liveError && (
                <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
                  {liveError}
                </div>
              )}
              <div className="max-h-32 overflow-y-auto space-y-1.5 text-xs">
                {transcript.length === 0 ? (
                  <p className="text-slate-500 dark:text-slate-400">
                    {liveStatus === 'connecting'
                      ? 'Connecting microphone to Gemini Live...'
                      : liveStatus === 'connected'
                        ? 'Listening — speak a question about your code or interrupt anytime.'
                        : 'Click Live Mic to start a two-way spoken tutoring session. Microphone audio is only streamed while connected.'}
                  </p>
                ) : (
                  transcript.map((item) => (
                    <div key={item.id} className="leading-relaxed">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {item.role === 'user' ? 'You: ' : 'Tutor: '}
                      </span>
                      <span className="text-slate-600 dark:text-slate-300">{item.text}</span>
                    </div>
                  ))
                )}
              </div>
              {liveStatus === 'connected' && (
                <div className="flex items-center gap-3 pt-1">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className="h-full bg-indigo-600 transition-transform duration-75 origin-left dark:bg-indigo-400"
                      style={{ transform: `scaleX(${Math.max(0.03, micLevel)})` }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={stopLiveAudioPlayback}
                    className="rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Interrupt AI
                  </button>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 max-h-24 overflow-y-auto">
              {activeSeg ? buildNarrationText(activeSeg) : 'Analyze code to enable synchronized voice narration.'}
            </p>
          )}
        </div>
      )}

      {/* Audio Error Banner (non-blocking — written explanations remain active) */}
      {audioError && (
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-2 border-b border-rose-200 bg-rose-50 px-4 py-1.5 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          <span className="truncate">{audioError}</span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void playSegmentAt(activeSegmentIndex, voiceMode === 'listen')}
              className="font-semibold underline cursor-pointer"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => setAudioError(null)}
              aria-label="Dismiss audio error"
              className="cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Compact Persistent Player Row */}
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-2 px-3 py-2 sm:px-6">
        {/* Left: Playback controls */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              const prev = Math.max(0, activeSegmentIndex - 1);
              if (isPlaying) void playSegmentAt(prev, voiceMode === 'listen');
              else onSelectSegment(prev);
            }}
            disabled={activeSegmentIndex <= 0 || explanations.length === 0}
            aria-label="Previous explanation line"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handlePlayPause}
            disabled={explanations.length === 0 || isLoadingAudio}
            aria-label={isPlaying ? 'Pause narration' : 'Hear narration line by line'}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40 dark:bg-indigo-500 dark:text-slate-950 cursor-pointer whitespace-nowrap"
          >
            {isLoadingAudio ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : isPlaying ? (
              <Pause className="h-3.5 w-3.5" />
            ) : (
              <Headphones className="h-3.5 w-3.5" />
            )}
            <span>{isLoadingAudio ? 'Loading' : isPlaying ? 'Pause' : 'Hear'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              stopNarration();
              disconnectLive();
            }}
            aria-label="Stop audio"
            className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Square className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => void playSegmentAt(activeSegmentIndex, false)}
            disabled={explanations.length === 0}
            aria-label="Replay current line narration"
            className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              const next = Math.min(explanations.length - 1, activeSegmentIndex + 1);
              if (isPlaying) void playSegmentAt(next, voiceMode === 'listen');
              else onSelectSegment(next);
            }}
            disabled={activeSegmentIndex >= explanations.length - 1 || explanations.length === 0}
            aria-label="Next explanation line"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Center: Active segment + subtle progress */}
        <div className="min-w-0 flex-1 px-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="truncate font-medium text-slate-800 dark:text-slate-100">
              {activeSeg
                ? `Line ${activeSeg.lineNumber} · ${activeSeg.concept}`
                : 'Ready to narrate'}
            </span>
            <span className="hidden md:inline font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
              {explanations.length > 0 ? `${activeSegmentIndex + 1}/${explanations.length}` : '0/0'}
            </span>
          </div>
          <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full bg-indigo-600 transition-transform duration-200 origin-left dark:bg-indigo-400"
              style={{ transform: `scaleX(${progressPct / 100})` }}
            />
          </div>
        </div>

        {/* Right: Mode selector, speed, voice, volume, Live Mic */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="hidden lg:flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800/80">
            {([
              ['listen', 'Listen'],
              ['line-by-line', 'Step'],
              ['live', 'Live'],
            ] as Array<[VoiceMode, string]>).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  if (m === 'live') {
                    void startLiveConversation();
                  } else {
                    disconnectLive();
                    onChangeMode(m);
                  }
                }}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                  voiceMode === m
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <label htmlFor="voice-speed" className="sr-only">
            Playback speed
          </label>
          <select
            id="voice-speed"
            value={voiceSpeed}
            onChange={(e) => onChangeSpeed(Number(e.target.value))}
            className="hidden sm:block rounded-md border border-slate-200 bg-slate-50 px-1.5 py-1 text-[11px] font-mono text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value={0.75}>0.75x</option>
            <option value={1}>1x</option>
            <option value={1.25}>1.25x</option>
            <option value={1.5}>1.5x</option>
          </select>

          <label htmlFor="voice-choice" className="sr-only">
            Voice character
          </label>
          <select
            id="voice-choice"
            value={voicePreference}
            onChange={(e) => onChangeVoice(e.target.value as VoiceName)}
            className="hidden xl:block rounded-md border border-slate-200 bg-slate-50 px-1.5 py-1 text-[11px] text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'] as VoiceName[]).map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="hidden md:inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={muted ? 0 : volume}
            onChange={(e) => {
              setMuted(false);
              onChangeVolume(Number(e.target.value));
            }}
            aria-label="Audio volume"
            className="hidden xl:block w-16 accent-indigo-600"
          />

          {liveStatus === 'connected' ? (
            <>
              <button
                type="button"
                onClick={() => setMicMuted((m) => !m)}
                aria-label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
                className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border cursor-pointer ${
                  micMuted
                    ? 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                    : 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                }`}
              >
                {micMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={disconnectLive}
                className="inline-flex h-9 items-center rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer whitespace-nowrap"
              >
                End
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => void startLiveConversation()}
              disabled={liveStatus === 'connecting'}
              aria-label="Start live voice conversation"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 sm:px-3 text-xs font-semibold text-slate-800 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-indigo-400 cursor-pointer whitespace-nowrap shrink-0"
            >
              {liveStatus === 'connecting' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Mic className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">Live Mic</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setDrawerOpen((o) => !o)}
            aria-label={drawerOpen ? 'Hide voice script' : 'Show voice script'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
          >
            {drawerOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
