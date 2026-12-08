import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Loader2,
  Mic,
  Send,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { WEBSITE_CATEGORIES } from '../data/starterTemplates';
import type { ViewportMode, WebsiteCategory } from '../types/website';
import { safeFetchJson } from '../utils/safeApi';

export interface VeenusAction {
  type:
    | 'none'
    | 'generate_website'
    | 'set_category'
    | 'load_sample'
    | 'set_viewport'
    | 'set_dark_preview'
    | 'toggle_inline_edit';
  category?: WebsiteCategory;
  prompt?: string;
  viewport?: ViewportMode;
  darkPreview?: boolean;
}

interface VeenusMessage {
  id: string;
  sender: 'user' | 'veenus';
  text: string;
  actionSummary?: string;
}

interface VeenusVoiceAssistantProps {
  currentCategory: WebsiteCategory;
  hasSite: boolean;
  currentBrandName?: string;
  aiConfigured: boolean | null;
  onExecuteAction: (action: VeenusAction) => string | void;
}

interface BrowserSpeechRecognitionEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

const QUICK_COMMANDS = [
  'Build a motion-first creative studio website',
  'Build a modern SaaS analytics landing page',
  'Preview Portfolio sample',
  'Switch to mobile view',
  'Turn on text editing',
];

function detectCategoryFromText(text: string): WebsiteCategory | undefined {
  const lower = text.toLowerCase();
  if (lower.includes('studio') || lower.includes('motion') || lower.includes('kinetic') || lower.includes('interactive')) {
    return 'Creative Studio';
  }
  if (lower.includes('saas') || lower.includes('software') || lower.includes('platform') || lower.includes('api')) {
    return 'Modern SaaS';
  }
  if (lower.includes('agency')) {
    return 'Agency';
  }
  if (lower.includes('e-commerce') || lower.includes('ecommerce') || lower.includes('shop') || lower.includes('store')) {
    return 'E-commerce';
  }
  if (lower.includes('portfolio')) return 'Portfolio';
  if (lower.includes('education') || lower.includes('course') || lower.includes('school') || lower.includes('academy')) {
    return 'Education';
  }
  if (lower.includes('blog') || lower.includes('journal') || lower.includes('newsletter')) {
    return 'Blog';
  }
  if (lower.includes('business')) return 'Business';
  return undefined;
}

function runBuiltInVeenusParser(
  input: string,
  currentCategory: WebsiteCategory,
  hasSite: boolean
): { reply: string; action: VeenusAction } {
  const lower = input.toLowerCase().trim();
  const matchedCat = detectCategoryFromText(lower);

  if (lower.includes('mobile view') || lower.includes('phone view') || lower.includes('switch to mobile')) {
    return {
      reply: hasSite
        ? 'Done! Switching your website preview to mobile phone view now.'
        : 'Generate or pick a sample website first, and I will switch it to mobile view.',
      action: hasSite ? { type: 'set_viewport', viewport: 'mobile' } : { type: 'none' },
    };
  }

  if (lower.includes('tablet view') || lower.includes('switch to tablet')) {
    return {
      reply: hasSite
        ? 'Switching your website preview to tablet size.'
        : 'Load a website preview first so I can show the tablet size.',
      action: hasSite ? { type: 'set_viewport', viewport: 'tablet' } : { type: 'none' },
    };
  }

  if (lower.includes('desktop view') || lower.includes('switch to desktop')) {
    return {
      reply: hasSite
        ? 'Switching your website preview back to full desktop view.'
        : 'Load a website preview first so I can show the desktop view.',
      action: hasSite ? { type: 'set_viewport', viewport: 'desktop' } : { type: 'none' },
    };
  }

  if (lower.includes('light mode') || lower.includes('light theme') || lower.includes('light background')) {
    return {
      reply: hasSite
        ? 'Switching the preview background to crisp light mode.'
        : 'Generate a website first, then I can switch the preview background for you.',
      action: hasSite ? { type: 'set_dark_preview', darkPreview: false } : { type: 'none' },
    };
  }

  if (lower.includes('dark mode') || lower.includes('dark theme') || lower.includes('dark navy')) {
    return {
      reply: hasSite
        ? 'Switching the preview background to dark navy.'
        : 'Generate a website first, then I can switch the preview background for you.',
      action: hasSite ? { type: 'set_dark_preview', darkPreview: true } : { type: 'none' },
    };
  }

  if (lower.includes('edit text') || lower.includes('text editing') || lower.includes('inline edit')) {
    return {
      reply: hasSite
        ? 'Toggling Click Text to Edit mode so you can click directly on any text in the preview.'
        : 'First generate a website or open a sample, then you can edit any text directly.',
      action: hasSite ? { type: 'toggle_inline_edit' } : { type: 'none' },
    };
  }

  if ((lower.includes('sample') || lower.includes('template') || lower.includes('preview')) && matchedCat) {
    return {
      reply: `Loading the ${matchedCat} starter preview for you now.`,
      action: { type: 'load_sample', category: matchedCat },
    };
  }

  if (
    lower.includes('build') ||
    lower.includes('create') ||
    lower.includes('make') ||
    lower.includes('generate') ||
    lower.includes('website')
  ) {
    const targetCategory = matchedCat || currentCategory;
    return {
      reply: `I'm Veenus! Building your ${targetCategory} website preview from your description right now.`,
      action: {
        type: 'generate_website',
        category: targetCategory,
        prompt: input,
      },
    };
  }

  if (matchedCat) {
    return {
      reply: `Selected the ${matchedCat} category for you. Tell me what your website is about whenever you're ready!`,
      action: { type: 'set_category', category: matchedCat },
    };
  }

  if (lower.includes('export') || lower.includes('download') || lower.includes('save')) {
    return {
      reply:
        'To save your finished website, click Export HTML or Download Package (.zip) in the preview toolbar, then open index.html in any browser.',
      action: { type: 'none' },
    };
  }

  return {
    reply:
      "Hi, I'm Veenus! Try saying something like 'Build a bakery website', 'Preview Portfolio sample', or 'Switch to mobile view'.",
    action: { type: 'none' },
  };
}

