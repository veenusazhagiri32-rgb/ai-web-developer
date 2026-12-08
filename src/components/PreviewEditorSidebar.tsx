import { useState } from 'react';
import { Plus, RefreshCw, Sparkles, Sun, Moon, Trash2, Globe, ExternalLink, Palette } from 'lucide-react';
import { COLOR_THEMES } from '../data/starterTemplates';
import type { ColorThemeId, FontVibeId, GeneratedWebsiteData, VisualArchetypeId } from '../types/website';
import { ARCHETYPES, synthesizeDesignBlueprint } from '../utils/creativeIntelligence';
import { runWebsiteSelfVerification } from '../utils/selfVerification';
import { calculateSeoHealthScore, getDefaultSeoConfig, resolveSiteSeo } from '../utils/seoUtils';
import {
  CURATED_ACCENT_PALETTES,
  getSiteTheme,
  isValidHex,
  normalizeHex,
  synthesizeSecondaryColor,
} from '../utils/themeUtils';

interface PreviewEditorSidebarProps {
  site: GeneratedWebsiteData;
  onUpdateSite: (updater: (prev: GeneratedWebsiteData) => GeneratedWebsiteData) => void;
  onRefineWithAI: (instruction: string) => void;
  onRegenerate: () => void;
  isGenerating: boolean;
  onOpenSeoModal?: () => void;
  onOpenThemeModal?: () => void;
}

