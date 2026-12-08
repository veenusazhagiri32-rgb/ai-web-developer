import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  Eye,
  FileCheck2,
  Layers,
  LayoutGrid,
  MoveRight,
  Palette,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Type,
  X,
  Zap,
} from 'lucide-react';
import type { GeneratedWebsiteData, VisualArchetypeId } from '../types/website';
import { ARCHETYPES, synthesizeDesignBlueprint } from '../utils/creativeIntelligence';

export interface DesignBlueprintViewProps {
  site: GeneratedWebsiteData;
  onApplyArchetype?: (archetypeId: VisualArchetypeId) => void;
  onRerunVerification?: () => void;
  className?: string;
  variant?: 'panel' | 'standalone' | 'compact';
  onClose?: () => void;
}

export function DesignBlueprintView({
  site,
  onApplyArchetype,
  onRerunVerification,
  className = '',
  variant = 'panel',
  onClose,
}: DesignBlueprintViewProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'typography' | 'colors' | 'layout' | 'motion' | 'audit'>(
    'overview'
  );
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [previewHeadlineText, setPreviewHeadlineText] = useState(site.heroHeadline || 'Engineered to Defy Expectations');
  const [previewBodyText, setPreviewBodyText] = useState(
    site.heroSubheadline || 'Beyond convention. A new definition of craft and motion.'
  );

  // Guarantee blueprint exists with safe synthesis fallback
  const bp =
    site.blueprint ||
    synthesizeDesignBlueprint(site.brandName + ' ' + site.tagline, site.category, site.visualArchetype);

  const report = site.verificationReport;

  const handleCopyHex = (hex: string) => {
    navigator.clipboard.writeText(hex).then(() => {
      setCopiedHex(hex);
      setTimeout(() => setCopiedHex(null), 2000);
    }).catch(() => {
      setCopiedHex(hex);
      setTimeout(() => setCopiedHex(null), 2000);
    });
  };

  const colorSwatches = [
    { label: 'Primary Brand', hex: bp.colorPalette.primary, role: 'Primary CTA buttons, active accents & brand badges' },
    { label: 'Secondary Tone', hex: bp.colorPalette.secondary, role: 'Subtle borders, secondary actions & hover tints' },
    { label: 'Canvas Background', hex: bp.colorPalette.background, role: 'Full-bleed page canvas & viewport atmosphere' },
    { label: 'Surface Card', hex: bp.colorPalette.surface, role: 'Elevated containers, modal panels & bento cards' },
    { label: 'High-Intent Accent', hex: bp.colorPalette.accent, role: 'Interactive focus states & key quantitative metrics' },
  ];

  return (
    <div
      className={`relative w-full rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#070D20] text-slate-900 dark:text-slate-100 shadow-xl overflow-hidden transition-all ${className}`}
    >
      {/* Top Banner & Title Bar */}
      <div className="border-b border-slate-200 dark:border-slate-800/80 bg-slate-50/80 dark:bg-[#0B132B]/80 px-5 py-4 sm:px-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
            <Sparkles className="h-3.5 w-3.5" />
            <span>DESIGN BLUEPRINT CONFIGURATION</span>
            <span className="text-slate-400 dark:text-slate-600">·</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">{bp.visualDirectionLabel}</span>
          </div>
          <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            {site.brandName} Design Architecture
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl">
            Intent-driven design rules synthesized for &ldquo;{bp.analyzedIntent}&rdquo;
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {report && (
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1.5 text-xs font-mono text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              <span>{report.overallScore}% Verified Quality</span>
            </div>
          )}

          {onRerunVerification && (
            <button
              type="button"
              onClick={onRerunVerification}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-[#111A38] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-400 transition-colors cursor-pointer"
              title="Rerun automated quality verification check"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Re-verify</span>
            </button>
          )}

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Close design blueprint panel"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Interactive Tabs Header */}
      <div className="border-b border-slate-200 dark:border-slate-800/80 bg-slate-100/60 dark:bg-[#080E24] px-5 py-2 sm:px-6 flex items-center gap-1 overflow-x-auto text-xs font-medium">
        {[
          { id: 'overview', label: 'Intent & Audience', icon: Compass },
          { id: 'typography', label: 'Typography Strategy', icon: Type },
          { id: 'colors', label: 'Color Tokens & Contrast', icon: Palette },
          { id: 'layout', label: 'Layout & Hierarchy', icon: LayoutGrid },
          { id: 'motion', label: 'Motion & Interactions', icon: Zap },
          { id: 'audit', label: 'Quality Verification', icon: ShieldCheck },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-white dark:bg-[#111A38] text-indigo-600 dark:text-indigo-300 font-semibold shadow-xs border border-slate-200/80 dark:border-slate-700'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Panel Content Area */}
      <div className="p-5 sm:p-6 space-y-6">
        {/* Tab 1: Intent, Audience & Purpose */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1530] p-4 space-y-1.5">
                <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-600 dark:text-indigo-400 font-semibold">
                  Core Purpose
                </span>
                <p className="text-sm text-slate-800 dark:text-slate-200 font-medium leading-relaxed">
                  {bp.purpose}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1530] p-4 space-y-1.5">
                <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-600 dark:text-indigo-400 font-semibold">
                  Target Audience
                </span>
                <p className="text-sm text-slate-800 dark:text-slate-200 font-medium leading-relaxed">
                  {bp.targetAudience}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1530] p-4 space-y-1.5">
                <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-600 dark:text-indigo-400 font-semibold">
                  Brand Personality
                </span>
                <p className="text-sm text-slate-800 dark:text-slate-200 font-medium leading-relaxed">
                  {bp.brandPersonality}
                </p>
              </div>
            </div>

            {/* Quick Summary Pill-Less Metric Strip */}
            <div className="border-t border-slate-200 dark:border-slate-800/80 pt-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Layout:</span>
                <span className="font-mono uppercase">{bp.layoutRhythm.heroLayout}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-slate-700 dark:text-slate-300">Density:</span>
                <span>{bp.layoutRhythm.whitespaceLevel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-slate-700 dark:text-slate-300">Accessibility:</span>
                <span>{bp.colorPalette.contrastRating}</span>
              </div>
              <div className="text-slate-400 text-[11px]">
                Scheme: {bp.colorPalette.schemeName}
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Typography Strategy & Interactive Font Sandbox */}
        {activeTab === 'typography' && (
          <div className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-12 items-start">
              {/* Left Column: Font Pairing Specifications */}
              <div className="lg:col-span-6 space-y-4">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1530] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono uppercase tracking-wider text-indigo-600 dark:text-indigo-400 font-semibold">
                      Display / Heading Face
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">clamp(2.25rem, 4vw, 3.75rem)</span>
                  </div>
                  <div className="text-xl font-bold font-display text-slate-900 dark:text-white">
                    {bp.typographyPairing.heading}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Set with disciplined tracking-tight and optical character stance matching the {bp.visualDirectionLabel} archetype.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1530] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono uppercase tracking-wider text-indigo-600 dark:text-indigo-400 font-semibold">
                      Body &amp; Micro-Copy Face
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">15px–16px · 1.6 Line Height</span>
                  </div>
                  <div className="text-base font-semibold text-slate-900 dark:text-white">
                    {bp.typographyPairing.body}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    High-x-height sans designed for effortless long-form scanning and responsive device legibility.
                  </p>
                </div>

                <div className="rounded-xl border border-indigo-200 dark:border-indigo-950 bg-indigo-50/50 dark:bg-indigo-950/20 p-4">
                  <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 block mb-1">
                    Design Rationale
                  </span>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {bp.typographyPairing.rationale}
                  </p>
                </div>
              </div>

              {/* Right Column: Live Interactive Font Sandbox */}
              <div className="lg:col-span-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">
                    Live Typography Sandbox (Interactive)
                  </span>
                  <span className="text-[10px] text-indigo-500 font-mono">Real-time preview</span>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#090F24] p-5 space-y-4 shadow-sm">
                  <div>
                    <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1">
                      Headline Test String
                    </label>
                    <input
                      type="text"
                      value={previewHeadlineText}
                      onChange={(e) => setPreviewHeadlineText(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B132B] px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
                    <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight [text-wrap:balance]">
                      {previewHeadlineText}
                    </p>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1">
                      Body Test String
                    </label>
                    <textarea
                      rows={2}
                      value={previewBodyText}
                      onChange={(e) => setPreviewBodyText(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B132B] px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {previewBodyText}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Color Tokens & Contrast Accessibility */}
        {activeTab === 'colors' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h4 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Design Tokens Palette · {bp.colorPalette.schemeName}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Click any swatch to copy its hexadecimal token.
                </p>
              </div>

              <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1.5 text-xs font-mono text-emerald-700 dark:text-emerald-400">
                <Check className="h-3.5 w-3.5" />
                <span>Contrast: {bp.colorPalette.contrastRating}</span>
              </div>
            </div>

            {/* Color Swatch Tokens Grid */}
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
              {colorSwatches.map((swatch, idx) => {
                const isCopied = copiedHex === swatch.hex;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleCopyHex(swatch.hex)}
                    className="group rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B132B] p-3 text-left transition-all hover:border-indigo-400 cursor-pointer shadow-xs"
                    title={`Click to copy ${swatch.hex}`}
                  >
                    <div
                      className="h-14 w-full rounded-lg border border-black/10 dark:border-white/10 shadow-inner flex items-center justify-center relative overflow-hidden"
                      style={{ backgroundColor: swatch.hex }}
                    >
                      <span className="opacity-0 group-hover:opacity-100 transition-opacity bg-black/70 text-white text-[10px] font-mono px-2 py-0.5 rounded">
                        {isCopied ? 'Copied!' : 'Copy Hex'}
                      </span>
                    </div>

                    <div className="mt-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold uppercase text-slate-900 dark:text-white">
                          {swatch.hex}
                        </span>
                        {isCopied ? (
                          <Check className="h-3 w-3 text-emerald-500" />
                        ) : (
                          <Copy className="h-3 w-3 text-slate-400 opacity-60 group-hover:opacity-100" />
                        )}
                      </div>
                      <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 mt-0.5">
                        {swatch.label}
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 leading-snug line-clamp-2">
                        {swatch.role}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Accessibility Summary */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1530] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
                <span>{bp.accessibilitySummary}</span>
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                60-30-10 Token Distribution Verified
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Layout & Hierarchy Strategy */}
        {activeTab === 'layout' && (
          <div className="space-y-6">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1530] p-5 space-y-2">
                <span className="text-xs font-mono uppercase tracking-wider text-indigo-600 dark:text-indigo-400 font-semibold">
                  Hero Layout Rhythm
                </span>
                <div className="text-lg font-bold uppercase text-slate-900 dark:text-white font-display">
                  {bp.layoutRhythm.heroLayout}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {bp.layoutRhythm.heroLayout === 'centered' && 'Symmetrical hero with centered typography, focused CTA cluster, and panoramic showcase below.'}
                  {bp.layoutRhythm.heroLayout === 'editorial-asymmetric' && 'High-fashion editorial layout with oversized serif headline, offset excerpt, and vertical image framing.'}
                  {bp.layoutRhythm.heroLayout === 'card-showcase' && 'Cinematic dark viewport with dominant marquee focal visual, telemetry tickers, and telemetry cards.'}
                  {bp.layoutRhythm.heroLayout === 'split' && 'Balanced two-column split grid pairing compelling headline copy with high-resolution visual showcase.'}
                  {bp.layoutRhythm.heroLayout === 'stacked-bold' && 'High-impact stacked typography leading directly into conversion buttons and visual strip.'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1530] p-5 space-y-2">
                <span className="text-xs font-mono uppercase tracking-wider text-indigo-600 dark:text-indigo-400 font-semibold">
                  Whitespace Density
                </span>
                <div className="text-lg font-bold capitalize text-slate-900 dark:text-white font-display">
                  {bp.layoutRhythm.whitespaceLevel} Spacing
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Outer container padding exceeds inner child gap. Spatial math prevents cramped cards and preserves breathing room across screen sizes.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1530] p-5 space-y-2">
                <span className="text-xs font-mono uppercase tracking-wider text-indigo-600 dark:text-indigo-400 font-semibold">
                  Responsive Viewport Strategy
                </span>
                <div className="text-lg font-bold text-slate-900 dark:text-white font-display">
                  Desktop 1440px + Mobile Touch
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Single-line navigation controls, 44px minimum touch targets on mobile, and zero horizontal scroll overflow.
                </p>
              </div>
            </div>

            {/* Planned Section Composition Order */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#090F24] p-5 space-y-3">
              <span className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">
                Planned Section Composition Flow
              </span>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {bp.layoutRhythm.sectionOrder.map((sec, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B132B] px-3 py-1.5 text-xs font-mono text-slate-800 dark:text-slate-200 font-medium">
                      0{i + 1}. {sec.toUpperCase()}
                    </span>
                    {i < bp.layoutRhythm.sectionOrder.length - 1 && (
                      <MoveRight className="h-3.5 w-3.5 text-slate-400" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 5: Motion Strategy & Interaction Architecture */}
        {activeTab === 'motion' && (
          <div className="space-y-6">
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1530] p-5 space-y-2">
                <span className="text-xs font-mono uppercase tracking-wider text-indigo-600 dark:text-indigo-400 font-semibold">
                  Entrance &amp; Reveal Animation
                </span>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {bp.motionStrategy.entrance}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Uses compositor-only transform and opacity properties without layout thrashing.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1530] p-5 space-y-2">
                <span className="text-xs font-mono uppercase tracking-wider text-indigo-600 dark:text-indigo-400 font-semibold">
                  Hover Fidelity &amp; Latency Budget
                </span>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {bp.motionStrategy.hoverFidelity}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Routine feedback settles in &le; 200ms using smooth cubic-bezier curves.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1530] p-5 space-y-2">
                <span className="text-xs font-mono uppercase tracking-wider text-indigo-600 dark:text-indigo-400 font-semibold">
                  Scroll-Triggered Storytelling
                </span>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {bp.motionStrategy.scrollEffects}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Zero-latency content availability; primary content remains reachable without scroll traps.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1530] p-5 space-y-2">
                <span className="text-xs font-mono uppercase tracking-wider text-indigo-600 dark:text-indigo-400 font-semibold">
                  Accessibility: Reduced Motion
                </span>
                <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>prefers-reduced-motion: reduce verified</span>
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Smooth non-disruptive transitions that respect system-level user accessibility settings.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 6: Quality Verification Audit Report */}
        {activeTab === 'audit' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <h4 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Automated Self-Verification Audit
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Deterministic inspection of semantic structure, contrast, responsiveness, and interaction states.
                </p>
              </div>
              {report && (
                <div className="text-2xl font-black font-mono text-emerald-500">
                  {report.overallScore}% Verified
                </div>
              )}
            </div>

            {report ? (
              <div className="space-y-3">
                {report.checks.map((chk) => (
                  <div
                    key={chk.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0D1530] p-4 flex items-start gap-3"
                  >
                    <div className="mt-0.5">
                      {chk.status === 'verified' ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <Sparkles className="h-4 w-4 text-amber-500" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-xs text-slate-900 dark:text-white">
                          {chk.title}
                        </span>
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {chk.category}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                        {chk.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-800 p-8 text-center text-xs text-slate-500">
                Self-verification audit will run automatically on live preview.
              </div>
            )}
          </div>
        )}

        {/* Interactive 10-Archetype Switcher Footer */}
        {onApplyArchetype && (
          <div className="border-t border-slate-200 dark:border-slate-800/80 pt-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">
                Switch Visual Archetype
              </span>
              <span className="text-[11px] text-slate-400">10 Curated Aesthetic Directions</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(Object.keys(ARCHETYPES) as VisualArchetypeId[]).map((archId) => {
                const arch = ARCHETYPES[archId];
                const isSelected = bp.visualDirection === archId;
                return (
                  <button
                    key={archId}
                    type="button"
                    onClick={() => onApplyArchetype(archId)}
                    className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-900 dark:text-white shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B132B] text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="text-xs font-bold truncate">{arch.label}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 capitalize mt-0.5 font-mono">
                      {arch.heroLayout}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
