import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Search,
  Share2,
  Image as ImageIcon,
  Check,
  Copy,
  Sparkles,
  ExternalLink,
  Code2,
  Globe,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  Sliders,
} from 'lucide-react';
import type { GeneratedWebsiteData, WebsiteSeoConfig } from '../types/website';
import {
  calculateSeoHealthScore,
  getDefaultSeoConfig,
  generateSeoHeadTagsHtml,
  generateSeoStructuredDataJsonLd,
  resolveSiteSeo,
} from '../utils/seoUtils';

interface SeoMetadataEditorModalProps {
  site: GeneratedWebsiteData;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedSeo: WebsiteSeoConfig) => void;
  onExportHtml?: () => void;
  onExportZip?: () => void;
}

export function SeoMetadataEditorModal({
  site,
  isOpen,
  onClose,
  onSave,
  onExportHtml,
  onExportZip,
}: SeoMetadataEditorModalProps) {
  const [activeTab, setActiveTab] = useState<'meta' | 'social' | 'preview' | 'code'>('meta');
  const [seo, setSeo] = useState<WebsiteSeoConfig>(() => resolveSiteSeo(site));
  const [syncWithMeta, setSyncWithMeta] = useState(true);
  const [keywordInput, setKeywordInput] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Sync state whenever modal opens or site changes
  useEffect(() => {
    if (isOpen) {
      setSeo(resolveSiteSeo(site));
      setSaveSuccess(false);
    }
  }, [isOpen, site]);

  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const health = calculateSeoHealthScore(seo);

  const handleTitleChange = (val: string) => {
    setSeo((prev) => ({
      ...prev,
      metaTitle: val,
      ogTitle: syncWithMeta ? val : prev.ogTitle,
    }));
  };

  const handleDescChange = (val: string) => {
    setSeo((prev) => ({
      ...prev,
      metaDescription: val,
      ogDescription: syncWithMeta ? val : prev.ogDescription,
    }));
  };

  const handleAddKeyword = () => {
    const trimmed = keywordInput.trim().toLowerCase();
    if (trimmed && !(seo.keywords || []).includes(trimmed)) {
      setSeo((prev) => ({
        ...prev,
        keywords: [...(prev.keywords || []), trimmed],
      }));
      setKeywordInput('');
    }
  };

  const handleRemoveKeyword = (keywordToRemove: string) => {
    setSeo((prev) => ({
      ...prev,
      keywords: (prev.keywords || []).filter((k) => k !== keywordToRemove),
    }));
  };

  const handleAutoFillFromSite = () => {
    const auto = getDefaultSeoConfig(site);
    setSeo(auto);
  };

  const handleSave = () => {
    onSave(seo);
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      onClose();
    }, 600);
  };

  const handleCopyCode = async () => {
    const headTags = generateSeoHeadTagsHtml(site, seo);
    try {
      await navigator.clipboard.writeText(headTags);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore
    }
  };

  // Image presets available from the site
  const imagePresets = [
    { label: 'Hero Image', url: site.heroImageUrl },
    { label: 'Secondary Banner', url: site.secondaryImageUrl },
    { label: 'Cockpit View', url: site.cockpitImageUrl },
    {
      label: 'Digital Studio Preset',
      url: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80',
    },
    {
      label: 'Editorial Luxury Preset',
      url: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80',
    },
  ].filter((p): p is { label: string; url: string } => Boolean(p.url && p.url.trim().length > 5));

  const titleLength = (seo.metaTitle || '').length;
  const descLength = (seo.metaDescription || '').length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="seo-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-black/75 backdrop-blur-md"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="relative flex flex-col w-full max-w-4xl max-h-[92vh] rounded-3xl border border-slate-700/80 bg-[#0B0F1E] text-slate-100 shadow-2xl overflow-hidden"
      >
        {/* Top Header Bar */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#0E1428] px-6 py-4.5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600/20 border border-indigo-500/40 text-indigo-400">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="seo-modal-title" className="font-display text-lg font-bold text-white">
                  SEO &amp; OpenGraph Metadata Editor
                </h2>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-mono font-bold ${
                    health.status === 'excellent'
                      ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800/80'
                      : health.status === 'good'
                        ? 'bg-amber-950/80 text-amber-400 border border-amber-800/80'
                        : 'bg-rose-950/80 text-rose-400 border border-rose-800/80'
                  }`}
                >
                  Score: {health.score}/100
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Tailor page title, search description, and OpenGraph social share cards before exporting
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close SEO Editor"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-800/60 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* SEO Health Strip */}
        <div className="border-b border-slate-800/80 bg-[#080C1A] px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-4 text-slate-300">
            <span className="font-semibold text-slate-400">Health Checks:</span>
            {health.checks.slice(0, 3).map((check) => (
              <span key={check.id} className="flex items-center gap-1.5 font-mono text-[11px]">
                {check.passed ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <AlertCircle className="h-3.5 w-3.5 text-amber-400" />
                )}
                <span className={check.passed ? 'text-slate-300' : 'text-amber-300'}>
                  {check.label}
                </span>
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={handleAutoFillFromSite}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-950/40 px-3 py-1 text-[11px] font-semibold text-indigo-300 hover:bg-indigo-900/60 hover:text-white transition-colors cursor-pointer"
          >
            <Sparkles className="h-3 w-3" />
            <span>Auto-Generate from Site</span>
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-800 bg-[#090E22] px-6">
          {[
            { id: 'meta', label: 'Search & Title', icon: Search },
            { id: 'social', label: 'Social & OpenGraph', icon: Share2 },
            { id: 'preview', label: 'Live Card Previews', icon: Eye },
            { id: 'code', label: 'Structured Data & Code', icon: Code2 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`relative flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'border-indigo-500 text-white bg-indigo-950/20'
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/30'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? 'text-indigo-400' : 'text-slate-500'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 1: Search & Meta */}
          {activeTab === 'meta' && (
            <div className="space-y-5">
              {/* Page Title */}
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="seo-meta-title" className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Page Title (`&lt;title&gt;` &amp; `og:title`)
                  </label>
                  <span
                    className={`font-mono text-xs font-semibold ${
                      titleLength >= 30 && titleLength <= 60
                        ? 'text-emerald-400'
                        : titleLength > 60
                          ? 'text-amber-400'
                          : 'text-slate-500'
                    }`}
                  >
                    {titleLength}/60 characters {titleLength >= 30 && titleLength <= 60 && '✓ Optimal'}
                  </span>
                </div>
                <input
                  id="seo-meta-title"
                  type="text"
                  value={seo.metaTitle}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="e.g. KINETIC STUDIO — Motion-First Digital Design & Interactive Systems"
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#080D1D] px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <p className="mt-1 text-[11px] text-slate-400">
                  Ideal length is 30–60 characters. Appears as the headline link in search results and social cards.
                </p>
              </div>

              {/* Meta Description */}
              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="seo-meta-desc" className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Meta Description (`&lt;meta name=&quot;description&quot;&gt;`)
                  </label>
                  <span
                    className={`font-mono text-xs font-semibold ${
                      descLength >= 120 && descLength <= 160
                        ? 'text-emerald-400'
                        : descLength > 160
                          ? 'text-amber-400'
                          : 'text-slate-500'
                    }`}
                  >
                    {descLength}/160 characters {descLength >= 120 && descLength <= 160 && '✓ Optimal'}
                  </span>
                </div>
                <textarea
                  id="seo-meta-desc"
                  rows={3}
                  value={seo.metaDescription}
                  onChange={(e) => handleDescChange(e.target.value)}
                  placeholder="e.g. Explore award-winning interactive websites, kinetic design systems, and 3D spatial interfaces engineered for modern high-growth companies."
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#080D1D] px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <p className="mt-1 text-[11px] text-slate-400">
                  Recommended: 120–160 characters. Provide an engaging summary and call-to-action to maximize search click-through rates.
                </p>
              </div>

              {/* Canonical URL & Author Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="seo-canonical" className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Canonical URL (`&lt;link rel=&quot;canonical&quot;&gt;`)
                  </label>
                  <input
                    id="seo-canonical"
                    type="url"
                    value={seo.canonicalUrl || ''}
                    onChange={(e) => setSeo((prev) => ({ ...prev, canonicalUrl: e.target.value }))}
                    placeholder="https://yourdomain.com"
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#080D1D] px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-slate-400">Prevents duplicate content penalties.</p>
                </div>

                <div>
                  <label htmlFor="seo-author" className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Author / Brand Attribution
                  </label>
                  <input
                    id="seo-author"
                    type="text"
                    value={seo.author || ''}
                    onChange={(e) => setSeo((prev) => ({ ...prev, author: e.target.value }))}
                    placeholder="e.g. KINETIC STUDIO Collective"
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#080D1D] px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-slate-400">Sets the meta author and copyright attribution.</p>
                </div>
              </div>

              {/* Keywords Tag Manager */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Search Keywords &amp; Topics
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    type="text"
                    value={keywordInput}
                    onChange={(e) => setKeywordInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddKeyword();
                      }
                    }}
                    placeholder="Type keyword and press Enter (e.g. motion design, interactive portfolio, webgl)"
                    className="flex-1 rounded-xl border border-slate-700 bg-[#080D1D] px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddKeyword}
                    className="rounded-xl bg-slate-800 border border-slate-700 px-4 py-2 text-xs font-bold text-slate-200 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    Add Tag
                  </button>
                </div>

                {/* Tag Pills */}
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {(seo.keywords || []).map((k) => (
                    <span
                      key={k}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-950/60 border border-indigo-800/60 px-2.5 py-1 text-xs text-indigo-300"
                    >
                      <span>#{k}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveKeyword(k)}
                        className="text-indigo-400 hover:text-white cursor-pointer"
                        aria-label={`Remove keyword ${k}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Social & OpenGraph */}
          {activeTab === 'social' && (
            <div className="space-y-6">
              {/* Sync Toggle */}
              <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#080D1D] p-3.5">
                <div>
                  <div className="text-xs font-bold text-white">Sync Social OpenGraph with Search Meta</div>
                  <div className="text-[11px] text-slate-400">
                    Keep your social share title and description synchronized with Google search meta tags.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSyncWithMeta((prev) => !prev)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                    syncWithMeta ? 'bg-indigo-600' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      syncWithMeta ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {!syncWithMeta && (
                <div className="space-y-4 border-l-2 border-indigo-500/60 pl-4 py-1">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Custom OpenGraph Title (`og:title`)
                    </label>
                    <input
                      type="text"
                      value={seo.ogTitle}
                      onChange={(e) => setSeo((prev) => ({ ...prev, ogTitle: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-slate-700 bg-[#080D1D] px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Custom OpenGraph Description (`og:description`)
                    </label>
                    <textarea
                      rows={2}
                      value={seo.ogDescription}
                      onChange={(e) => setSeo((prev) => ({ ...prev, ogDescription: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-slate-700 bg-[#080D1D] px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* OpenGraph Image URL */}
              <div>
                <label htmlFor="og-image-url" className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  OpenGraph &amp; Twitter Card Image (`og:image`, `twitter:image`)
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    id="og-image-url"
                    type="url"
                    value={seo.ogImageUrl}
                    onChange={(e) => setSeo((prev) => ({ ...prev, ogImageUrl: e.target.value }))}
                    placeholder="https://images.unsplash.com/photo-..."
                    className="flex-1 rounded-xl border border-slate-700 bg-[#080D1D] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  Recommended size: 1200 × 630 pixels (1.91:1 aspect ratio) for crisp previews on Twitter, Facebook, LinkedIn, Discord, and Slack.
                </p>
              </div>

              {/* Image Alt Text */}
              <div>
                <label htmlFor="og-image-alt" className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Image Alt Description (`og:image:alt`)
                </label>
                <input
                  id="og-image-alt"
                  type="text"
                  value={seo.ogImageAlt || ''}
                  onChange={(e) => setSeo((prev) => ({ ...prev, ogImageAlt: e.target.value }))}
                  placeholder="e.g. KINETIC STUDIO kinetic interactive showcases and 3D spatial scenes"
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#080D1D] px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              {/* One-Click Presets from Site */}
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Quick Select from Generated Site Imagery
                </span>
                <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {imagePresets.map((preset) => {
                    const isSelected = seo.ogImageUrl === preset.url;
                    return (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => setSeo((prev) => ({ ...prev, ogImageUrl: preset.url }))}
                        className={`group relative overflow-hidden rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'border-indigo-500 ring-2 ring-indigo-500/50 shadow-lg shadow-indigo-500/20'
                            : 'border-slate-800 hover:border-slate-600 bg-slate-900/60'
                        }`}
                      >
                        <div className="aspect-16/10 w-full overflow-hidden bg-slate-950">
                          <img
                            src={preset.url}
                            alt={preset.label}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                        <div className="p-2 bg-[#090E22]">
                          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-200">
                            <span className="truncate">{preset.label}</span>
                            {isSelected && <Check className="h-3.5 w-3.5 text-indigo-400 shrink-0" />}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* OpenGraph & Twitter Type Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    OpenGraph Content Type (`og:type`)
                  </label>
                  <select
                    value={seo.ogType || 'website'}
                    onChange={(e) =>
                      setSeo((prev) => ({ ...prev, ogType: e.target.value as WebsiteSeoConfig['ogType'] }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#080D1D] px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none cursor-pointer"
                  >
                    <option value="website">website (Standard Landing Page)</option>
                    <option value="article">article (Blog / Essay / News)</option>
                    <option value="product">product (E-commerce / Store Item)</option>
                    <option value="profile">profile (Creator Portfolio / Persona)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Twitter / X Card Format (`twitter:card`)
                  </label>
                  <select
                    value={seo.twitterCard || 'summary_large_image'}
                    onChange={(e) =>
                      setSeo((prev) => ({
                        ...prev,
                        twitterCard: e.target.value as WebsiteSeoConfig['twitterCard'],
                      }))
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#080D1D] px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none cursor-pointer"
                  >
                    <option value="summary_large_image">summary_large_image (High-impact visual banner)</option>
                    <option value="summary">summary (Compact thumbnail card)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Live Card Previews */}
          {activeTab === 'preview' && (
            <div className="space-y-6">
              {/* Google Search Result Preview */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Search className="h-4 w-4 text-indigo-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Google Search Result Snippet Preview
                  </span>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-[#161B26] p-5 shadow-inner">
                  <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                    <div className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-800 text-[10px] text-white">
                      {site.brandName.charAt(0)}
                    </div>
                    <div>
                      <span className="text-white font-medium">{site.brandName}</span>
                      <span className="text-slate-500 ml-1.5 font-mono text-[11px]">
                        {seo.canonicalUrl || 'https://www.example.com'}
                      </span>
                    </div>
                  </div>
                  <h3 className="text-lg font-medium text-[#8AB4F8] hover:underline cursor-pointer leading-snug">
                    {seo.metaTitle || `${site.brandName} — ${site.tagline}`}
                  </h3>
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed max-w-2xl">
                    {seo.metaDescription || site.heroSubheadline || 'Explore this website.'}
                  </p>
                </div>
              </div>

              {/* Twitter / X Large Card Preview */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Share2 className="h-4 w-4 text-sky-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    X (Twitter) &amp; LinkedIn Social Share Card Preview
                  </span>
                </div>
                <div className="max-w-xl rounded-2xl border border-slate-700/80 bg-[#070A14] overflow-hidden shadow-2xl">
                  {/* Card Image Banner */}
                  <div className="relative aspect-16/9 w-full bg-slate-900 overflow-hidden">
                    {seo.ogImageUrl ? (
                      <img
                        src={seo.ogImageUrl}
                        alt={seo.ogImageAlt || 'Social card banner'}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-500 text-xs">
                        No image specified
                      </div>
                    )}
                    <div className="absolute bottom-2 left-2 rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-mono text-slate-300 backdrop-blur-xs">
                      1200 × 630
                    </div>
                  </div>

                  {/* Card Text Content */}
                  <div className="p-4 bg-[#0D1224] border-t border-slate-800">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                      {seo.canonicalUrl
                        ? seo.canonicalUrl.replace(/^https?:\/\//, '').replace(/\/.*$/, '')
                        : 'yourdomain.com'}
                    </div>
                    <div className="font-display font-bold text-base text-white mt-0.5 line-clamp-1">
                      {seo.ogTitle || seo.metaTitle || `${site.brandName} — ${site.tagline}`}
                    </div>
                    <p className="text-xs text-slate-300 mt-1 line-clamp-2 leading-relaxed">
                      {seo.ogDescription || seo.metaDescription || site.heroSubheadline}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: Structured Data & Code */}
          {activeTab === 'code' && (
            <div className="space-y-5">
              {/* Structured Data Type Selector */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Schema.org Structured Data Type (`application/ld+json`)
                </label>
                <select
                  value={seo.structuredDataType || 'Organization'}
                  onChange={(e) =>
                    setSeo((prev) => ({
                      ...prev,
                      structuredDataType: e.target.value as WebsiteSeoConfig['structuredDataType'],
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#080D1D] px-3.5 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none cursor-pointer"
                >
                  <option value="Organization">Organization (Company / Brand / Studio)</option>
                  <option value="WebApplication">WebApplication (Interactive Software / SaaS / Tool)</option>
                  <option value="Person">Person (Personal Portfolio / Executive / Artist)</option>
                  <option value="Product">Product (Physical Item / E-Commerce)</option>
                  <option value="LocalBusiness">LocalBusiness (Physical Store / Agency / Office)</option>
                </select>
                <p className="mt-1 text-[11px] text-slate-400">
                  Google uses Schema.org to power rich snippets, knowledge graph cards, and carousels.
                </p>
              </div>

              {/* Code Snippet Box */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Generated HTML Head Tags
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied to Clipboard</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-[#060914] p-4 font-mono text-xs text-slate-300 overflow-x-auto max-h-72">
                  <pre className="whitespace-pre">{generateSeoHeadTagsHtml(site, seo)}</pre>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-[#0E1428] px-6 py-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAutoFillFromSite}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Reset to Defaults</span>
            </button>

            {onExportHtml && (
              <button
                type="button"
                onClick={() => {
                  onSave(seo);
                  onExportHtml();
                }}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export HTML Now</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-blue-600 px-5 py-2 text-xs font-bold text-white shadow-lg shadow-indigo-600/30 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
            >
              {saveSuccess ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Saved!</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Save &amp; Apply SEO</span>
                </>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