export function PreviewEditorSidebar({
  site,
  onUpdateSite,
  onRefineWithAI,
  onRegenerate,
  isGenerating,
  onOpenSeoModal,
  onOpenThemeModal,
}: PreviewEditorSidebarProps) {
  const [refineText, setRefineText] = useState('');
  const [activeTab, setActiveTab] = useState<'content' | 'style' | 'items' | 'seo'>('content');

  const handleAddItem = () => {
    const newId = `item-${Date.now()}`;
    onUpdateSite((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: newId,
          title: 'New Highlight Item',
          subtitle: prev.category,
          description: 'Describe this service, project, course, or product in a sentence or two.',
          priceOrMeta: 'Featured',
          ctaLabel: 'Learn More',
        },
      ],
    }));
  };

  return (
    <aside className="flex flex-col rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5 dark:border-slate-800 dark:bg-[#0B1228]">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3.5 dark:border-slate-800">
        <div>
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Customize Preview
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Changes update the live site immediately
          </p>
        </div>
      </div>

      {/* Quick AI Refine Box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!refineText.trim() || isGenerating) return;
          onRefineWithAI(refineText);
          setRefineText('');
        }}
        className="mt-4 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#070C1D]"
      >
        <label
          htmlFor="refine-input"
          className="block text-xs font-semibold text-indigo-600 dark:text-indigo-300"
        >
          Ask for a quick tweak
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id="refine-input"
            type="text"
            value={refineText}
            onChange={(e) => setRefineText(e.target.value)}
            placeholder="e.g. Make the tone warmer"
            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#0B1228] dark:text-white dark:placeholder-slate-500"
          />
          <button
            type="submit"
            disabled={isGenerating || !refineText.trim()}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-500 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Apply
          </button>
        </div>
      </form>

      {/* Section Tabs */}
      <div className="mt-4 grid grid-cols-4 gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-[#070C1D]">
        {(['content', 'style', 'items', 'seo'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`rounded-lg py-1.5 text-xs font-semibold capitalize transition-colors cursor-pointer ${
              activeTab === tab
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            {tab === 'items' ? `Cards (${site.items.length})` : tab === 'seo' ? 'SEO' : tab}
          </button>
        ))}
      </div>

      {/* Tab 1: Content */}
      {activeTab === 'content' && (
        <div className="mt-4 space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Site / Brand Name
            </label>
            <input
              type="text"
              value={site.brandName}
              onChange={(e) => onUpdateSite((prev) => ({ ...prev, brandName: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Main Headline
            </label>
            <textarea
              rows={2}
              value={site.heroHeadline}
              onChange={(e) => onUpdateSite((prev) => ({ ...prev, heroHeadline: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Hero Subtitle
            </label>
            <textarea
              rows={3}
              value={site.heroSubheadline}
              onChange={(e) =>
                onUpdateSite((prev) => ({ ...prev, heroSubheadline: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Primary Button Text
            </label>
            <input
              type="text"
              value={site.primaryCta}
              onChange={(e) => onUpdateSite((prev) => ({ ...prev, primaryCta: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Contact Email
            </label>
            <input
              type="email"
              value={site.contactEmail}
              onChange={(e) => onUpdateSite((prev) => ({ ...prev, contactEmail: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
            />
          </div>
        </div>
      )}

      {/* Tab 2: Style */}
      {activeTab === 'style' && (
        <div className="mt-4 space-y-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="block text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                Creative Archetype
              </span>
              <span className="text-[10px] uppercase font-mono text-slate-400">10 Curated</span>
            </div>
            <select
              value={site.visualArchetype || 'modern-saas'}
              onChange={(e) => {
                const archId = e.target.value as VisualArchetypeId;
                const archDef = ARCHETYPES[archId];
                const newBp = synthesizeDesignBlueprint(
                  site.brandName + ' ' + site.tagline,
                  site.category,
                  archId
                );
                onUpdateSite((prev) => {
                  const updated: GeneratedWebsiteData = {
                    ...prev,
                    themeId: archDef.themeId,
                    fontVibe: archDef.fontVibe,
                    darkPreview: archDef.defaultDark,
                    visualArchetype: archId,
                    blueprint: newBp,
                  };
                  updated.verificationReport = runWebsiteSelfVerification(updated);
                  return updated;
                });
              }}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#070C1D] dark:text-white cursor-pointer"
            >
              {Object.values(ARCHETYPES).map((arch) => (
                <option key={arch.id} value={arch.id}>
                  {arch.label} ({arch.heroLayout})
                </option>
              ))}
            </select>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Switches aesthetic personality, typography pairing &amp; visual rhythm.
            </p>
          </div>

          {/* Primary Accent Color Customizer */}
          {(() => {
            const currentTheme = getSiteTheme(site);
            const activeHex = site.customAccentColor || currentTheme.hexPrimary;

            const handlePickColor = (hex: string) => {
              if (isValidHex(hex)) {
                const norm = normalizeHex(hex);
                onUpdateSite((prev) => ({
                  ...prev,
                  customAccentColor: norm,
                  customSecondaryColor: synthesizeSecondaryColor(norm),
                }));
              }
            };

            return (
              <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-[#070C1D] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Palette className="h-3.5 w-3.5 text-indigo-500" />
                    Primary Accent Color
                  </span>
                  {onOpenThemeModal && (
                    <button
                      type="button"
                      onClick={onOpenThemeModal}
                      className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      Theme Studio →
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="relative">
                    <input
                      type="color"
                      value={activeHex}
                      onChange={(e) => handlePickColor(e.target.value)}
                      className="h-8 w-8 rounded-lg cursor-pointer border border-slate-300 dark:border-slate-700 bg-transparent p-0.5"
                      title="Click to pick custom color"
                    />
                  </div>
                  <input
                    type="text"
                    value={activeHex}
                    onChange={(e) => handlePickColor(e.target.value)}
                    placeholder="#ea580c"
                    className="flex-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-[#0B1228] dark:text-white focus:border-indigo-500 focus:outline-none"
                  />
                  <span
                    className="h-5 w-5 rounded-md border border-black/10 shadow-xs"
                    style={{ backgroundColor: activeHex }}
                  />
                </div>

                {/* Quick curated circular swatches */}
                <div>
                  <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                    Curated Presets:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {CURATED_ACCENT_PALETTES.slice(0, 8).map((pal) => {
                      const isSelected = activeHex.toLowerCase() === pal.hex.toLowerCase();
                      return (
                        <button
                          key={pal.hex}
                          type="button"
                          onClick={() => handlePickColor(pal.hex)}
                          title={`${pal.name} (${pal.hex})`}
                          style={{ backgroundColor: pal.hex }}
                          className={`h-6 w-6 rounded-full transition-transform hover:scale-110 cursor-pointer shadow-xs ${
                            isSelected ? 'ring-2 ring-indigo-500 ring-offset-2 ring-offset-white dark:ring-offset-[#070C1D]' : ''
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}

          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Base Color Theme Presets
            </span>
            <div className="mt-2 grid grid-cols-1 gap-2">
              {(Object.keys(COLOR_THEMES) as ColorThemeId[]).map((themeKey) => {
                const t = COLOR_THEMES[themeKey];
                const selected = site.themeId === themeKey;
                return (
                  <button
                    key={themeKey}
                    type="button"
                    onClick={() => onUpdateSite((prev) => ({ ...prev, themeId: themeKey }))}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                      selected
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-900 dark:border-indigo-400 dark:bg-indigo-950/50 dark:text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#070C1D] dark:text-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className={`h-4 w-4 rounded-full bg-gradient-to-r ${t.swatchClass}`}
                        aria-hidden="true"
                      />
                      {t.name}
                    </span>
                    {selected && (
                      <span className="text-indigo-600 dark:text-indigo-300">Active</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Preview Background
            </span>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdateSite((prev) => ({ ...prev, darkPreview: true }))}
                className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-medium cursor-pointer ${
                  site.darkPreview
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-900 dark:border-indigo-400 dark:bg-indigo-950/50 dark:text-white'
                    : 'border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-[#070C1D] dark:text-slate-400'
                }`}
              >
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                Dark Navy
              </button>
              <button
                type="button"
                onClick={() => onUpdateSite((prev) => ({ ...prev, darkPreview: false }))}
                className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-medium cursor-pointer ${
                  !site.darkPreview
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-900 dark:border-indigo-400 dark:bg-indigo-950/50 dark:text-white'
                    : 'border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-[#070C1D] dark:text-slate-400'
                }`}
              >
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                Crisp Light
              </button>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Typography Style
            </span>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'modern', label: 'Modern' },
                  { id: 'editorial', label: 'Editorial' },
                  { id: 'minimal', label: 'Minimal' },
                ] as Array<{ id: FontVibeId; label: string }>
              ).map((font) => (
                <button
                  key={font.id}
                  type="button"
                  onClick={() => onUpdateSite((prev) => ({ ...prev, fontVibe: font.id }))}
                  className={`rounded-xl border py-2 text-xs font-medium cursor-pointer ${
                    site.fontVibe === font.id
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-900 dark:border-indigo-400 dark:bg-indigo-950/50 dark:text-white'
                      : 'border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-[#070C1D] dark:text-slate-400'
                  }`}
                >
                  {font.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Cards / Items */}
      {activeTab === 'items' && (
        <div className="mt-4 space-y-3">
          {site.items.map((item, idx) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200 bg-white p-3 space-y-2 dark:border-slate-800 dark:bg-[#070C1D]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                  Card {idx + 1}
                </span>
                {site.items.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSite((prev) => ({
                        ...prev,
                        items: prev.items.filter((_, i) => i !== idx),
                      }))
                    }
                    aria-label={`Remove ${item.title}`}
                    className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-500 dark:hover:bg-slate-800 dark:hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <input
                type="text"
                value={item.title}
                onChange={(e) =>
                  onUpdateSite((prev) => ({
                    ...prev,
                    items: prev.items.map((it, i) =>
                      i === idx ? { ...it, title: e.target.value } : it
                    ),
                  }))
                }
                placeholder="Card title"
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#0B1228] dark:text-white"
              />
              <input
                type="text"
                value={item.priceOrMeta}
                onChange={(e) =>
                  onUpdateSite((prev) => ({
                    ...prev,
                    items: prev.items.map((it, i) =>
                      i === idx ? { ...it, priceOrMeta: e.target.value } : it
                    ),
                  }))
                }
                placeholder="Price or tag"
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#0B1228] dark:text-white"
              />
              <textarea
                rows={2}
                value={item.description}
                onChange={(e) =>
                  onUpdateSite((prev) => ({
                    ...prev,
                    items: prev.items.map((it, i) =>
                      i === idx ? { ...it, description: e.target.value } : it
                    ),
                  }))
                }
                placeholder="Short description"
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#0B1228] dark:text-white"
              />
            </div>
          ))}

          <button
            type="button"
            onClick={handleAddItem}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 py-2.5 text-xs font-semibold text-slate-600 transition-colors hover:border-indigo-500 hover:text-indigo-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-indigo-400 dark:hover:text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Another Card
          </button>
        </div>
      )}

      {/* Tab 4: SEO & OpenGraph */}
      {activeTab === 'seo' && (() => {
        const currentSeo = resolveSiteSeo(site);
        const health = calculateSeoHealthScore(currentSeo);
        const titleLen = (currentSeo.metaTitle || '').length;
        const descLen = (currentSeo.metaDescription || '').length;

        return (
          <div className="mt-4 space-y-3.5">
            {/* Health Score Pill & Modal Launch */}
            <div className="flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 dark:border-indigo-900/60 dark:bg-indigo-950/30">
              <div>
                <div className="flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    SEO Health: {health.score}/100
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {health.status === 'excellent'
                    ? 'Fully optimized for search & social'
                    : health.status === 'good'
                      ? 'Good structure, minor tweaks recommended'
                      : 'Needs attention for optimal ranking'}
                </div>
              </div>
              {onOpenSeoModal && (
                <button
                  type="button"
                  onClick={onOpenSeoModal}
                  className="rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-500 transition-colors cursor-pointer shrink-0"
                >
                  Full Studio
                </button>
              )}
            </div>

            {/* Title Field */}
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Page Title (`&lt;title&gt;`)
                </label>
                <span
                  className={`text-[11px] font-mono font-semibold ${
                    titleLen >= 30 && titleLen <= 60
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {titleLen}/60
                </span>
              </div>
              <input
                type="text"
                value={currentSeo.metaTitle}
                onChange={(e) =>
                  onUpdateSite((prev) => ({
                    ...prev,
                    seo: {
                      ...resolveSiteSeo(prev),
                      metaTitle: e.target.value,
                      ogTitle: e.target.value,
                    },
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
              />
            </div>

            {/* Description Field */}
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Meta Description
                </label>
                <span
                  className={`text-[11px] font-mono font-semibold ${
                    descLen >= 110 && descLen <= 160
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {descLen}/160
                </span>
              </div>
              <textarea
                rows={3}
                value={currentSeo.metaDescription}
                onChange={(e) =>
                  onUpdateSite((prev) => ({
                    ...prev,
                    seo: {
                      ...resolveSiteSeo(prev),
                      metaDescription: e.target.value,
                      ogDescription: e.target.value,
                    },
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
              />
            </div>

            {/* OpenGraph Image URL */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                OpenGraph Share Image URL (`og:image`)
              </label>
              <input
                type="url"
                value={currentSeo.ogImageUrl}
                onChange={(e) =>
                  onUpdateSite((prev) => ({
                    ...prev,
                    seo: {
                      ...resolveSiteSeo(prev),
                      ogImageUrl: e.target.value,
                    },
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
              />
              {currentSeo.ogImageUrl && (
                <div className="mt-2 aspect-16/9 w-full overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700">
                  <img
                    src={currentSeo.ogImageUrl}
                    alt="OpenGraph preview"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
            </div>

            {/* Reset Button */}
            <button
              type="button"
              onClick={() => {
                const auto = getDefaultSeoConfig(site);
                onUpdateSite((prev) => ({ ...prev, seo: auto }));
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0A1024] dark:text-slate-300 dark:hover:bg-[#0F1735] transition-colors cursor-pointer"
            >
              <Sparkles className="h-3 w-3 text-indigo-500" />
              <span>Reset SEO to Auto-Generated</span>
            </button>
          </div>
        );
      })()}

      {/* Regenerate Footer */}
      <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
        <button
          type="button"
          onClick={onRegenerate}
          disabled={isGenerating}
          className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-indigo-400 hover:bg-indigo-50 disabled:opacity-50 dark:border-slate-700 dark:bg-[#101A3B] dark:text-slate-100 dark:hover:border-indigo-400/60 dark:hover:bg-[#16234E] cursor-pointer"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isGenerating ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          Regenerate New Variation
        </button>
      </div>
    </aside>
  );
}