export function VeenusVoiceAssistant({
  currentCategory,
  hasSite,
  currentBrandName,
  aiConfigured,
  onExecuteAction,
}: VeenusVoiceAssistantProps) {
  const [open, setOpen] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const [messages, setMessages] = useState<VeenusMessage[]>([
    {
      id: 'veenus-welcome',
      sender: 'veenus',
      text: "Hi! I'm Veenus, your voice assistant. Tap the microphone or type what website you want to build.",
    },
  ]);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const stopAllAudio = () => {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const speakBrowserFallback = (text: string) => {
    if (voiceMuted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.02;
    utterance.pitch = 1.04;
    window.speechSynthesis.speak(utterance);
  };

  const playVeenusVoice = (replyText: string, audioBase64?: string | null) => {
    if (voiceMuted) return;
    stopAllAudio();

    if (audioBase64) {
      const audio = new Audio(`data:audio/wav;base64,${audioBase64}`);
      activeAudioRef.current = audio;
      audio.play().catch(() => {
        speakBrowserFallback(replyText);
      });
      return;
    }

    speakBrowserFallback(replyText);
  };

  const normalizeAction = (raw: {
    type?: string;
    category?: string;
    prompt?: string;
    viewport?: string;
    darkPreview?: boolean;
  }): VeenusAction => {
    const validCategories = WEBSITE_CATEGORIES as readonly string[];
    const category =
      raw.category && validCategories.includes(raw.category)
        ? (raw.category as WebsiteCategory)
        : undefined;
    const viewport =
      raw.viewport === 'desktop' || raw.viewport === 'tablet' || raw.viewport === 'mobile'
        ? raw.viewport
        : undefined;
    const allowedTypes: VeenusAction['type'][] = [
      'none',
      'generate_website',
      'set_category',
      'load_sample',
      'set_viewport',
      'set_dark_preview',
      'toggle_inline_edit',
    ];
    const actionType = allowedTypes.includes(raw.type as VeenusAction['type'])
      ? (raw.type as VeenusAction['type'])
      : 'none';

    return {
      type: actionType,
      category,
      prompt: raw.prompt,
      viewport,
      darkPreview: typeof raw.darkPreview === 'boolean' ? raw.darkPreview : undefined,
    };
  };

  const handleUserCommand = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isProcessing) return;

    setMicError(null);
    setInputValue('');
    const userMsg: VeenusMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsProcessing(true);

    try {
      if (aiConfigured !== false) {
        const res = await safeFetchJson<{
          reply?: string;
          action?: {
            type?: string;
            category?: string;
            prompt?: string;
            viewport?: string;
            darkPreview?: boolean;
          };
          audioBase64?: string | null;
          code?: string;
          error?: string;
        }>('/api/veenus-assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          timeoutMs: 12000,
          body: JSON.stringify({
            message: trimmed,
            currentCategory,
            hasSite,
            currentBrandName,
            voiceEnabled: !voiceMuted,
          }),
        });

        const data = res.data;
        if (res.ok && data?.reply) {
          const action = normalizeAction(data.action || {});
          const actionSummary = onExecuteAction(action) || undefined;
          setMessages((prev) => [
            ...prev,
            {
              id: `veenus-${Date.now()}`,
              sender: 'veenus',
              text: data.reply!,
              actionSummary,
            },
          ]);
          playVeenusVoice(data.reply, data.audioBase64);
          return;
        }
      }

      // Built-in local command mode when GEMINI_API_KEY is not configured
      const localResult = runBuiltInVeenusParser(trimmed, currentCategory, hasSite);
      const actionSummary = onExecuteAction(localResult.action) || undefined;
      setMessages((prev) => [
        ...prev,
        {
          id: `veenus-${Date.now()}`,
          sender: 'veenus',
          text: localResult.reply,
          actionSummary,
        },
      ]);
      speakBrowserFallback(localResult.reply);
    } catch {
      const localResult = runBuiltInVeenusParser(trimmed, currentCategory, hasSite);
      const actionSummary = onExecuteAction(localResult.action) || undefined;
      setMessages((prev) => [
        ...prev,
        {
          id: `veenus-${Date.now()}`,
          sender: 'veenus',
          text: localResult.reply,
          actionSummary,
        },
      ]);
      speakBrowserFallback(localResult.reply);
    } finally {
      setIsProcessing(false);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsListening(false);
  };

  const startListening = async () => {
    setMicError(null);
    stopAllAudio();

    const speechWindow = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };

    const SpeechRec = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;

    if (SpeechRec) {
      try {
        const recognition = new SpeechRec();
        recognition.lang = 'en-US';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        recognition.onresult = (event) => {
          const transcript = event.results?.[0]?.[0]?.transcript?.trim();
          setIsListening(false);
          if (transcript) {
            void handleUserCommand(transcript);
          }
        };

        recognition.onerror = () => {
          setIsListening(false);
          setMicError('Could not hear speech clearly. Please try again or type below.');
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = recognition;
        setIsListening(true);
        recognition.start();
        return;
      } catch {
        setIsListening(false);
      }
    }

    // Fallback to MediaRecorder + server Gemini audio transcription if available
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicError('Voice input is not supported in this browser. You can type your request below.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setIsListening(false);
        const audioBlob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (audioBlob.size === 0) return;

        setIsProcessing(true);
        try {
          const arrayBuffer = await audioBlob.arrayBuffer();
          const bytes = new Uint8Array(arrayBuffer);
          let binary = '';
          for (let i = 0; i < bytes.length; i += 1) {
            binary += String.fromCharCode(bytes[i]);
          }
          const base64 = btoa(binary);

          const res = await safeFetchJson<{ transcript?: string; error?: string }>(
            '/api/transcribe-audio',
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              timeoutMs: 16000,
              body: JSON.stringify({
                audioBase64: base64,
                mimeType: audioBlob.type || 'audio/webm',
              }),
            }
          );
          setIsProcessing(false);
          if (res.ok && res.data?.transcript) {
            void handleUserCommand(res.data.transcript);
          } else {
            setMicError(res.error || 'Could not transcribe audio. Try typing your request below.');
          }
        } catch {
          setIsProcessing(false);
          setMicError('Could not transcribe audio. Try typing your request below.');
        }
      };

      mediaRecorderRef.current = recorder;
      setIsListening(true);
      recorder.start();
    } catch {
      setIsListening(false);
      setMicError('Microphone permission was blocked. Please allow mic access or type below.');
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Veenus Voice Assistant"
            className="flex w-[calc(100vw-2rem)] max-w-[380px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-300/60 dark:border-slate-700/90 dark:bg-[#0B1228] dark:shadow-indigo-950/60"
          >
            {/* Assistant Header */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-[#0F1733]">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  Veenus
                </h3>
                <p className="text-xs text-indigo-600 dark:text-indigo-300">
                  Voice Assistant · BuildSmart AI
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const nextMuted = !voiceMuted;
                    setVoiceMuted(nextMuted);
                    if (nextMuted) stopAllAudio();
                  }}
                  aria-label={voiceMuted ? 'Unmute Veenus voice' : 'Mute Veenus voice'}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-950 dark:border-slate-700 dark:bg-[#0B1228] dark:text-slate-300 dark:hover:text-white cursor-pointer"
                >
                  {voiceMuted ? (
                    <VolumeX className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-indigo-600 dark:text-indigo-300" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopListening();
                    setOpen(false);
                  }}
                  aria-label="Close Veenus assistant"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-950 dark:border-slate-700 dark:bg-[#0B1228] dark:text-slate-300 dark:hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="max-h-[280px] min-h-[200px] space-y-3 overflow-y-auto bg-slate-50/70 p-4 dark:bg-[#070C1D]">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.sender === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <span className="mb-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {msg.sender === 'user' ? 'You' : 'Veenus'}
                  </span>
                  <div
                    className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-800 dark:border-slate-800 dark:bg-[#0F1733] dark:text-slate-100'
                    }`}
                  >
                    <p>{msg.text}</p>
                    {msg.actionSummary && (
                      <p className="mt-1.5 text-[11px] font-medium text-indigo-600 dark:text-indigo-300">
                        {msg.actionSummary}
                      </p>
                    )}
                  </div>
                </div>
              ))}
              {isProcessing && (
                <div className="flex items-center gap-2 text-xs text-indigo-600 dark:text-indigo-300">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Veenus is thinking...</span>
                </div>
              )}
              <div ref={scrollEndRef} />
            </div>

            {/* Quick Voice Suggestions */}
            <div className="border-t border-slate-200 bg-white px-3 py-2.5 dark:border-slate-800 dark:bg-[#0B1228]">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_COMMANDS.map((cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    disabled={isProcessing}
                    onClick={() => void handleUserCommand(cmd)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-700 hover:border-indigo-400 hover:text-indigo-700 dark:border-slate-800 dark:bg-[#0F1733] dark:text-slate-300 dark:hover:border-indigo-400/60 dark:hover:text-white cursor-pointer"
                  >
                    {cmd}
                  </button>
                ))}
              </div>
            </div>

            {/* Mic Error */}
            {micError && (
              <div className="border-t border-amber-300 bg-amber-50 px-3.5 py-2 text-[11px] text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200">
                {micError}
              </div>
            )}

            {/* Voice & Text Controls */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleUserCommand(inputValue);
              }}
              className="flex items-center gap-2 border-t border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-[#0F1733]"
            >
              <button
                type="button"
                onClick={() => (isListening ? stopListening() : void startListening())}
                disabled={isProcessing}
                aria-label={isListening ? 'Stop listening' : 'Speak to Veenus'}
                className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                  isListening
                    ? 'bg-rose-600 text-white hover:bg-rose-500'
                    : 'bg-indigo-600 text-white hover:bg-indigo-500'
                }`}
              >
                {isListening ? (
                  <Square className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Mic className="h-4 w-4" aria-hidden="true" />
                )}
              </button>

              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={isListening ? 'Listening...' : 'Speak or type to Veenus...'}
                className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
              />

              <button
                type="submit"
                disabled={isProcessing || !inputValue.trim()}
                aria-label="Send message to Veenus"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:border-indigo-500 hover:text-indigo-700 disabled:opacity-40 dark:border-slate-700 dark:bg-[#101A3B] dark:text-slate-200 dark:hover:border-indigo-400 dark:hover:text-white cursor-pointer"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Compact Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="relative inline-flex h-12 items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 px-4 text-xs font-semibold text-white shadow-2xl shadow-indigo-950/70 transition-transform duration-150 hover:brightness-110 active:scale-[0.98] whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
      >
        <span className="absolute -inset-0.5 rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 opacity-75 blur-xs animate-pulse pointer-events-none" />
        <Mic className="relative z-10 h-4 w-4" aria-hidden="true" />
        <span className="relative z-10">{open ? 'Hide Veenus' : 'Ask Veenus'}</span>
      </button>
    </div>
  );
}
