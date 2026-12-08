import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Archive,
  Check,
  Code2,
  Compass,
  Copy,
  Download,
  History,
  Loader2,
  Monitor,
  Pencil,
  RefreshCw,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Tablet,
  X,
  Globe,
  Palette,
  Plus,
  Zap,
  FolderKanban,
} from 'lucide-react';
import { SavedWebsitesModal } from './SavedWebsitesModal';
import { WEBSITE_CATEGORIES } from '../data/starterTemplates';
import type {
  GeneratedWebsiteData,
  GenerationSource,
  ViewportMode,
  WebsiteCategory,
  VisualArchetypeId,
} from '../types/website';
import { generateStandaloneHtml } from '../utils/exportHtml';
import { generateWebsitePackageZip, getSiteSlug } from '../utils/exportPackage';
import { PreviewEditorSidebar } from './PreviewEditorSidebar';
import { WebsitePreviewRenderer } from './WebsitePreviewRenderer';
import { ExportHistoryModal } from './ExportHistoryModal';
import { CinematicDivider } from './CinematicDivider';
import { saveExportedHtmlVersion } from '../utils/studioStorage';
import { DesignBlueprintView } from './DesignBlueprintView';
import {
  ARCHETYPES,
  synthesizeDesignBlueprint,
} from '../utils/creativeIntelligence';
import { runWebsiteSelfVerification } from '../utils/selfVerification';
import { SeoMetadataEditorModal } from './SeoMetadataEditorModal';
import { calculateSeoHealthScore, resolveSiteSeo } from '../utils/seoUtils';
import { ThemeCustomizerModal } from './ThemeCustomizerModal';
import { getSiteTheme } from '../utils/themeUtils';
import { AddSectionModal } from './AddSectionModal';
import { MotionControlPanel } from './MotionControlPanel';
import { TemplateLibraryModal } from './TemplateLibraryModal';

interface WorkspaceSectionProps {
  site: GeneratedWebsiteData | null;
  source: GenerationSource;
  viewport: ViewportMode;
  onViewportChange: (mode: ViewportMode) => void;
  inlineEditMode: boolean;
  onToggleInlineEdit: () => void;
  onUpdateSite: (updater: (prev: GeneratedWebsiteData) => GeneratedWebsiteData) => void;
  onRegenerate: () => void;
  onRefineWithAI: (instruction: string) => void;
  onLoadSampleCategory: (category: WebsiteCategory) => void;
  onFocusPrompt: () => void;
  isGenerating: boolean;
  onRevertSite: (siteSnapshot: GeneratedWebsiteData) => void;
  onOpenHtmlStudio?: () => void;
}

