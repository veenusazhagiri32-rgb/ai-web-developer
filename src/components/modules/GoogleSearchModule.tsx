import { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  Newspaper,
  Search,
  Sparkles,
} from 'lucide-react';
import type { SearchHistoryEntry, SearchSource } from '../../types/studio';
import { safeFetchJson } from '../../utils/safeApi';
import { loadSearchHistory, saveSearchHistory } from '../../utils/studioStorage';

interface GoogleSearchModuleProps {
  aiConfigured: boolean;
}

const SAMPLE_SEARCHES: Array<{ label: string; mode: 'general' | 'news' | 'facts'; query: string }> = [
  {
    label: 'Recent AI Web Standards',
    mode: 'news',
    query: 'What are the latest updates in WebGPU and browser 3D graphics support?',
  },
  {
    label: 'Fact Verification',
    mode: 'facts',
    query: 'Verify the current Core Web Vitals INP threshold recommended by Google.',
  },
  {
    label: 'Industry Overview',
    mode: 'general',
    query: 'Best accessibility practices for responsive mobile-first web forms.',
  },
];

export function GoogleSearchModule({ aiConfigured }: GoogleSearchModuleProps) {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<'general' | 'news' | 'facts'>('general');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentResult, setCurrentResult] = useState<SearchHistoryEntry | null>(null);
  const [history, setHistory] = useState<SearchHistoryEntry[]>(() => loadSearchHistory());

  const fetchBrowserWikipediaFallback = async (
    q: string
  ): Promise<{ answer: string; sources: SearchSource[] }> => {
    const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      q
    )}&utf8=&format=json&srlimit=5&origin=*`;
    const res = await safeFetchJson<{
      query?: { search?: Array<{ title?: string; snippet?: string }> };
    }>(wikiUrl, { timeoutMs: 8000 });
    const hits = res.data?.query?.search ?? [];
    const strip = (s: string) =>
      s
        .replace(/<[^>]+>/g, '')
        .replace(/&quot;/g, '"')
        .replace(/&#0?39;/g, "'")
        .replace(/&amp;/g, '&');

    const sources: SearchSource[] = hits
      .filter((h) => Boolean(h.title))
      .map((h) => ({
        title: `${h.title} — Wikipedia`,
        uri: `https://en.wikipedia.org/wiki/${encodeURIComponent((h.title || '').replace(/ /g, '_'))}`,
      }));

    const answer =
      hits.length > 0
        ? `Public Wikipedia reference results for "${q}":\n\n${hits
            .map((h, i) => `[${i + 1}] ${h.title}\n${strip(h.snippet || '')}`)
            .join('\n\n')}`
        : `No matching Wikipedia references were found for "${q}". Try shorter keywords.`;

    return { answer, sources };
  };

  const runSearch = async (overrideQuery?: string, overrideMode?: 'general' | 'news' | 'facts') => {
    const activeQuery = (overrideQuery ?? query).trim();
    const activeMode = overrideMode ?? mode;
    if (!activeQuery || isLoading) return;

    if (overrideQuery) setQuery(overrideQuery);
    if (overrideMode) setMode(overrideMode);

    setError(null);
    setIsLoading(true);

    try {
      const res = await safeFetchJson<{
        answer?: string;
        sources?: SearchSource[];
        webSearchQueries?: string[];
        error?: string;
      }>('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        timeoutMs: 12000,
        body: JSON.stringify({ query: activeQuery, mode: activeMode }),
      });

      let answer = res.ok ? res.data?.answer : undefined;
      let sources = res.ok ? (res.data?.sources ?? []) : [];
      const webSearchQueries = res.ok ? (res.data?.webSearchQueries ?? [activeQuery]) : [activeQuery];

      if (!answer) {
        const fallback = await fetchBrowserWikipediaFallback(activeQuery);
        answer = fallback.answer;
        sources = fallback.sources;
      }

      const entry: SearchHistoryEntry = {
        id: `search-${Date.now()}`,
        query: activeQuery,
        mode: activeMode,
        answer,
        sources,
        webSearchQueries,
        createdAt: new Date().toISOString(),
      };

      setCurrentResult(entry);
      const nextHistory = [entry, ...history].slice(0, 15);
      setHistory(nextHistory);
      saveSearchHistory(nextHistory);
    } catch {
      setError('Could not complete web lookup right now. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search Bar & Mode Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#0B1228]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Free Web Search &amp; Fact Verification
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Separates synthesized summaries from clickable Wikipedia &amp; DuckDuckGo public source links.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Search focus mode"
            className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-[#070C1D]"
          >
            {(
              [
                { id: 'general', label: 'General', icon: Globe },
                { id: 'news', label: 'Current Events', icon: Newspaper },
                { id: 'facts', label: 'Fact Verification', icon: CheckCircle2 },
              ] as const
            ).map((m) => {
              const Icon = m.icon;
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMode(m.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runSearch();
          }}
          className="mt-4 flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask a current events question, verify a statistic, or research a topic..."
            className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
          />
          <button
            type="submit"
            disabled={isLoading || !query.trim()}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-500 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Searching Web...</span>
              </>
            ) : (
              <>
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>Search &amp; Verify</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap gap-2">
          {SAMPLE_SEARCHES.map((s) => (
            <button
              key={s.label}
              type="button"
              disabled={isLoading}
              onClick={() => void runSearch(s.query, s.mode)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 hover:border-indigo-400 hover:text-indigo-700 dark:border-slate-800 dark:bg-[#070C1D] dark:text-slate-300 dark:hover:text-white cursor-pointer"
            >
              {s.label}
            </button>
          ))}
        </div>

        {!aiConfigured && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-950/30 dark:text-emerald-200">
            Free Public Reference Mode active (Wikipedia + DuckDuckGo). Works cleanly with zero API keys or billing.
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

      {/* Results Split: AI Synthesis vs Verified Source Links */}
      {currentResult && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Panel 1: Clearly Labeled AI Synthesis */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#0B1228]">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Synthesized Answer (Grounded in Free Public Sources)</span>
            </div>
            <h3 className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-white">
              {currentResult.query}
            </h3>
            <div className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {currentResult.answer}
            </div>

            {currentResult.webSearchQueries.length > 0 && (
              <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Reference Queries Executed
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {currentResult.webSearchQueries.map((sq) => (
                    <span
                      key={sq}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 dark:border-slate-800 dark:bg-[#070C1D] dark:text-slate-300"
                    >
                      {sq}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Panel 2: Verified Source Citations */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-6 lg:col-span-5 dark:border-emerald-500/30 dark:bg-[#091822]">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Verified Web Sources &amp; Citations ({currentResult.sources.length})</span>
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Inspect the primary web sources retrieved during grounding.
            </p>

            <div className="mt-4 space-y-2.5">
              {currentResult.sources.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No external source links were returned for this query.
                </p>
              ) : (
                currentResult.sources.map((src, idx) => (
                  <a
                    key={src.uri}
                    href={src.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 transition-colors hover:border-emerald-500 dark:border-slate-800 dark:bg-[#0B1228] dark:hover:border-emerald-400/60"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-white">
                        {idx + 1}. {src.title}
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {src.uri}
                      </div>
                    </div>
                    <ExternalLink
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-300"
                      aria-hidden="true"
                    />
                  </a>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Recent Search History */}
      {history.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1228]">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Recent Grounded Searches
          </h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {history.slice(0, 6).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setCurrentResult(item)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-left text-xs text-slate-700 hover:border-indigo-400 dark:border-slate-800 dark:bg-[#070C1D] dark:text-slate-300 cursor-pointer"
              >
                {item.query.length > 54 ? `${item.query.slice(0, 54)}...` : item.query}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
