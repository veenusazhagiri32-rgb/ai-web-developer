import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Phone, PhoneOff, Send, Volume2 } from 'lucide-react';
import { safeFetchJson } from '../../utils/safeApi';

interface VoiceConversationsModuleProps {
  aiConfigured: boolean;
}

interface VoiceTurn {
  id: string;
  speaker: 'You' | 'Veenus';
  text: string;
}

interface SpeechRecHandle {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const VOICES = ['Zephyr', 'Kore', 'Puck', 'Charon', 'Fenrir'] as const;

export function VoiceConversationsModule({ aiConfigured }: VoiceConversationsModuleProps) {
  const [engine, setEngine] = useState<'browser' | 'gemini-live'>('browser');
  const [voice, setVoice] = useState<(typeof VOICES)[number]>('Zephyr');
  const [micPermission, setMicPermission] = useState<'Not Requested' | 'Granted' | 'Denied'>(
    'Not Requested'
  );
  const [connectionState, setConnectionState] = useState<
    'Disconnected' | 'Connecting' | 'Connected' | 'Error'
  >('Disconnected');
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListeningBrowser, setIsListeningBrowser] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [turns, setTurns] = useState<VoiceTurn[]>([]);
  const [error, setError] = useState<string | null>(null);

  const isStreamingRef = useRef(false);
  const isMutedRef = useRef(false);
  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const playbackCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const browserRecRef = useRef<SpeechRecHandle | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns]);

  const speakBrowserTts = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1.02;
    utter.pitch = 1.04;
    utter.onstart = () => setIsSpeaking(true);
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utter);
  };

  const clearPlaybackQueue = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        // already stopped
      }
    });
    activeSourcesRef.current = [];
    if (playbackCtxRef.current) {
      nextStartTimeRef.current = playbackCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
    setIsSpeaking(false);
  };

  const stopSession = () => {
    isStreamingRef.current = false;
    clearPlaybackQueue();
    if (browserRecRef.current) {
      try {
        browserRecRef.current.stop();
      } catch {
        // ignore
      }
      browserRecRef.current = null;
    }
    setIsListeningBrowser(false);
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (inputCtxRef.current) {
      void inputCtxRef.current.close();
      inputCtxRef.current = null;
    }
    if (playbackCtxRef.current) {
      void playbackCtxRef.current.close();
      playbackCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setConnectionState('Disconnected');
  };

  useEffect(() => {
    return () => {
      stopSession();
    };
  }, []);

  const handleBrowserVoiceReply = async (spokenText: string) => {
    const clean = spokenText.trim();
    if (!clean) return;
    const nextTurns: VoiceTurn[] = [
      ...turns,
      { id: `u-${Date.now()}`, speaker: 'You', text: clean },
    ];
    setTurns(nextTurns);

    let reply = '';
    if (aiConfigured) {
      try {
        const res = await safeFetchJson<{ reply?: string }>('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          timeoutMs: 11000,
          body: JSON.stringify({
            messages: nextTurns.slice(-10).map((t) => ({
              role: t.speaker === 'You' ? 'user' : 'model',
              text: t.text,
            })),
            systemContext: 'Respond briefly and warmly in 1-2 spoken sentences as Veenus.',
          }),
        });
        if (res.ok && res.data?.reply) {
          reply = res.data.reply.trim();
        }
      } catch {
        reply = '';
      }
    }

    if (!reply) {
      reply = `Hi, I'm Veenus! I heard "${clean}". You can explore our free website builder, OpenStreetMap directions, or media studios right from the dashboard.`;
    }

    setTurns((prev) => [...prev, { id: `v-${Date.now()}`, speaker: 'Veenus', text: reply }]);
    speakBrowserTts(reply);
  };

  const startBrowserVoiceMic = () => {
    setError(null);
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecHandle }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecHandle })
        .webkitSpeechRecognition;

    if (!SpeechRec) {
      setError('Browser SpeechRecognition is unavailable here—type below and Veenus will still speak out loud!');
      setConnectionState('Connected');
      return;
    }

    const rec = new SpeechRec();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = 'en-US';
    setConnectionState('Connected');
    setMicPermission('Granted');
    setIsListeningBrowser(true);

    rec.onresult = (ev) => {
      const last = ev.results[ev.results.length - 1];
      const text = last?.[0]?.transcript?.trim();
      if (text) {
        void handleBrowserVoiceReply(text);
      }
    };

    rec.onerror = (ev) => {
      if (ev.error === 'not-allowed') {
        setMicPermission('Denied');
        setError('Microphone permission declined.');
      }
      setIsListeningBrowser(false);
    };

    rec.onend = () => {
      setIsListeningBrowser(false);
    };

    browserRecRef.current = rec;
    rec.start();
  };

  const schedulePcmAudio = (base64Pcm: string) => {
    if (!playbackCtxRef.current) return;
    const ctx = playbackCtxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const bin = atob(base64Pcm);
    const len = bin.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i += 1) {
      bytes[i] = bin.charCodeAt(i);
    }
    const int16 = new Int16Array(bytes.buffer);
    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i += 1) {
      float32[i] = int16[i] / 32768;
    }

    const buffer = ctx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const startAt = Math.max(ctx.currentTime + 0.02, nextStartTimeRef.current);
    nextStartTimeRef.current = startAt + buffer.duration;
    activeSourcesRef.current.push(source);
    setIsSpeaking(true);

    source.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== source);
      if (activeSourcesRef.current.length === 0) {
        setIsSpeaking(false);
      }
    };
    source.start(startAt);
  };

  const startConversation = async () => {
    setError(null);
    if (engine === 'browser') {
      startBrowserVoiceMic();
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Microphone access is unavailable in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setMicPermission('Granted');
      setConnectionState('Connecting');

      const playbackCtx = new AudioContext({ sampleRate: 24000 });
      playbackCtxRef.current = playbackCtx;
      nextStartTimeRef.current = playbackCtx.currentTime;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      inputCtxRef.current = inputCtx;
      const source = inputCtx.createMediaStreamSource(stream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(
        `${proto}//${window.location.host}/ws/live-voice?voice=${encodeURIComponent(voice)}`
      );
      wsRef.current = ws;

      processor.onaudioprocess = (e) => {
        if (!isStreamingRef.current || isMutedRef.current || ws.readyState !== WebSocket.OPEN) {
          return;
        }
        const float32 = e.inputBuffer.getChannelData(0);
        const int16 = new Int16Array(float32.length);
        for (let i = 0; i < float32.length; i += 1) {
          const s = Math.max(-1, Math.min(1, float32[i]));
          int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
        }
        const bytes = new Uint8Array(int16.buffer);
        let binary = '';
        for (let i = 0; i < bytes.length; i += 1) {
          binary += String.fromCharCode(bytes[i]);
        }
        ws.send(JSON.stringify({ audio: btoa(binary) }));
      };

      source.connect(processor);
      processor.connect(inputCtx.destination);

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data as string) as {
            type?: string;
            audio?: string;
            text?: string;
            error?: string;
          };
          if (msg.type === 'ready') {
            isStreamingRef.current = true;
            setConnectionState('Connected');
          } else if (msg.type === 'audio' && msg.audio) {
            schedulePcmAudio(msg.audio);
          } else if (msg.type === 'interrupted') {
            clearPlaybackQueue();
          } else if (msg.type === 'inputTranscript' && msg.text) {
            setTurns((prev) => [
              ...prev,
              { id: `u-${Date.now()}-${Math.random()}`, speaker: 'You', text: msg.text! },
            ]);
          } else if (msg.type === 'outputTranscript' && msg.text) {
            setTurns((prev) => [
              ...prev,
              { id: `v-${Date.now()}-${Math.random()}`, speaker: 'Veenus', text: msg.text! },
            ]);
          } else if (msg.type === 'error') {
            setError(msg.error || 'Gemini Live voice session error. Try Free Browser Voice mode!');
            setConnectionState('Error');
            stopSession();
          }
        } catch {
          // ignore
        }
      };

      ws.onerror = () => {
        setError('Unable to reach /ws/live-voice. Switch to Free Browser Voice above!');
        setConnectionState('Error');
        stopSession();
      };

      ws.onclose = () => {
        if (isStreamingRef.current) {
          stopSession();
        }
      };
    } catch {
      setMicPermission('Denied');
      setConnectionState('Disconnected');
      setError('Microphone permission was declined.');
    }
  };

  const sendTextTurn = () => {
    const trimmed = textInput.trim();
    if (!trimmed) return;
    if (engine === 'browser') {
      setTextInput('');
      void handleBrowserVoiceReply(trimmed);
      return;
    }
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ text: trimmed }));
    setTurns((prev) => [...prev, { id: `u-${Date.now()}`, speaker: 'You', text: trimmed }]);
    setTextInput('');
  };

  const isConnected = connectionState === 'Connected' || connectionState === 'Connecting';

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <aside className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-4 dark:border-slate-800 dark:bg-[#0B1228]">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Veenus Voice Conversations
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Free Browser Web Speech synthesis or Gemini Live bidirectional audio.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-[#070C1D]">
          <button
            type="button"
            onClick={() => {
              stopSession();
              setEngine('browser');
              setError(null);
            }}
            className={`rounded-lg py-2 text-xs font-semibold cursor-pointer ${
              engine === 'browser'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Free Browser Voice
          </button>
          <button
            type="button"
            onClick={() => {
              stopSession();
              setEngine('gemini-live');
              setError(null);
            }}
            className={`rounded-lg py-2 text-xs font-semibold cursor-pointer ${
              engine === 'gemini-live'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Gemini Live WS
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-2 dark:border-slate-800 dark:bg-[#070C1D]">
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Microphone Permission</span>
            <span className="font-semibold text-slate-900 dark:text-white">{micPermission}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Session State</span>
            <span className="font-semibold text-indigo-600 dark:text-indigo-300">
              {engine === 'browser'
                ? isListeningBrowser
                  ? 'Listening'
                  : 'Ready (Free TTS/STT)'
                : connectionState}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Assistant Audio</span>
            <span className="font-semibold text-slate-900 dark:text-white">
              {isSpeaking ? 'Speaking' : 'Idle'}
            </span>
          </div>
        </div>

        {engine === 'gemini-live' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Voice Persona
            </label>
            <select
              value={voice}
              disabled={isConnected}
              onChange={(e) => setVoice(e.target.value as (typeof VOICES)[number])}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 disabled:opacity-60 dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
            >
              {VOICES.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="space-y-2.5">
          {engine === 'browser' ? (
            <button
              type="button"
              onClick={() => (isListeningBrowser ? stopSession() : void startConversation())}
              className={`inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white cursor-pointer ${
                isListeningBrowser
                  ? 'bg-rose-600 hover:bg-rose-500'
                  : 'bg-indigo-600 hover:bg-indigo-500'
              }`}
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
              <span>{isListeningBrowser ? 'Stop Listening' : 'Speak with Veenus (Free)'}</span>
            </button>
          ) : !isConnected ? (
            <button
              type="button"
              onClick={() => void startConversation()}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              <span>Start Live Stream</span>
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
                  isMuted
                    ? 'border-amber-400 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
                    : 'border-slate-300 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-[#070C1D] dark:text-white'
                }`}
              >
                {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                <span>{isMuted ? 'Unmute Mic' : 'Mute Mic'}</span>
              </button>
              <button
                type="button"
                onClick={stopSession}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-500 cursor-pointer"
              >
                <PhoneOff className="h-4 w-4" aria-hidden="true" />
                <span>Disconnect</span>
              </button>
            </div>
          )}

          {isSpeaking && (
            <button
              type="button"
              onClick={clearPlaybackQueue}
              className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>Stop Audio Playback</span>
            </button>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/35 dark:bg-amber-950/30 dark:text-amber-200"
          >
            {error}
          </div>
        )}
      </aside>

      {/* Right Live Transcript & Text Injection */}
      <div className="flex h-[520px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white lg:col-span-8 dark:border-slate-800 dark:bg-[#0B1228]">
        <div className="border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
            Voice Conversation Log
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Microphone activates only when you click Speak. Type anytime in Free Browser Voice mode.
          </p>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-5 dark:bg-[#070C1D]">
          {turns.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <Mic className="h-10 w-10 text-indigo-500/70" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                Ready for spoken dialogue with Veenus
              </p>
              <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
                Tap &ldquo;Speak with Veenus (Free)&rdquo; or type a message below to hear spoken
                responses through browser Web Speech synthesis.
              </p>
            </div>
          ) : (
            turns.map((turn) => (
              <div
                key={turn.id}
                className={`flex flex-col ${turn.speaker === 'You' ? 'items-end' : 'items-start'}`}
              >
                <span className="mb-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {turn.speaker}
                </span>
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                    turn.speaker === 'You'
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-800 dark:border-slate-800 dark:bg-[#0F1733] dark:text-slate-100'
                  }`}
                >
                  {turn.text}
                </div>
              </div>
            ))
          )}
          <div ref={scrollEndRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendTextTurn();
          }}
          className="flex items-center gap-2 border-t border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#0B1228]"
        >
          <input
            type="text"
            value={textInput}
            disabled={engine === 'gemini-live' && connectionState !== 'Connected'}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder={
              engine === 'browser' || connectionState === 'Connected'
                ? 'Type a message for Veenus to answer out loud...'
                : 'Connect the live session or switch to Free Browser Voice...'
            }
            className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 disabled:opacity-50 dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
          />
          <button
            type="submit"
            disabled={
              !textInput.trim() || (engine === 'gemini-live' && connectionState !== 'Connected')
            }
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-40 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Speak Reply</span>
          </button>
        </form>
      </div>
    </div>
  );
}