export function WorkspaceSection({
  site,
  source,
  viewport,
  onViewportChange,
  inlineEditMode,
  onToggleInlineEdit,
  onUpdateSite,
  onRegenerate,
  onRefineWithAI,
  onLoadSampleCategory,
  onFocusPrompt,
  isGenerating,
  onRevertSite,
  onOpenHtmlStudio,
}: WorkspaceSectionProps) {
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [exportHistoryModalOpen, setExportHistoryModalOpen] = useState(false);
  const [deviceFrameMode, setDeviceFrameMode] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);
  const [isExportingHtml, setIsExportingHtml] = useState(false);
  const [htmlExported, setHtmlExported] = useState(false);
  const [isExportingZip, setIsExportingZip] = useState(false);
  const [showBlueprintPanel, setShowBlueprintPanel] = useState(false);
  const [seoModalOpen, setSeoModalOpen] = useState(false);
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [addSectionModalOpen, setAddSectionModalOpen] = useState(false);
  const [motionModalOpen, setMotionModalOpen] = useState(false);
  const [templateLibModalOpen, setTemplateLibModalOpen] = useState(false);
  const [savedSitesModalOpen, setSavedSitesModalOpen] = useState(false);

  const handleApplyArchetype = (archetypeId: VisualArchetypeId) => {
    if (!site) return;
    const archDef = ARCHETYPES[archetypeId];
    if (!archDef) return;
    const newBp = synthesizeDesignBlueprint(
      site.brandName + ' ' + site.tagline,
      site.category,
      archetypeId
    );
    onUpdateSite((prev) => {
      const updated: GeneratedWebsiteData = {
        ...prev,
        themeId: archDef.themeId,
        fontVibe: archDef.fontVibe,
        darkPreview: archDef.defaultDark,
        visualArchetype: archetypeId,
        blueprint: newBp,
      };
      updated.verificationReport = runWebsiteSelfVerification(updated);
      return updated;
    });
  };

  const handleRerunVerification = () => {
    onUpdateSite((prev) => ({
      ...prev,
      verificationReport: runWebsiteSelfVerification(prev),
    }));
  };

  if (!site) {
    return (
      <section
        id="workspace"
        className="border-b border-slate-200 bg-white py-12 sm:py-16 dark:border-slate-800/80 dark:bg-[#070D20]"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center sm:p-12 dark:border-slate-700/80 dark:bg-[#0B1228]/80">
            <p className="text-xs font-semibold tracking-wide text-indigo-600 dark:text-indigo-300">
              Live Website Studio
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl [text-wrap:balance]">
              Your generated website preview will appear right here
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
              Describe your idea in the box above and click <strong>Generate Website</strong> or{' '}
              <strong>Instant Prototype</strong>. Or try a sample layout in one click:
            </p>

            <CinematicDivider label="INSTANT SAMPLES" className="my-4 max-w-md mx-auto" />

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              {WEBSITE_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => onLoadSampleCategory(category)}
                  className="inline-flex min-h-[42px] items-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-indigo-500 hover:bg-indigo-600 hover:text-white dark:border-slate-700 dark:bg-[#101A3B] dark:text-slate-200 dark:hover:border-indigo-400/60 cursor-pointer"
                >
                  Preview {category} Sample
                </button>
              ))}
            </div>

            <div className="mt-6">
              <button
                type="button"
                onClick={onFocusPrompt}
                className="text-xs font-semibold text-indigo-600 underline underline-offset-4 hover:text-indigo-800 dark:text-indigo-300 dark:hover:text-white cursor-pointer"
              >
                Or write your own description above ↑
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const exportedHtml = generateStandaloneHtml(site);

  const handleDownloadHtml = async () => {
    if (isExportingHtml) return;
    setIsExportingHtml(true);
    setHtmlExported(false);

    try {
      await new Promise((resolve) => window.setTimeout(resolve, 350));
      const htmlContent = generateStandaloneHtml(site);
      
      saveExportedHtmlVersion({
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        brandName: site.brandName,
        category: site.category,
        html: htmlContent,
        siteSnapshot: JSON.parse(JSON.stringify(site)),
      });

      const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const slug = getSiteSlug(site.brandName);
      link.href = url;
      link.download = `${slug}.html`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      setHtmlExported(true);
      window.setTimeout(() => setHtmlExported(false), 1800);
    } finally {
      setIsExportingHtml(false);
    }
  };

  const handleDownloadZip = async () => {
    if (isExportingZip) return;
    setIsExportingZip(true);
    try {
      const zipBlob = await generateWebsitePackageZip(site);
      const url = URL.createObjectURL(zipBlob);
      const link = document.createElement('a');
      const slug = getSiteSlug(site.brandName);
      link.href = url;
      link.download = `${slug}-website-package.zip`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } finally {
      setIsExportingZip(false);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(exportedHtml);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const frameWidthClass =
    viewport === 'mobile'
      ? 'max-w-[390px]'
      : viewport === 'tablet'
        ? 'max-w-[780px]'
        : 'max-w-full';

  return (
    <section
      id="workspace"
      className="border-b border-slate-200 bg-white py-12 sm:py-16 dark:border-slate-800/80 dark:bg-[#070D20]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading & Live Toolbar */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>Live Website Studio</span>
              <span aria-hidden="true">·</span>
              <span className="text-indigo-600 dark:text-indigo-300">{site.category}</span>
              <span aria-hidden="true">·</span>
              <span>
                {source === 'ai' ? 'Generated with Gemini AI' : 'Built-in Instant Prototype'}
              </span>
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {site.brandName} Preview
            </h2>
          </div>

          {/* Toolbar Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Viewport Switcher */}
            <div
              role="group"
              aria-label="Preview screen size"
              className="hidden sm:flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#0B1228]"
            >
              {(
                [
                  { id: 'desktop', icon: Monitor, label: 'Desktop' },
                  { id: 'tablet', icon: Tablet, label: 'Tablet' },
                  { id: 'mobile', icon: Smartphone, label: 'Mobile' },
                ] as const
              ).map((v) => {
                const Icon = v.icon;
                const active = viewport === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => onViewportChange(v.id)}
                    aria-label={`${v.label} preview`}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden md:inline">{v.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Device Frame Toggle Button */}
            <button
              type="button"
              onClick={() => setDeviceFrameMode((prev) => !prev)}
              aria-pressed={deviceFrameMode}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                deviceFrameMode
                  ? 'border-indigo-500 bg-indigo-600 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:text-slate-950 dark:border-slate-700 dark:bg-[#0B1228] dark:text-slate-200 dark:hover:border-slate-600 dark:hover:text-white'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Device Frame: {deviceFrameMode ? 'On' : 'Off'}</span>
            </button>

            {/* Design Blueprint Summary Panel Toggle */}
            <button
              type="button"
              onClick={() => setShowBlueprintPanel((prev) => !prev)}
              aria-pressed={showBlueprintPanel}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                showBlueprintPanel
                  ? 'border-indigo-500 bg-indigo-600 text-white shadow-md shadow-indigo-600/25 ring-2 ring-indigo-400/40'
                  : 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:border-indigo-400 hover:bg-indigo-100 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-300 dark:hover:bg-indigo-900/60'
              }`}
            >
              <Compass className={`h-3.5 w-3.5 ${showBlueprintPanel ? 'text-white' : 'text-indigo-500 dark:text-indigo-400'}`} aria-hidden="true" />
              <span>{showBlueprintPanel ? 'Hide Blueprint Panel' : 'Design Blueprint'}</span>
              {site.blueprint?.visualDirectionLabel && (
                <span className={`hidden sm:inline-block ml-1 rounded-md px-1.5 py-0.5 text-[10px] font-mono font-bold tracking-wider ${
                  showBlueprintPanel
                    ? 'bg-white/20 text-white'
                    : 'bg-indigo-200/60 text-indigo-800 dark:bg-indigo-900/80 dark:text-indigo-200'
                }`}>
                  {site.blueprint.visualDirectionLabel}
                </span>
              )}
            </button>

            {/* SEO & OpenGraph Metadata Editor Button */}
            {(() => {
              const currentSeo = resolveSiteSeo(site);
              const seoHealth = calculateSeoHealthScore(currentSeo);
              return (
                <button
                  type="button"
                  onClick={() => setSeoModalOpen(true)}
                  aria-label="Customize SEO and OpenGraph metadata before exporting"
                  title="Configure search title, meta description, and social share cards"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/80 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition-all hover:border-indigo-400 hover:bg-indigo-100 hover:text-indigo-950 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-300 dark:hover:bg-indigo-900/60 dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                >
                  <Globe className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" aria-hidden="true" />
                  <span>SEO &amp; OpenGraph</span>
                  <span
                    className={`hidden sm:inline-block ml-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-mono font-bold ${
                      seoHealth.status === 'excellent'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                        : seoHealth.status === 'good'
                          ? 'bg-indigo-200/60 text-indigo-800 dark:bg-indigo-900/80 dark:text-indigo-200'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300'
                    }`}
                  >
                    {seoHealth.score}/100
                  </span>
                </button>
              );
            })()}

            {/* Theme & Primary Accent Customizer Button */}
            {(() => {
              const currentTheme = getSiteTheme(site);
              return (
                <button
                  type="button"
                  onClick={() => setThemeModalOpen(true)}
                  aria-label="Customize Theme & Primary Accent Color"
                  title="Pick primary accent color (buttons, headers, links)"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-all hover:border-slate-300 hover:text-slate-950 dark:border-slate-700 dark:bg-[#0B1228] dark:text-slate-200 dark:hover:border-slate-600 dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-white/50 shadow-xs shrink-0"
                    style={{ backgroundColor: currentTheme.hexPrimary }}
                  />
                  <span>Theme &amp; Accent</span>
                  <span className="hidden sm:inline-block ml-0.5 font-mono text-[10px] text-slate-400">
                    {currentTheme.hexPrimary.toUpperCase()}
                  </span>
                </button>
              );
            })()}

            {/* Add Section & Layout Blocks Button */}
            <button
              type="button"
              onClick={() => setAddSectionModalOpen(true)}
              aria-label="Add Section & Layout Blocks"
              title="Manually inject specific layout blocks and reorder sections"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-cyan-200 bg-cyan-50/80 px-3.5 py-2 text-xs font-semibold text-cyan-700 transition-all hover:border-cyan-400 hover:bg-cyan-100 hover:text-cyan-950 dark:border-cyan-900/60 dark:bg-cyan-950/40 dark:text-cyan-300 dark:hover:bg-cyan-900/60 dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <Plus className="h-3.5 w-3.5 text-cyan-500 dark:text-cyan-400" aria-hidden="true" />
              <span>+ Add Section</span>
            </button>

            {/* Motion Control Panel Button */}
            <button
              type="button"
              onClick={() => setMotionModalOpen(true)}
              aria-label="Motion Control Panel"
              title="Configure entrance animation intensity and stagger effects"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/80 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition-all hover:border-indigo-400 hover:bg-indigo-100 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-300 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <Zap className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" aria-hidden="true" />
              <span>Motion Control</span>
            </button>

            {/* Motion Themes Library Button */}
            <button
              type="button"
              onClick={() => setTemplateLibModalOpen(true)}
              aria-label="Motion Themes Library"
              title="Explore MotionSite.ai inspired templates and portfolio themes"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50/80 px-3.5 py-2 text-xs font-semibold text-purple-700 transition-all hover:border-purple-400 hover:bg-purple-100 dark:border-purple-900/60 dark:bg-purple-950/40 dark:text-purple-300 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <Sparkles className="h-3.5 w-3.5 text-purple-500 dark:text-purple-400" aria-hidden="true" />
              <span>Motion Themes</span>
            </button>

            {/* Saved Websites Library Button */}
            <button
              type="button"
              onClick={() => setSavedSitesModalOpen(true)}
              aria-label="View Saved Generated Websites"
              title="Access all websites you have generated"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/80 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition-all hover:border-indigo-400 hover:bg-indigo-100 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-300 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <FolderKanban className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" aria-hidden="true" />
              <span>Saved Sites</span>
            </button>

            {/* Inline Edit Toggle */}
            <button
              type="button"
              onClick={onToggleInlineEdit}
              aria-pressed={inlineEditMode}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                inlineEditMode
                  ? 'border-indigo-500 bg-indigo-600 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:text-slate-950 dark:border-slate-700 dark:bg-[#0B1228] dark:text-slate-200 dark:hover:border-slate-600 dark:hover:text-white'
              }`}
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{inlineEditMode ? 'Editing Text: On' : 'Click Text to Edit'}</span>
            </button>

            {/* Mobile Side Editor Drawer Toggle */}
            <button
              type="button"
              onClick={() => setMobileEditorOpen((prev) => !prev)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 lg:hidden whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-[#0B1228] dark:text-slate-200"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{mobileEditorOpen ? 'Hide Editor' : 'Customize'}</span>
            </button>

            {/* Regenerate */}
            <button
              type="button"
              onClick={onRegenerate}
              disabled={isGenerating}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-400/60 hover:text-slate-950 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-[#0B1228] dark:text-slate-200 dark:hover:text-white"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isGenerating ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Regenerate</span>
            </button>

            {/* View HTML */}
            <button
              type="button"
              onClick={() => setCodeModalOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-950 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-[#0B1228] dark:text-slate-200 dark:hover:border-slate-600 dark:hover:text-white"
            >
              <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>View HTML</span>
            </button>

            {/* Standalone HTML Engine */}
            {onOpenHtmlStudio && (
              <button
                type="button"
                onClick={onOpenHtmlStudio}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-950/40 px-3.5 py-2 text-xs font-semibold text-cyan-300 transition-colors hover:border-cyan-400 hover:text-white whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                title="Open Standalone HTML Studio with 6 unique design directions"
              >
                <Code2 className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                <span>HTML Studio</span>
              </button>
            )}

            {/* Export History */}
            <button
              type="button"
              onClick={() => setExportHistoryModalOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-950 whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-[#0B1228] dark:text-slate-200 dark:hover:border-slate-600 dark:hover:text-white"
            >
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export History</span>
            </button>

            {/* Export Single HTML */}
            <button
              type="button"
              onClick={() => void handleDownloadHtml()}
              disabled={isExportingHtml}
              aria-busy={isExportingHtml}
              className="relative overflow-hidden inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-950 disabled:opacity-80 disabled:cursor-wait whitespace-nowrap shrink-0 cursor-pointer dark:border-slate-700 dark:bg-[#0B1228] dark:text-slate-200 dark:hover:border-slate-600 dark:hover:text-white"
            >
              {isExportingHtml ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-500 dark:text-indigo-400" aria-hidden="true" />
                  <span>Exporting HTML...</span>
                  <motion.span
                    aria-hidden="true"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.35, ease: 'easeOut' }}
                    className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-gradient-to-r from-indigo-500 via-purple-500 to-blue-500"
                  />
                </>
              ) : htmlExported ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" aria-hidden="true" />
                  <span>Exported</span>
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Export HTML</span>
                </>
              )}
            </button>

            {/* Download Full Website Package (.zip) */}
            <button
              type="button"
              onClick={() => void handleDownloadZip()}
              disabled={isExportingZip}
              aria-busy={isExportingZip}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white transition-all hover:brightness-110 disabled:opacity-80 disabled:cursor-wait whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isExportingZip ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Packaging...</span>
                </>
              ) : (
                <>
                  <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download Package (.zip)</span>
                </>
              )}
            </button>
          </div>
        </div>

        {inlineEditMode && (
          <div className="mt-4 rounded-xl border border-indigo-300 bg-indigo-50 px-4 py-2.5 text-xs text-indigo-900 dark:border-indigo-500/35 dark:bg-indigo-950/35 dark:text-indigo-200">
            Click any outlined headline, paragraph, button label, or card inside the preview below
            to edit it directly. Turn off &ldquo;Editing Text&rdquo; anytime to test interactive
            buttons and forms.
          </div>
        )}

        {/* Cinematic Mjolnir-style Divider separating toolbar and preview grid */}
        <CinematicDivider label="WORKSPACE PREVIEW ENGINE" className="my-6" />

        {/* Interactive Design Blueprint Summary Panel */}
        <AnimatePresence>
          {showBlueprintPanel && (
            <motion.div
              initial={{ opacity: 0, height: 0, scale: 0.98 }}
              animate={{ opacity: 1, height: 'auto', scale: 1 }}
              exit={{ opacity: 0, height: 0, scale: 0.98 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="my-6 overflow-hidden"
            >
              <DesignBlueprintView
                site={site}
                onApplyArchetype={handleApplyArchetype}
                onRerunVerification={handleRerunVerification}
                onClose={() => setShowBlueprintPanel(false)}
                variant="panel"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Workspace Grid: Preview + Editor Sidebar */}
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-12">
          {/* Mobile collapsible editor */}
          {mobileEditorOpen && (
            <div className="lg:hidden">
              <PreviewEditorSidebar
                site={site}
                onUpdateSite={onUpdateSite}
                onRefineWithAI={onRefineWithAI}
                onRegenerate={onRegenerate}
                isGenerating={isGenerating}
                onOpenSeoModal={() => setSeoModalOpen(true)}
                onOpenThemeModal={() => setThemeModalOpen(true)}
              />
            </div>
          )}

          {/* Browser Preview Frame */}
          <motion.div
            key={`${site.brandName}-${site.category}-${viewport}-${deviceFrameMode}`}
            initial={{ opacity: 0.75, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-8 xl:col-span-9 flex justify-center"
          >
            {deviceFrameMode && viewport === 'mobile' ? (
              <div className="relative w-full max-w-[400px] rounded-[44px] border-[10px] border-slate-900 bg-slate-950 p-3 shadow-2xl dark:border-slate-800 dark:bg-black">
                <div className="absolute top-2 left-1/2 -translate-x-1/2 h-5 w-28 rounded-full bg-slate-900 z-20 flex items-center justify-center">
                  <div className="h-2 w-12 rounded-full bg-slate-800" />
                  <div className="ml-2 h-2.5 w-2.5 rounded-full bg-slate-800" />
                </div>
                <div className="pt-5 pb-2 px-6 flex items-center justify-between text-[11px] font-semibold text-slate-400 select-none">
                  <span>9:41</span>
                  <div className="flex items-center space-x-1.5">
                    <span>5G</span>
                    <div className="w-4 h-2.5 rounded-xs border border-slate-400 p-0.5 flex items-center">
                      <div className="w-full h-full bg-slate-400 rounded-2xs" />
                    </div>
                  </div>
                </div>
                <div className="overflow-hidden rounded-[32px] bg-white dark:bg-[#070D20] shadow-inner max-h-[720px] overflow-y-auto">
                  <WebsitePreviewRenderer
                    site={site}
                    inlineEditMode={inlineEditMode}
                    onUpdateSite={onUpdateSite}
                  />
                </div>
                <div className="py-2 flex justify-center">
                  <div className="h-1 w-32 rounded-full bg-slate-700/80" />
                </div>
              </div>
            ) : deviceFrameMode && viewport === 'tablet' ? (
              <div className="relative w-full max-w-[780px] rounded-[36px] border-[12px] border-slate-900 bg-slate-950 p-3 shadow-2xl dark:border-slate-800">
                <div className="overflow-hidden rounded-[24px] bg-white dark:bg-[#070D20] shadow-inner max-h-[740px] overflow-y-auto">
                  <WebsitePreviewRenderer
                    site={site}
                    inlineEditMode={inlineEditMode}
                    onUpdateSite={onUpdateSite}
                  />
                </div>
              </div>
            ) : (
              <div
                className={`w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl transition-all duration-200 dark:border-slate-800 dark:bg-[#0B1228] dark:shadow-2xl ${frameWidthClass}`}
              >
                {/* Browser Chrome Header */}
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-100 px-4 py-2.5 dark:border-slate-800 dark:bg-[#0B132B]">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                  </div>
                  <div className="truncate rounded-md border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600 dark:border-slate-800 dark:bg-[#070C1D] dark:text-slate-400">
                    https://{site.brandName.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'mywebsite'}.com
                  </div>
                  <div className="text-xs text-slate-500 capitalize">{viewport}</div>
                </div>

                {/* Actual Interactive Preview */}
                <div className="max-h-[760px] overflow-y-auto">
                  <WebsitePreviewRenderer
                    site={site}
                    inlineEditMode={inlineEditMode}
                    onUpdateSite={onUpdateSite}
                  />
                </div>
              </div>
            )}
          </motion.div>

          {/* Desktop Editor Sidebar */}
          <div className="hidden lg:block lg:col-span-4 xl:col-span-3 lg:sticky lg:top-20">
            <PreviewEditorSidebar
              site={site}
              onUpdateSite={onUpdateSite}
              onRefineWithAI={onRefineWithAI}
              onRegenerate={onRegenerate}
              isGenerating={isGenerating}
              onOpenSeoModal={() => setSeoModalOpen(true)}
              onOpenThemeModal={() => setThemeModalOpen(true)}
            />
          </div>
        </div>
      </div>

      {/* Export HTML Code Modal */}
      {codeModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Exported HTML website code"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#0B1228]">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Ready-to-Launch HTML File
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Save this file as <code className="font-code text-slate-800 dark:text-slate-200">index.html</code> and
                  open it in any web browser.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCodeModalOpen(false)}
                aria-label="Close code modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-auto bg-slate-950 p-4">
              <pre className="font-code text-xs leading-relaxed text-slate-300 whitespace-pre-wrap break-words">
                {exportedHtml}
              </pre>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 px-5 py-3.5 dark:border-slate-800">
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#111B3B] dark:text-white dark:hover:bg-[#172550] cursor-pointer"
              >
                {copiedCode ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy HTML
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => void handleDownloadHtml()}
                disabled={isExportingHtml}
                aria-busy={isExportingHtml}
                className="relative overflow-hidden inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-80 disabled:cursor-wait cursor-pointer"
              >
                {isExportingHtml ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>Exporting HTML...</span>
                    <motion.span
                      aria-hidden="true"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.35, ease: 'easeOut' }}
                      className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-white/80"
                    />
                  </>
                ) : htmlExported ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Exported</span>
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Export HTML</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Export History Modal */}
      <ExportHistoryModal
        isOpen={exportHistoryModalOpen}
        onClose={() => setExportHistoryModalOpen(false)}
        onRevert={onRevertSite}
      />

      {/* SEO & OpenGraph Metadata Editor Modal */}
      <SeoMetadataEditorModal
        site={site}
        isOpen={seoModalOpen}
        onClose={() => setSeoModalOpen(false)}
        onSave={(updatedSeo) => {
          onUpdateSite((prev) => ({
            ...prev,
            seo: updatedSeo,
          }));
        }}
        onExportHtml={() => void handleDownloadHtml()}
        onExportZip={() => void handleDownloadZip()}
      />

      {/* Theme & Primary Accent Customizer Modal */}
      <ThemeCustomizerModal
        site={site}
        isOpen={themeModalOpen}
        onClose={() => setThemeModalOpen(false)}
        onUpdateSite={onUpdateSite}
      />

      {/* Add Section & Layout Blocks Modal */}
      <AddSectionModal
        isOpen={addSectionModalOpen}
        onClose={() => setAddSectionModalOpen(false)}
        site={site}
        onUpdateSite={onUpdateSite}
      />

      {/* Motion Control Panel Modal */}
      <MotionControlPanel
        isOpen={motionModalOpen}
        onClose={() => setMotionModalOpen(false)}
        site={site}
        onUpdateSite={onUpdateSite}
      />

      {/* Motion Themes & Portfolio Library Modal */}
      <TemplateLibraryModal
        isOpen={templateLibModalOpen}
        onClose={() => setTemplateLibModalOpen(false)}
        onSelectTemplate={(newSite) => {
          onUpdateSite(() => newSite);
        }}
      />

      {/* Saved Websites Library Modal */}
      <SavedWebsitesModal
        isOpen={savedSitesModalOpen}
        onClose={() => setSavedSitesModalOpen(false)}
        onLoadSite={(newSite) => {
          onUpdateSite(() => newSite);
        }}
      />
    </section>
  );
}
