import { useState, useId } from 'react';
import {
  Code2,
  Copy,
  Download,
  ExternalLink,
  Laptop,
  Loader2,
  Maximize2,
  Minimize2,
  RefreshCw,
  Send,
  Smartphone,
  Sparkles,
  Tablet,
  Check,
  Palette,
  Layers,
} from 'lucide-react';

export type HtmlSite = { html: string; styleId: string; styleName: string };

export async function generateHtmlSite(
  prompt: string,
  category = 'Portfolio',
  styleId?: string,
  refinement?: string,
  previousHtml?: string
): Promise<HtmlSite> {
  const res = await fetch('/api/generate-website-html', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, category, styleId, refinement, previousHtml }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Generation failed');
  return data as HtmlSite;
}

export function downloadHtml(html: string, filename = 'website.html') {
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const DESIGN_STYLES = [
  { id: 'cinematic-dark', name: 'Cinematic Dark', desc: 'Video-feel motion & dark atmosphere' },
  { id: 'editorial-light', name: 'Editorial Light', desc: 'Serif headlines & paper-like typography' },
  { id: 'bento-grid', name: 'Bento Grid', desc: 'Asymmetric hierarchy tiles with soft tints' },
  { id: 'brutalist-bold', name: 'Brutalist Bold', desc: 'Loud type, offset borders & high contrast' },
  { id: 'parallax-depth', name: 'Parallax Depth', desc: 'Multi-plane GSAP scroll & 3D tilt cards' },
  { id: 'split-scroll', name: 'Split Scroll', desc: 'Sticky profile rail & kinetic typography' },
];

const PRESET_PROMPTS = [
  {
    category: 'Motion Design Studio',
    text: 'A motion-first creative studio showcasing high-end interactive websites, brand identities, and 3D spatial experiences with smooth kinetic typography and bento showcase grids.',
  },
  {
    category: 'Modern SaaS Platform',
    text: 'Real-time collaborative analytics workspace with dynamic latency metrics, interactive code tabs, and bento feature cards.',
  },
  {
    category: 'Creative Portfolio',
    text: 'Portfolio for a UI/UX designer from Chennai who loves motion design, micro-interactions, and 3D spatial interfaces.',
  },
  {
    category: 'Digital Product Agency',
    text: 'Avant-garde creative agency showcasing award-winning brand identities, bespoke typography, and interactive client reels.',
  },
];

export function HtmlSiteBuilder() {
  const [prompt, setPrompt] = useState('');
  const [category, setCategory] = useState('Portfolio');
  const [selectedStyleId, setSelectedStyleId] = useState<string>('auto');
  const [refinementText, setRefinementText] = useState('');
  const [site, setSite] = useState<HtmlSite | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const iframeKey = useId();

  const run = async (overrideStyleId?: string, isRefine = false) => {
    if (!prompt.trim() && !isRefine) return;
    setLoading(true);
    setError('');

    const targetStyle =
      overrideStyleId !== undefined
        ? overrideStyleId
        : selectedStyleId === 'auto'
          ? undefined
          : selectedStyleId;

    try {
      if (isRefine && site) {
        const updated = await generateHtmlSite(
          prompt,
          category,
          site.styleId,
          refinementText.trim(),
          site.html
        );
        setSite(updated);
        setRefinementText('');
      } else {
        const generated = await generateHtmlSite(prompt, category, targetStyle);
        setSite(generated);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong while generating website.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCode = async () => {
    if (!site?.html) return;
    try {
      await navigator.clipboard.writeText(site.html);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleOpenNewTab = () => {
    if (!site?.html) return;
    const blob = new Blob([site.html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  };

  const viewportWidthClass = {
    desktop: 'w-full',
    tablet: 'w-[768px]',
    mobile: 'w-[375px]',
  }[previewViewport];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-neutral-800 bg-[#070709] p-6 shadow-2xl relative overflow-hidden">
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 h-64 w-64 rounded-full bg-[#FF073A]/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/30 border border-cyan-500/30 text-cyan-400">
                <Code2 className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-black tracking-tight text-white flex items-center gap-2">
                  <span>Standalone HTML Engine</span>
                  <span className="rounded-full bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-bold text-cyan-400 border border-cyan-500/30">
                    gemini-4-hydrogen
                  </span>
                </h2>
                <p className="text-xs text-neutral-400">
                  Outputs complete single-file responsive HTML with embedded CSS, inline SVG graphics, and GSAP animations.
                </p>
              </div>
            </div>

            {site && (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-800/80 px-3 py-1.5 text-xs font-semibold text-neutral-300 border border-neutral-700">
                  <Palette className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Style: <strong className="text-white">{site.styleName}</strong></span>
                </span>
                <button
                  type="button"
                  onClick={() => run()}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-xs font-bold text-neutral-200 hover:bg-neutral-800 transition disabled:opacity-50 cursor-pointer"
                  title="Cycle to another of the 6 design directions"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>Try another style</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadHtml(site.html, `${category.toLowerCase().replace(/\s+/g, '-')}-website.html`)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-3 py-1.5 text-xs font-bold text-white shadow-lg shadow-cyan-500/20 hover:brightness-110 transition cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download HTML</span>
                </button>
              </div>
            )}
          </div>

          {/* Quick Preset Prompts */}
          <div className="space-y-1.5 pt-1">
            <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">Quick Inspirations:</span>
            <div className="flex flex-wrap gap-2">
              {PRESET_PROMPTS.map((preset) => (
                <button
                  key={preset.category}
                  type="button"
                  onClick={() => {
                    setPrompt(preset.text);
                    setCategory(preset.category);
                  }}
                  className="rounded-lg border border-neutral-800 bg-neutral-900/60 px-2.5 py-1 text-xs text-neutral-300 hover:border-cyan-500/50 hover:text-white transition cursor-pointer text-left"
                >
                  ⚡ <span className="font-semibold text-cyan-300">{preset.category}:</span> {preset.text.slice(0, 48)}...
                </button>
              ))}
            </div>
          </div>

          {/* Controls Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2">
            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-neutral-400 mb-1">
                Website Prompt / Brief:
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Example: Motion-first creative studio showcasing high-end interactive websites, fluid design systems, and 3D spatial interfaces..."
                rows={3}
                className="w-full rounded-xl border border-neutral-800 bg-neutral-950 p-3 text-sm text-white placeholder-neutral-500 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 transition resize-none"
              />
            </div>

            <div className="space-y-2">
              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1">
                  Design Direction:
                </label>
                <select
                  value={selectedStyleId}
                  onChange={(e) => setSelectedStyleId(e.target.value)}
                  className="w-full rounded-xl border border-neutral-800 bg-neutral-950 p-2.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
                >
                  <option value="auto">🎲 Random Auto-Pick (Diverse)</option>
                  {DESIGN_STYLES.map((style) => (
                    <option key={style.id} value={style.id}>
                      {style.name} ({style.desc})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-400 mb-1">
                  Category:
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-neutral-800 bg-neutral-950 p-2.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
                >
                  <option value="Creative Studio">Creative Studio</option>
                  <option value="Modern SaaS">Modern SaaS</option>
                  <option value="Portfolio">Portfolio</option>
                  <option value="Agency">Agency</option>
                  <option value="Luxury Brand">Luxury Brand</option>
                  <option value="Tech Startup">Tech Startup</option>
                  <option value="E-Commerce">E-Commerce</option>
                </select>
              </div>
            </div>
          </div>

          {/* Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-neutral-800/80">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => run()}
                disabled={loading || !prompt.trim()}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 px-6 py-2 text-sm font-bold text-white shadow-xl shadow-cyan-500/25 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Designing with Gemini...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Generate Standalone HTML</span>
                  </>
                )}
              </button>

              {site && (
                <button
                  type="button"
                  onClick={() => run()}
                  disabled={loading}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-neutral-700 bg-neutral-900 px-4 py-2 text-xs font-bold text-neutral-200 hover:bg-neutral-800 transition cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Try another style</span>
                </button>
              )}
            </div>

            {site && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-neutral-300 hover:text-white transition cursor-pointer"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Copied HTML!' : 'Copy Code'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenNewTab}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-neutral-300 hover:text-white transition cursor-pointer"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Open Fullscreen</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadHtml(site.html)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-cyan-500 transition cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download HTML</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/40 bg-red-950/40 p-4 text-xs font-medium text-red-200"
        >
          {error}
        </div>
      )}

      {/* Website Preview Container */}
      {site && (
        <div className={`space-y-3 ${isFullscreen ? 'fixed inset-0 z-50 bg-black/95 p-4 flex flex-col' : ''}`}>
          {/* Preview Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-2.5">
            <div className="flex items-center gap-3">
              <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <div className="text-xs font-medium text-neutral-300">
                Direction: <strong className="text-cyan-400">{site.styleName}</strong>
              </div>
              <span className="text-neutral-600">|</span>
              <div className="text-xs text-neutral-400">
                Sandboxed Preview · Scripts Active (GSAP + Inline SVG)
              </div>
            </div>

            {/* Viewport Toggles */}
            <div className="flex items-center gap-2">
              <div className="flex items-center rounded-lg border border-neutral-800 bg-neutral-900/90 p-0.5">
                <button
                  type="button"
                  onClick={() => setPreviewViewport('desktop')}
                  className={`rounded-md p-1.5 text-xs transition cursor-pointer ${
                    previewViewport === 'desktop' ? 'bg-cyan-500 text-white' : 'text-neutral-400 hover:text-white'
                  }`}
                  title="Desktop View"
                >
                  <Laptop className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewViewport('tablet')}
                  className={`rounded-md p-1.5 text-xs transition cursor-pointer ${
                    previewViewport === 'tablet' ? 'bg-cyan-500 text-white' : 'text-neutral-400 hover:text-white'
                  }`}
                  title="Tablet View (768px)"
                >
                  <Tablet className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewViewport('mobile')}
                  className={`rounded-md p-1.5 text-xs transition cursor-pointer ${
                    previewViewport === 'mobile' ? 'bg-cyan-500 text-white' : 'text-neutral-400 hover:text-white'
                  }`}
                  title="Mobile View (375px)"
                >
                  <Smartphone className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsFullscreen(!isFullscreen)}
                className="rounded-lg border border-neutral-800 bg-neutral-900 p-2 text-neutral-400 hover:text-white transition cursor-pointer"
                title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              >
                {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Iframe Preview */}
          <div className={`flex justify-center rounded-2xl border border-neutral-800 bg-[#0a0a0e] p-2 overflow-hidden shadow-2xl ${isFullscreen ? 'flex-1' : ''}`}>
            {/* sandbox="allow-scripts" : GSAP/animations work, but the page can't touch your app */}
            <iframe
              key={iframeKey + site.styleId}
              title="Website preview"
              srcDoc={site.html}
              sandbox="allow-scripts"
              className={`rounded-xl border border-neutral-800/80 bg-white transition-all duration-300 ${viewportWidthClass} ${
                isFullscreen ? 'h-full' : 'h-[78vh]'
              }`}
            />
          </div>

          {/* Refine / Iterate on the generated HTML */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-950 p-4">
            <label className="block text-xs font-semibold text-neutral-300 mb-2">
              Refine this website with AI instructions:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={refinementText}
                onChange={(e) => setRefinementText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && refinementText.trim() && !loading) {
                    run(site.styleId, true);
                  }
                }}
                placeholder="e.g., 'Add a sleek pricing table for track-day supercar rentals', 'Change the accent to neon red', 'Add a video reel section'..."
                className="flex-1 rounded-xl border border-neutral-800 bg-neutral-900 px-3.5 py-2 text-xs text-white placeholder-neutral-500 focus:border-cyan-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => run(site.styleId, true)}
                disabled={loading || !refinementText.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 px-4 py-2 text-xs font-bold text-white hover:bg-cyan-500 transition disabled:opacity-50 cursor-pointer"
              >
                {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                <span>Apply Refinement</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
