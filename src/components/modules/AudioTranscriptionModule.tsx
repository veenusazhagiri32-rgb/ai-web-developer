import { useEffect, useRef, useState } from 'react';
import {
  AudioLines,
  Check,
  Copy,
  Download,
  Loader2,
  Mic,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import { safeFetchJson } from '../../utils/safeApi';
import { appendMediaLog } from '../../utils/studioStorage';

interface AudioTranscriptionModuleProps {
  aiConfigured: boolean;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function AudioTranscriptionModule({ aiConfigured }: AudioTranscriptionModuleProps) {
  const [mode, setMode] = useState<'dictation' | 'upload' | 'live'>('dictation');
  const [languageHint, setLanguageHint] = useState('en-US');
  const [includeTimestamps, setIncludeTimestamps] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [isTranscribingFile, setIsTranscribingFile] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [dictating, setDictating] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const [micStatus, setMicStatus] = useState<'Idle' | 'Requesting Permission' | 'Live' | 'Denied'>('Idle');
  const [wsStatus, setWsStatus] = useState<'Disconnected' | 'Connecting' | 'Connected'>('Disconnected');
  const isStreamingRef = useRef(false);
  const wsRef = useRef<WebSocket | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);

  const stopDictation = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    setDictating(false);
    setInterimText('');
  };

  const stopLiveTranscription = () => {
    isStreamingRef.current = false;
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setInterimText('');
    setWsStatus('Disconnected');
    setMicStatus((prev) => (prev === 'Denied' ? 'Denied' : 'Idle'));
  };

  useEffect(() => {
    return () => {
      stopDictation();
      stopLiveTranscription();
    };
  }, []);

  const startDictation = () => {
    setError(null);
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionInstance }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionInstance })
        .webkitSpeechRecognition;

    if (!SpeechRec) {
      setError('Free Browser Speech Recognition is not supported in this browser. Try Chrome/Edge or Upload Audio File.');
      return;
    }

    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = languageHint.trim() || 'en-US';

    rec.onresult = (ev) => {
      let interim = '';
      let finals = '';
      for (let i = 0; i < ev.results.length; i += 1) {
        const res = ev.results[i];
        if (res.isFinal) {
          finals += `${res[0].transcript} `;
        } else {
          interim += res[0].transcript;
        }
      }
      setInterimText(interim);
      if (finals.trim()) {
        setTranscript(finals.trim());
      }
    };

    rec.onerror = (ev) => {
      if (ev.error === 'not-allowed') {
        setError('Microphone permission was denied. Allow mic access in your browser to dictate.');
      } else {
        setError(`Browser dictation error: ${ev.error || 'unknown'}`);
      }
      stopDictation();
    };

    rec.onend = () => {
      setDictating(false);
      setInterimText('');
    };

    recognitionRef.current = rec;
    setDictating(true);
    rec.start();
  };

  const handleFileChange = async (file: File | null) => {
    if (!file) return;
    setError(null);
    setSelectedFileName(file.name);
    setIsTranscribingFile(true);

    try {
      const arrayBuf = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuf);
      let binary = '';
      for (let i = 0; i < bytes.length; i += 1) {
        binary += String.fromCharCode(bytes[i]);
      }
      const audioBase64 = btoa(binary);

      const res = await safeFetchJson<{
        transcript?: string;
        model?: string;
        error?: string;
      }>('/api/transcribe-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        timeoutMs: 16000,
        body: JSON.stringify({
          audioBase64,
          mimeType: file.type || 'audio/mp3',
          languageHint: languageHint.trim() || undefined,
          includeTimestamps,
        }),
      });

      const data = res.data;
      if (!res.ok || !data?.transcript) {
        setError(
          res.error ||
            'Audio file transcription requires an active backend + Gemini key. Switch to "Browser Mic" for 100% free live dictation!'
        );
        return;
      }

      setTranscript((prev) => (prev ? `${prev}\n\n${data.transcript}` : data.transcript!));
      appendMediaLog({
        id: `tr-${Date.now()}`,
        kind: 'transcript',
        title: file.name,
        prompt: languageHint || 'Auto-detected language',
        createdAt: new Date().toISOString(),
        model: data.model || 'gemini-3.5-transcribe',
      });
    } catch {
      setError('Failed to upload and transcribe audio file.');
    } finally {
      setIsTranscribingFile(false);
    }
  };

  const startLiveTranscription = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Microphone capture is not supported in this browser.');
      return;
    }

    setMicStatus('Requesting Permission');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setMicStatus('Live');
      setWsStatus('Connecting');

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws/live-transcribe`);
      wsRef.current = ws;

      const audioCtx = new AudioContext({ sampleRate: 16000 });
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const processor = audioCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (e) => {
        if (!isStreamingRef.current || ws.readyState !== WebSocket.OPEN) return;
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
      processor.connect(audioCtx.destination);

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data as string) as {
            type?: string;
            text?: string;
            error?: string;
          };
          if (msg.type === 'ready') {
            isStreamingRef.current = true;
            setWsStatus('Connected');
          } else if (msg.type === 'interimTranscript' && msg.text) {
            setInterimText(msg.text);
          } else if (msg.type === 'inputTranscript' && msg.text) {
            setInterimText('');
            setTranscript((prev) => (prev ? `${prev} ${msg.text}` : msg.text!));
          } else if (msg.type === 'error') {
            setError(msg.error || 'Live transcription session error.');
            stopLiveTranscription();
          }
        } catch {
          // ignore
        }
      };

      ws.onerror = () => {
        setError('WebSocket connection error. Try Free Browser Dictation mode instead!');
        stopLiveTranscription();
      };

      ws.onclose = () => {
        if (isStreamingRef.current) {
          stopLiveTranscription();
        }
      };
    } catch {
      setMicStatus('Denied');
      setError('Microphone permission was denied.');
      stopLiveTranscription();
    }
  };

  const handleCopy = async () => {
    if (!transcript.trim()) return;
    try {
      await navigator.clipboard.writeText(transcript);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleDownloadTxt = () => {
    if (!transcript.trim()) return;
    const blob = new Blob([transcript], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `transcript-${Date.now()}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <aside className="space-y-4 lg:col-span-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1228]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <AudioLines className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Audio Transcription
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Free Browser Dictation + File Upload
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#070C1D]">
            {(
              [
                { id: 'dictation', label: 'Browser Mic' },
                { id: 'upload', label: 'Audio File' },
                { id: 'live', label: 'AI Stream' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  stopDictation();
                  stopLiveTranscription();
                  setMode(t.id);
                  setError(null);
                }}
                className={`rounded-lg py-2 text-[11px] font-semibold cursor-pointer ${
                  mode === t.id
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {mode === 'dictation' && (
            <div className="mt-4 space-y-3.5">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-950/30 dark:text-emerald-200">
                <strong>100% Free Browser Speech-to-Text:</strong> Uses native browser speech
                recognition with zero server cost or API keys.
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Spoken Language Code
                </label>
                <input
                  type="text"
                  value={languageHint}
                  onChange={(e) => setLanguageHint(e.target.value)}
                  placeholder="en-US, es-ES, fr-FR..."
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
                />
              </div>
              <button
                type="button"
                onClick={() => (dictating ? stopDictation() : startDictation())}
                className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white cursor-pointer ${
                  dictating ? 'bg-rose-600 hover:bg-rose-500' : 'bg-indigo-600 hover:bg-indigo-500'
                }`}
              >
                {dictating ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                <span>{dictating ? 'Stop Dictation' : 'Start Free Browser Dictation'}</span>
              </button>
            </div>
          )}

          {mode === 'upload' && (
            <div className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Language Hint (optional)
                </label>
                <input
                  type="text"
                  value={languageHint}
                  onChange={(e) => setLanguageHint(e.target.value)}
                  placeholder="e.g. English, Spanish, Hindi"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeTimestamps}
                  onChange={(e) => setIncludeTimestamps(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                />
                <span>Include speaker labels / timestamps</span>
              </label>

              <label className="flex min-h-[110px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center transition-colors hover:border-indigo-400 dark:border-slate-700 dark:bg-[#070C1D] cursor-pointer">
                {isTranscribingFile ? (
                  <>
                    <Loader2 className="h-6 w-6 animate-spin text-indigo-600 dark:text-indigo-400" />
                    <span className="mt-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Transcribing {selectedFileName}...
                    </span>
                  </>
                ) : (
                  <>
                    <Upload className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
                    <span className="mt-2 text-xs font-semibold text-slate-800 dark:text-white">
                      Choose Audio File (.mp3, .wav, .m4a, .webm)
                    </span>
                    {selectedFileName && (
                      <span className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                        Last file: {selectedFileName}
                      </span>
                    )}
                  </>
                )}
                <input
                  type="file"
                  accept="audio/*"
                  disabled={isTranscribingFile}
                  onChange={(e) => void handleFileChange(e.target.files?.[0] || null)}
                  className="sr-only"
                />
              </label>
            </div>
          )}

          {mode === 'live' && (
            <div className="mt-4 space-y-3.5">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-1 dark:border-slate-800 dark:bg-[#070C1D]">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Microphone Permission:</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{micStatus}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Live Connection:</span>
                  <span className="font-semibold text-indigo-600 dark:text-indigo-300">{wsStatus}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  micStatus === 'Live' ? stopLiveTranscription() : void startLiveTranscription()
                }
                className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white cursor-pointer ${
                  micStatus === 'Live'
                    ? 'bg-rose-600 hover:bg-rose-500'
                    : 'bg-indigo-600 hover:bg-indigo-500'
                }`}
              >
                {micStatus === 'Live' ? (
                  <>
                    <Square className="h-4 w-4" aria-hidden="true" />
                    <span>Stop AI Stream</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" aria-hidden="true" />
                    <span>Start Free Gemini Live Stream</span>
                  </>
                )}
              </button>
              {!aiConfigured && (
                <p className="text-[11px] text-amber-700 dark:text-amber-300">
                  Tip: Switch to &ldquo;Browser Mic&rdquo; above if GEMINI_API_KEY is not configured.
                </p>
              )}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/35 dark:bg-amber-950/30 dark:text-amber-200"
            >
              {error}
            </div>
          )}
        </div>
      </aside>

      {/* Right Editable Transcript */}
      <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-8 dark:border-slate-800 dark:bg-[#0B1228]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3.5 dark:border-slate-800">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Editable Transcript
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {transcript.trim().split(/\s+/).filter(Boolean).length} words · Edit freely before downloading
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!transcript.trim()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-[#070C1D] dark:text-slate-200 cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadTxt}
              disabled={!transcript.trim()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-40 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download .txt</span>
            </button>

            <button
              type="button"
              onClick={() => setTranscript('')}
              disabled={!transcript.trim()}
              aria-label="Clear transcript"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-500 hover:text-rose-600 disabled:opacity-40 dark:border-slate-700 dark:text-slate-400 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {interimText && (
          <div className="mt-3 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-950/30 dark:text-indigo-200">
            Hearing: {interimText}
          </div>
        )}

        <textarea
          rows={15}
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder="Your speech transcription will appear here. Click 'Start Free Browser Dictation' or upload an audio file..."
          className="mt-4 w-full flex-1 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-[#070C1D] dark:text-slate-100"
        />
      </div>
    </div>
  );
}
