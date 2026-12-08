import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Palette,
  Check,
  Sparkles,
  Sun,
  Moon,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  Sliders,
  Eye,
} from 'lucide-react';
import type { ColorThemeId, GeneratedWebsiteData } from '../types/website';
import { COLOR_THEMES } from '../data/starterTemplates';
import {
  CURATED_ACCENT_PALETTES,
  getContrastRating,
  getContrastRatio,
  getLuminance,
  getSiteTheme,
  isValidHex,
  normalizeHex,
  synthesizeSecondaryColor,
} from '../utils/themeUtils';

interface ThemeCustomizerModalProps {
  site: GeneratedWebsiteData;
  isOpen: boolean;
  onClose: () => void;
  onUpdateSite: (updater: (prev: GeneratedWebsiteData) => GeneratedWebsiteData) => void;
}

export function ThemeCustomizerModal({
  site,
  isOpen,
  onClose,
  onUpdateSite,
}: ThemeCustomizerModalProps) {
  const currentTheme = getSiteTheme(site);
  const [selectedHex, setSelectedHex] = useState(
    site.customAccentColor || currentTheme.hexPrimary
  );
  const [hexInput, setHexInput] = useState(
    site.customAccentColor || currentTheme.hexPrimary
  );
  const [selectedBaseTheme, setSelectedBaseTheme] = useState<ColorThemeId>(site.themeId);
  const [darkPreview, setDarkPreview] = useState(site.darkPreview);
  const [activeTab, setActiveTab] = useState<'accent' | 'presets'>('accent');

  useEffect(() => {
    if (isOpen) {
      const activeHex = site.customAccentColor || currentTheme.hexPrimary;
      setSelectedHex(activeHex);
      setHexInput(activeHex);
      setSelectedBaseTheme(site.themeId);
      setDarkPreview(site.darkPreview);
    }
  }, [isOpen, site, currentTheme.hexPrimary]);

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

  const valid = isValidHex(hexInput);
  const normalized = valid ? normalizeHex(hexInput) : selectedHex;
  const secondary = synthesizeSecondaryColor(normalized);
  const lum = getLuminance(normalized);
  const contrastOnDark = getContrastRatio(normalized, '#090F22');
  const contrastOnLight = getContrastRatio(normalized, '#FFFFFF');
  const darkRating = getContrastRating(contrastOnDark);
  const lightRating = getContrastRating(contrastOnLight);
  const contrastText = lum > 0.65 ? '#090D18' : '#FFFFFF';

  const handleApplyColor = (hex: string) => {
    if (isValidHex(hex)) {
      const norm = normalizeHex(hex);
      setSelectedHex(norm);
      setHexInput(norm);
      onUpdateSite((prev) => ({
        ...prev,
        customAccentColor: norm,
        customSecondaryColor: synthesizeSecondaryColor(norm),
      }));
    }
  };

  const handleSelectPresetTheme = (themeId: ColorThemeId) => {
    setSelectedBaseTheme(themeId);
    const preset = COLOR_THEMES[themeId];
    if (preset) {
      setSelectedHex(preset.hexPrimary);
      setHexInput(preset.hexPrimary);
      onUpdateSite((prev) => ({
        ...prev,
        themeId,
        customAccentColor: preset.hexPrimary,
        customSecondaryColor: preset.hexSecondary,
      }));
    }
  };

  const handleResetToDefault = () => {
    const defaultTheme = COLOR_THEMES[site.themeId] || COLOR_THEMES['hyper-orange'];
    setSelectedHex(defaultTheme.hexPrimary);
    setHexInput(defaultTheme.hexPrimary);
    onUpdateSite((prev) => {
      const next = { ...prev };
      delete next.customAccentColor;
      delete next.customSecondaryColor;
      return next;
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="theme-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-black/80 backdrop-blur-md"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="relative flex flex-col w-full max-w-4xl max-h-[92vh] rounded-3xl border border-slate-700/80 bg-[#090D1A] text-slate-100 shadow-2xl overflow-hidden"
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#0C1224] px-6 py-4.5">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl shadow-md border"
              style={{
                backgroundColor: `${normalized}25`,
                borderColor: `${normalized}60`,
                color: normalized,
              }}
            >
              <Palette className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 id="theme-modal-title" className="font-display text-lg font-bold text-white">
                  Theme Customizer &amp; Accent Palette
                </h2>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-mono font-bold"
                  style={{
                    backgroundColor: `${normalized}20`,
                    color: normalized,
                    border: `1px solid ${normalized}40`,
                  }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: normalized }}
                  />
                  {normalized.toUpperCase()}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Choose a primary accent color to automatically style all buttons, headers, links, and badges.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Theme Customizer"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-800/60 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-slate-800 bg-[#080B16] px-6">
          <button
            type="button"
            onClick={() => setActiveTab('accent')}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'accent'
                ? 'border-indigo-500 text-white bg-indigo-950/20'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Palette className="h-3.5 w-3.5 text-indigo-400" />
            <span>Primary Accent Color Picker</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('presets')}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'presets'
                ? 'border-indigo-500 text-white bg-indigo-950/20'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sliders className="h-3.5 w-3.5 text-indigo-400" />
            <span>Preset Color Themes ({Object.keys(COLOR_THEMES).length})</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'accent' ? (
            <div className="space-y-6">
              {/* Custom Picker Strip */}
              <div className="rounded-2xl border border-slate-800 bg-[#070A14] p-4.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <input
                      type="color"
                      value={normalized}
                      onChange={(e) => handleApplyColor(e.target.value)}
                      className="h-12 w-12 rounded-xl cursor-pointer border-2 border-slate-600 bg-transparent p-0.5"
                      title="Click to open color wheel"
                    />
                  </div>
                  <div>
                    <label htmlFor="hex-code-input" className="text-xs font-bold text-slate-300 block">
                      Custom HEX Code
                    </label>
                    <div className="mt-1 flex items-center gap-2">
                      <input
                        id="hex-code-input"
                        type="text"
                        value={hexInput}
                        onChange={(e) => {
                          setHexInput(e.target.value);
                          if (isValidHex(e.target.value)) {
                            handleApplyColor(e.target.value);
                          }
                        }}
                        placeholder="#ea580c"
                        className="w-28 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-white focus:border-indigo-500 focus:outline-none"
                      />
                      {valid ? (
                        <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
                          <Check className="h-3 w-3" /> Valid
                        </span>
                      ) : (
                        <span className="text-[11px] font-mono text-rose-400 flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" /> Invalid
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* WCAG Contrast Ratings */}
                <div className="flex items-center gap-4 text-xs font-mono">
                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-2.5">
                    <div className="text-[10px] text-slate-400 uppercase">vs Dark Canvas</div>
                    <div className="flex items-center gap-1.5 font-bold mt-0.5">
                      <ShieldCheck
                        className={`h-3.5 w-3.5 ${
                          darkRating.passesAA ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      />
                      <span className={darkRating.passesAA ? 'text-emerald-300' : 'text-amber-300'}>
                        {darkRating.scoreText}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-2.5">
                    <div className="text-[10px] text-slate-400 uppercase">vs Light Canvas</div>
                    <div className="flex items-center gap-1.5 font-bold mt-0.5">
                      <ShieldCheck
                        className={`h-3.5 w-3.5 ${
                          lightRating.passesAA ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      />
                      <span className={lightRating.passesAA ? 'text-emerald-300' : 'text-amber-300'}>
                        {lightRating.scoreText}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Curated Accent Palettes Grid */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Designer-Curated Accent Palettes
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Click any swatch to apply immediately
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {CURATED_ACCENT_PALETTES.map((palette) => {
                    const isSelected =
                      normalized.toLowerCase() === palette.hex.toLowerCase();
                    return (
                      <button
                        key={palette.hex}
                        type="button"
                        onClick={() => handleApplyColor(palette.hex)}
                        className={`group relative flex flex-col justify-between rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'border-indigo-400 ring-2 ring-indigo-500/50 bg-[#0F162B] shadow-lg'
                            : 'border-slate-800 hover:border-slate-700 bg-[#0B0F1E] hover:bg-[#0D1326]'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2.5">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-6 w-6 rounded-lg shadow-inner border border-white/20"
                              style={{ backgroundColor: palette.hex }}
                            />
                            <span
                              className="h-3 w-3 rounded-full opacity-60"
                              style={{ backgroundColor: palette.secondaryHex }}
                            />
                          </div>
                          {isSelected && (
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white">
                              <Check className="h-3 w-3" />
                            </span>
                          )}
                        </div>
                        <div>
                          <div className="font-semibold text-xs text-white group-hover:text-indigo-200 transition-colors">
                            {palette.name}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                            {palette.hex.toUpperCase()} · {palette.category}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            /* TAB 2: Base Theme Presets */
            <div className="space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300 block">
                Standard Base Themes
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(Object.keys(COLOR_THEMES) as ColorThemeId[]).map((themeKey) => {
                  const t = COLOR_THEMES[themeKey];
                  const isSelected = selectedBaseTheme === themeKey;
                  return (
                    <button
                      key={themeKey}
                      type="button"
                      onClick={() => handleSelectPresetTheme(themeKey)}
                      className={`flex items-center justify-between rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'border-indigo-400 bg-[#0F162B] ring-2 ring-indigo-500/40 shadow-lg'
                          : 'border-slate-800 hover:border-slate-700 bg-[#0B0F1E]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`h-8 w-8 rounded-xl shadow-md border border-white/20 bg-gradient-to-tr ${t.swatchClass}`}
                        />
                        <div>
                          <div className="font-bold text-xs text-white">{t.name}</div>
                          <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                            Primary: {t.hexPrimary.toUpperCase()}
                          </div>
                        </div>
                      </div>
                      {isSelected && (
                        <span className="rounded-full bg-indigo-600/30 text-indigo-400 border border-indigo-500/50 px-2.5 py-0.5 text-[11px] font-bold">
                          Active
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Live Component Element Sandbox Preview */}
          <div className="rounded-2xl border border-slate-800 bg-[#060914] p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4" style={{ color: normalized }} />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Live Element Preview (Buttons, Headers, Links &amp; Badges)
                </span>
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                Instantly syncs with active site
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
              {/* Preview 1: Buttons */}
              <div className="space-y-2.5">
                <div className="text-[11px] font-mono uppercase text-slate-400">1. Buttons</div>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    style={{
                      backgroundColor: normalized,
                      color: contrastText,
                      boxShadow: `0 4px 14px ${normalized}40`,
                    }}
                    className="rounded-xl px-4 py-2.5 text-xs font-bold transition-all hover:brightness-110 active:scale-95 cursor-pointer text-center"
                  >
                    Primary CTA Button
                  </button>
                  <button
                    type="button"
                    style={{
                      borderColor: `${normalized}60`,
                      color: normalized,
                      backgroundColor: `${normalized}12`,
                    }}
                    className="rounded-xl border px-4 py-2 text-xs font-semibold hover:bg-white/5 transition-colors cursor-pointer text-center"
                  >
                    Secondary Outlined
                  </button>
                </div>
              </div>

              {/* Preview 2: Headers & Eyebrows */}
              <div className="space-y-2">
                <div className="text-[11px] font-mono uppercase text-slate-400">2. Headers &amp; Eyebrows</div>
                <div className="space-y-1">
                  <div
                    className="text-[10px] font-mono uppercase tracking-widest font-bold"
                    style={{ color: normalized }}
                  >
                    ✦ {site.category.toUpperCase()} · VOLUME 01
                  </div>
                  <h3 className="font-display text-base font-bold text-white tracking-tight">
                    {site.brandName || 'Modern Web Architecture'}
                  </h3>
                  <div
                    className="w-12 h-1 rounded-full"
                    style={{ backgroundColor: normalized }}
                  />
                </div>
              </div>

              {/* Preview 3: Links & Badges */}
              <div className="space-y-2.5">
                <div className="text-[11px] font-mono uppercase text-slate-400">3. Links &amp; Badges</div>
                <div className="space-y-2">
                  <div>
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border"
                      style={{
                        backgroundColor: `${normalized}18`,
                        borderColor: `${normalized}40`,
                        color: normalized,
                      }}
                    >
                      <Sparkles className="h-3 w-3" />
                      Dynamic Color Scheme
                    </span>
                  </div>
                  <div>
                    <a
                      href="#preview"
                      onClick={(e) => e.preventDefault()}
                      style={{ color: normalized }}
                      className="inline-flex items-center gap-1 text-xs font-bold hover:underline cursor-pointer"
                    >
                      <span>Explore generated machine</span>
                      <ArrowRight className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-[#0C1224] px-6 py-4">
          <button
            type="button"
            onClick={handleResetToDefault}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Reset to Theme Default</span>
          </button>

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
              onClick={() => {
                handleApplyColor(selectedHex);
                onClose();
              }}
              style={{
                backgroundColor: normalized,
                color: contrastText,
                boxShadow: `0 4px 14px ${normalized}40`,
              }}
              className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold hover:brightness-110 active:scale-95 transition-all cursor-pointer"
            >
              <Check className="h-4 w-4" />
              <span>Apply Color Scheme</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
