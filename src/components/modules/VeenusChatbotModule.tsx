import { useEffect, useRef, useState } from 'react';
import { Bot, Loader2, RotateCcw, Send, Trash2 } from 'lucide-react';
import type { StudioChatMessage } from '../../types/studio';
import { safeFetchJson } from '../../utils/safeApi';
import { loadChatHistory, saveChatHistory } from '../../utils/studioStorage';

interface VeenusChatbotModuleProps {
  aiConfigured: boolean;
}

const STARTER_PROMPTS = [
  'Give me a step-by-step plan to launch a local bakery website.',
  'How can I write clearer headlines for an online portfolio?',
  'Help me brainstorm 3 digital products and pricing tiers.',
  'Explain how to make a landing page feel trustworthy for new visitors.',
];

export function VeenusChatbotModule({ aiConfigured }: VeenusChatbotModuleProps) {
  const [messages, setMessages] = useState<StudioChatMessage[]>(() => loadChatHistory());
  const [input, setInput] = useState('');
  const [systemContext, setSystemContext] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    saveChatHistory(messages);
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const buildBrowserFallbackReply = (question: string): string => {
    const lower = question.toLowerCase();
    const ctxLine = systemContext.trim()
      ? `\n\nProject context noted: "${systemContext.trim().slice(0, 140)}"`
      : '';
    if (lower.includes('headline') || lower.includes('copy') || lower.includes('portfolio')) {
      return `Here is a quick 4-step headline framework from Veenus:${ctxLine}\n\n1. State who you help and the clear outcome in 8–10 words.\n2. Follow with a 1-sentence plain-English subheadline.\n3. Add 1 measurable proof metric (years, projects, or turnaround time).\n4. Pair with a specific CTA button like "See Case Studies" or "Get Started".`;
    }
    if (lower.includes('product') || lower.includes('pricing') || lower.includes('tier')) {
      return `Here are 3 clean pricing tier options:${ctxLine}\n\n1. Starter ($19–$29): Core template or single guide.\n2. Pro ($49–$79): Complete bundle + customizable presets.\n3. Studio ($129+): Full toolkit + setup consultation.`;
    }
    return `Here is a step-by-step plan from Veenus (local mode):${ctxLine}\n\n1. Define the main goal for "${question.slice(0, 80)}".\n2. Generate your layout in the Website Builder tab and customize text directly in the preview.\n3. Export standalone HTML or ZIP anytime with zero billing.`;
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isLoading) return;

    setError(null);
    const userMsg: StudioChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setIsLoading(true);

    try {
      const result = await safeFetchJson<{ reply?: string; error?: string }>('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        timeoutMs: 13000,
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          systemContext: systemContext.trim() || undefined,
        }),
      });

      const replyText =
        result.ok && result.data?.reply
          ? result.data.reply
          : buildBrowserFallbackReply(trimmed);

      if (!result.ok) {
        setError('Live AI is busy or offline on this host — answered with Veenus built-in assistant.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now()}-ai`,
          role: 'model',
          text: replyText,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now()}-ai`,
          role: 'model',
          text: buildBrowserFallbackReply(trimmed),
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClear = () => {
    setMessages([]);
    setError(null);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Configuration & Starter Prompts */}
      <aside className="space-y-5 lg:col-span-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1228]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Bot className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Veenus Multi-Turn Chat
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Powered by gemini-4-hydrogen
              </p>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Veenus remembers earlier turns in this conversation so you can ask follow-up questions,
            refine ideas, and request step-by-step instructions.
          </p>

          <div className="mt-4">
            <label
              htmlFor="veenus-context-input"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Project Context (optional)
            </label>
            <textarea
              id="veenus-context-input"
              rows={3}
              value={systemContext}
              onChange={(e) => setSystemContext(e.target.value)}
              placeholder="e.g. I am launching an online yoga studio for busy parents."
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
            />
          </div>

          {!aiConfigured && (
            <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/35 dark:bg-amber-950/30 dark:text-amber-200">
              GEMINI_API_KEY is not configured in Settings &gt; Secrets. Add a free Gemini key to
              run live multi-turn chat.
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1228]">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Starter Questions
          </h3>
          <div className="mt-3 space-y-2">
            {STARTER_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={isLoading}
                onClick={() => void sendMessage(q)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs text-slate-700 transition-colors hover:border-indigo-400 hover:text-indigo-700 dark:border-slate-800 dark:bg-[#070C1D] dark:text-slate-300 dark:hover:border-indigo-500/50 dark:hover:text-white cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Conversation Stream */}
      <div className="flex h-[620px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white lg:col-span-8 dark:border-slate-800 dark:bg-[#0B1228]">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Conversation History
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {messages.length} {messages.length === 1 ? 'message' : 'messages'} saved locally
            </p>
          </div>
          <div className="flex items-center gap-2">
            {messages.length > 0 && messages[messages.length - 1].role === 'user' && !isLoading && (
              <button
                type="button"
                onClick={() => void sendMessage('Please continue.')}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </button>
            )}
            <button
              type="button"
              onClick={handleClear}
              disabled={messages.length === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear Chat
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/70 p-5 dark:bg-[#070C1D]">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <Bot className="h-10 w-10 text-indigo-500/70" aria-hidden="true" />
              <h4 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-white">
                Start a conversation with Veenus
              </h4>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Ask for website copy, feature breakdowns, marketing ideas, or step-by-step build
                guidance. Veenus remembers the context across turns.
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <span className="mb-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {msg.role === 'user' ? 'You' : 'Veenus AI'}
                </span>
                <div
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-800 dark:border-slate-800 dark:bg-[#0F1733] dark:text-slate-100'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))
          )}

          {isLoading && (
            <div className="flex items-center gap-2 text-xs font-medium text-indigo-600 dark:text-indigo-300">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Veenus is writing a step-by-step response...</span>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {error && (
          <div
            role="alert"
            className="border-t border-amber-300 bg-amber-50 px-5 py-2.5 text-xs text-amber-900 dark:border-amber-500/35 dark:bg-amber-950/40 dark:text-amber-200"
          >
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="flex items-center gap-2.5 border-t border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-[#0B1228]"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Veenus anything or follow up on the previous step..."
            className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-500 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
