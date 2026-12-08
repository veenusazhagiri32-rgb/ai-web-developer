import { motion } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  FolderKanban,
  GraduationCap,
  LayoutGrid,
  Loader2,
  ShoppingBag,
  Wand2,
  Sparkles,
  Layers,
  Monitor,
  Code2,
  Gamepad2,
  Gauge,
  Mic,
  MapPin,
  Zap,
} from 'lucide-react';
import { useState, type RefObject } from 'react';
import { ThorLightningCanvas } from './ThorLightningCanvas';
import { ThorEpicHeroBanner } from './ThorEpicHeroBanner';
import { AsgardianStormbreakerIntro } from './AsgardianStormbreakerIntro';
import { CinematicParticleOverlay } from './CinematicParticleOverlay';
import { ValkyrieAudioMood } from './ValkyrieAudioMood';
import {
  CATEGORY_DESCRIPTIONS,
  PROMPT_INSPIRATIONS,
  WEBSITE_CATEGORIES,
} from '../data/starterTemplates';
import type { StudioModuleId } from '../types/studio';
import type { WebsiteCategory } from '../types/website';

interface HeroBuilderProps {
  prompt: string;
  onPromptChange: (value: string) => void;
  selectedCategory: WebsiteCategory;
  onSelectCategory: (category: WebsiteCategory) => void;
  onGenerateAI: () => void;
  onGeneratePrototype: () => void;
  onOpenDashboard: () => void;
  onOpenModule: (moduleId: StudioModuleId) => void;
  isGenerating: boolean;
  loadingStage: string;
  errorMessage: string | null;
  errorCode: string | null;
  aiConfigured: boolean | null;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
}

const CATEGORY_ICONS: Record<WebsiteCategory, typeof Briefcase> = {
  'Creative Studio': Sparkles,
  'Modern SaaS': Monitor,
  Portfolio: FolderKanban,
  Agency: Layers,
  Business: Briefcase,
  Education: GraduationCap,
  'E-commerce': ShoppingBag,
  Blog: BookOpen,
  Gaming: Gamepad2,
};

export function HeroBuilder({
  prompt,
  onPromptChange,
  selectedCategory,
  onSelectCategory,
  onGenerateAI,
  onGeneratePrototype,
  onOpenDashboard,
  onOpenModule,
  isGenerating,
  loadingStage,
  errorMessage,
  errorCode,
  aiConfigured,
  textareaRef,
}: HeroBuilderProps) {
  const inspirations = PROMPT_INSPIRATIONS[selectedCategory];
  const [selectedDirection, setSelectedDirection] = useState<string>('cinematic');
  const [motionIntensity, setMotionIntensity] = useState<'gentle' | 'balanced' | 'high-motion'>('balanced');

  return (
    <section
      id="builder"
      className="relative overflow-hidden border-b border-neutral-900 bg-[#020204] pb-24 pt-12 sm:pb-32 sm:pt-16 text-white"
    >
      {/* Thor Lightning Canvas Background */}
      <ThorLightningCanvas />
      <AsgardianStormbreakerIntro />
      <CinematicParticleOverlay />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Status & Main Hero Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Hero Text & 3 Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 space-y-6 relative z-10"
          >
            {/* Thor Thunder Badge */}
            <div className="inline-flex items-center space-x-2.5 rounded-full bg-black/85 px-4 py-1.5 text-xs font-bold text-[#FFE600] border border-[#FFE600]/40 shadow-lg shadow-[#FFE600]/20 backdrop-blur-md">
              <span className="flex h-2 w-2 rounded-full bg-[#FFE600] animate-ping" />
              <span>⚡ THOR ODINSON ASGARDIAN THUNDER MODE</span>
              <span className="text-neutral-600">·</span>
              <span className="text-[#FF073A] font-bold">Mjolnir Active</span>
            </div>

            {/* Main Title with Chrome Silvers and Laser Crimson Red Split */}
            <h1
              className="font-display font-extrabold tracking-tight [text-wrap:balance]"
              style={{ fontSize: 'clamp(2.75rem, 5vw, 4.5rem)', lineHeight: 1.05 }}
            >
              <span className="bg-gradient-to-r from-slate-100 via-slate-300 to-slate-400 bg-clip-text text-transparent">
                Build Your
              </span>{' '}
              <span className="text-[#FF073A] drop-shadow-[0_0_20px_rgba(255,7,58,0.5)]">
                Dream Website
              </span>{' '}
              <span className="bg-gradient-to-r from-slate-200 via-slate-300 to-slate-400 bg-clip-text text-transparent">
                with AI
              </span>
            </h1>

            {/* Subtitle */}
            <p className="max-w-xl text-base sm:text-lg leading-relaxed text-neutral-300">
              Create stunning websites in minutes. No coding skills required.
            </p>

            {/* 3 Reference Buttons with Cerulean & Neon Rose styling */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onOpenDashboard}
                className="inline-flex min-h-[46px] items-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#007BA7] via-[#0088FF] to-[#FF007F] px-5 py-2.5 text-xs font-bold text-white shadow-xl shadow-[#0088FF]/30 transition-all hover:scale-105 active:scale-95 cursor-pointer"
              >
                <LayoutGrid className="h-4 w-4" />
                <span>Explore 13 AI Tools in Dashboard</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => onOpenModule('chatbot')}
                className="inline-flex min-h-[46px] items-center gap-2.5 rounded-2xl border border-[#FF007F]/40 bg-neutral-950/80 px-4.5 py-2.5 text-xs font-semibold text-[#FF007F] shadow-lg backdrop-blur-md transition-all hover:bg-neutral-900 hover:scale-105 cursor-pointer"
              >
                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FF007F] text-white">
                  <Mic className="h-3 w-3 animate-pulse" />
                </div>
                <span>Ask Veenus AI</span>
                <div className="flex items-center gap-0.5 px-1.5 opacity-80">
                  <span className="h-2 w-0.5 bg-[#FF007F] animate-pulse" />
                  <span className="h-3.5 w-0.5 bg-[#0088FF] animate-pulse delay-75" />
                  <span className="h-2.5 w-0.5 bg-[#FF007F] animate-pulse delay-150" />
                </div>
              </button>

              <button
                type="button"
                onClick={() => onOpenModule('maps')}
                className="inline-flex min-h-[46px] items-center gap-2.5 rounded-2xl border border-neutral-800 bg-neutral-900/90 px-4.5 py-2.5 text-xs font-semibold text-neutral-200 shadow-lg backdrop-blur-md transition-all hover:border-[#0088FF]/50 hover:text-white hover:scale-105 cursor-pointer"
              >
                <MapPin className="h-4 w-4 text-[#0088FF]" />
                <span>Google Maps Studio</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenModule('html-builder')}
                className="inline-flex min-h-[46px] items-center gap-2.5 rounded-2xl border border-cyan-500/40 bg-neutral-900/90 px-4.5 py-2.5 text-xs font-semibold text-cyan-300 shadow-lg backdrop-blur-md transition-all hover:border-cyan-400 hover:text-white hover:scale-105 cursor-pointer"
              >
                <Code2 className="h-4 w-4 text-cyan-400" />
                <span>HTML Site Studio</span>
              </button>
            </div>

            {/* Valkyrie Audio Mood Component (Asgardian Ambient Soundscape) */}
            <ValkyrieAudioMood onOpenMusicStudio={() => onOpenModule('music')} className="mt-2" />
          </motion.div>

          {/* Right Column: Clean Studio Interface Preview Frame (Static, Zero 3D Dynamics) */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 hidden lg:block relative"
          >
            <div className="relative rounded-2xl border border-neutral-800 bg-[#090C15]/95 p-5 shadow-2xl backdrop-blur-xl">
              {/* Window Chrome Header */}
              <div className="flex items-center justify-between border-b border-neutral-800/80 pb-3 mb-4">
                <div className="flex items-center space-x-2">
                  <span className="h-3 w-3 rounded-full bg-[#FF073A]/80 inline-block" />
                  <span className="h-3 w-3 rounded-full bg-amber-500/80 inline-block" />
                  <span className="h-3 w-3 rounded-full bg-emerald-500/80 inline-block" />
                </div>
                <div className="rounded-md bg-neutral-900/90 px-3 py-1 text-[11px] font-mono text-neutral-400 border border-neutral-800 flex items-center gap-1.5">
                  <Monitor className="h-3 w-3 text-neutral-500" />
                  <span>buildsmart.ai/preview</span>
                </div>
                <span className="text-[10px] font-mono text-[#0088FF] uppercase tracking-wider font-semibold">
                  Studio Active
                </span>
              </div>

              {/* Inner Preview Surface */}
              <div className="space-y-4">
                {/* Visual Banner Preview */}
                <div className="relative h-44 rounded-xl overflow-hidden border border-neutral-800 bg-gradient-to-br from-neutral-900 via-[#07090E] to-neutral-950 p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono tracking-widest uppercase text-neutral-400 flex items-center gap-1.5">
                      <Layers className="h-3 w-3 text-[#0088FF]" />
                      Live Composition
                    </span>
                    <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-800/60 px-2 py-0.5 rounded font-semibold">
                      2.4s AI Render
                    </span>
                  </div>

                  <div>
                    <div className="text-xs font-mono text-[#0088FF] uppercase tracking-wider mb-1">
                      Universal Portfolio &amp; Site Engine
                    </div>
                    <div className="font-display text-lg font-bold text-white tracking-tight">
                      Production-Grade Architecture
                    </div>
                  </div>
                </div>

                {/* Feature Chips / Specs */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl border border-neutral-800/90 bg-neutral-900/60 p-2.5">
                    <div className="text-[10px] font-mono uppercase text-neutral-400 flex items-center gap-1">
                      <Sparkles className="h-2.5 w-2.5 text-[#FF073A]" />
                      Design Engine
                    </div>
                    <div className="font-bold text-white text-xs mt-0.5">Creative Intelligence</div>
                  </div>
                  <div className="rounded-xl border border-neutral-800/90 bg-neutral-900/60 p-2.5">
                    <div className="text-[10px] font-mono uppercase text-neutral-400 flex items-center gap-1">
                      <Code2 className="h-2.5 w-2.5 text-[#0088FF]" />
                      Code Output
                    </div>
                    <div className="font-bold text-white text-xs mt-0.5">Clean TypeScript + CSS</div>
                  </div>
                </div>

                {/* Status Bar */}
                <div className="flex items-center justify-between pt-1 text-[11px] text-neutral-400 border-t border-neutral-800/60">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    13 Integrated AI Modules
                  </span>
                  <span className="font-mono text-neutral-500">Taste-Curated v4.0</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Thor Epic Hero Banner with 1s rhythmic CSS lightning */}
        <ThorEpicHeroBanner />

        {/* Website Category Selector Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="mt-16 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white">
                Choose your website category
              </h2>
              <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
                Start with a category or explore all options
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenDashboard}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0088FF] hover:text-[#FF007F] transition-colors cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Category Cards Carousel Row */}
          <div className="relative">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {WEBSITE_CATEGORIES.map((category) => {
                const Icon = CATEGORY_ICONS[category];
                const isActive = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => onSelectCategory(category)}
                    className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-4 text-left transition-all duration-200 cursor-pointer min-h-[110px] ${
                      isActive
                        ? 'border-[#FF007F] bg-gradient-to-br from-[#007BA7] via-[#0088FF] to-[#FF007F] text-white shadow-xl shadow-[#FF007F]/30 ring-2 ring-[#FF007F]/60 scale-102'
                        : 'border-neutral-800 bg-neutral-900/80 text-neutral-200 hover:border-[#0088FF]/50 hover:bg-neutral-900'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${isActive ? 'bg-white/20 text-white' : 'bg-neutral-950 text-[#0088FF] border border-[#0088FF]/30'}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className={`flex h-6 w-6 items-center justify-center rounded-full transition-transform group-hover:translate-x-0.5 ${isActive ? 'bg-white text-neutral-950' : 'bg-neutral-800 text-neutral-300'}`}>
                        <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                    <div>
                      <h3 className="font-display text-sm font-bold text-white mt-3">
                        {category}
                      </h3>
                      <p className={`text-[11px] mt-0.5 truncate ${isActive ? 'text-white/90' : 'text-neutral-400'}`}>
                        {CATEGORY_DESCRIPTIONS[category].split('&')[0]}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* Prompt Studio Card (Glassmorphism Panel in Jet Black) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="mt-10 rounded-3xl border border-neutral-800 bg-neutral-950/90 p-6 shadow-2xl shadow-black/80 backdrop-blur-xl sm:p-8 section-morph-container section-morph-enter"
        >
          {/* Step 2: Description Input */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="website-description-input"
                className="text-sm font-bold text-white flex items-center gap-2"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-r from-[#0088FF] to-[#FF007F] text-white text-xs font-bold">✨</span>
                <span>Describe the website you want to build</span>
              </label>
              <span className="text-xs text-neutral-400 tabular-nums">
                {prompt.trim().length} characters
              </span>
            </div>

            <textarea
              ref={textareaRef}
              id="website-description-input"
              rows={4}
              value={prompt}
              onChange={(e) => onPromptChange(e.target.value)}
              placeholder={`Example: ${inspirations[0]}`}
              className="mt-3 w-full resize-y rounded-2xl border border-neutral-800 bg-black px-4 py-3.5 text-base text-white placeholder-neutral-500 transition-colors focus:border-[#0088FF] focus:outline-none focus:ring-2 focus:ring-[#0088FF]/30"
            />

            {/* Beginner Quick-Fill Ideas */}
            <div className="mt-4">
              <p className="text-xs font-semibold text-neutral-400">
                Not sure what to write? Try one of these {selectedCategory.toLowerCase()} ideas:
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {inspirations.map((idea, index) => (
                  <button
                    key={idea}
                    type="button"
                    onClick={() => onPromptChange(idea)}
                    className="rounded-xl border border-neutral-800 bg-neutral-900 px-3.5 py-2 text-left text-xs font-medium text-neutral-300 transition-colors hover:border-[#FF007F]/60 hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0088FF]"
                  >
                    Idea {index + 1}: {idea.length > 62 ? `${idea.slice(0, 62)}...` : idea}
                  </button>
                ))}
              </div>
            </div>

            {/* Beginner-Friendly Motion & Design Controls */}
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-neutral-800 bg-neutral-900/40 p-4">
              <div>
                <label className="text-xs font-bold text-neutral-300 flex items-center gap-1.5 mb-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
                  <span>Visual Direction &amp; Style</span>
                </label>
                <select
                  value={selectedDirection}
                  onChange={(e) => {
                    const dir = e.target.value;
                    setSelectedDirection(dir);
                    if (!prompt.includes(dir)) {
                      onPromptChange(`${prompt.trim()} in ${dir} style with motion-first layout`);
                    }
                  }}
                  className="w-full rounded-xl border border-neutral-800 bg-neutral-950 p-2.5 text-xs text-white focus:border-cyan-500 focus:outline-none"
                >
                  <option value="cinematic">Cinematic Dark (Immersive aura, luminous accents, deep obsidian)</option>
                  <option value="editorial">Editorial Luxury (Refined serifs, high-contrast monochrome, generous whitespace)</option>
                  <option value="modern-saas">Modern SaaS (Bento grids, product metrics, interactive tabs)</option>
                  <option value="minimal-architecture">Minimal Architecture (Clean grid lines, disciplined sans, raw stone)</option>
                  <option value="bold-brutalist">Bold Brutalist (Heavy condensed type, offset borders, high contrast)</option>
                  <option value="creative-studio">Creative Studio (Avant-garde agency, media bento, interactive reels)</option>
                  <option value="futuristic-3d">Futuristic 3D &amp; Tech (Spatial canvas, telemetry monospace, cyber accents)</option>
                  <option value="warm-organic">Warm Organic (Earth tones, natural textures, holistic warmth)</option>
                </select>
                <p className="mt-1 text-[11px] text-neutral-400">
                  Beginner tip: Sets your typography pairing, color distribution, and section hierarchy.
                </p>
              </div>

              <div>
                <label className="text-xs font-bold text-neutral-300 flex items-center gap-1.5 mb-1.5">
                  <Zap className="h-3.5 w-3.5 text-[#0088FF]" />
                  <span>Motion &amp; Interaction Intensity</span>
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'gentle', label: 'Gentle', desc: 'Subtle hover & smooth fades' },
                      { id: 'balanced', label: 'Balanced', desc: 'Kinetic hero & bento depth' },
                      { id: 'high-motion', label: 'High Kinetic', desc: 'Continuous marquee & reveals' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMotionIntensity(m.id)}
                      className={`rounded-xl border p-2 text-center transition cursor-pointer ${
                        motionIntensity === m.id
                          ? 'border-cyan-400 bg-cyan-500/20 text-white'
                          : 'border-neutral-800 bg-neutral-950 text-neutral-400 hover:text-white'
                      }`}
                    >
                      <div className="text-xs font-bold">{m.label}</div>
                      <div className="text-[10px] opacity-70 mt-0.5 leading-tight">{m.desc}</div>
                    </button>
                  ))}
                </div>
                <p className="mt-1 text-[11px] text-neutral-400">
                  Accessible and performant across mobile and desktop.
                </p>
              </div>
            </div>
          </div>

          {/* Error, Fallback Info, or Missing Key Helper */}
          {errorMessage && (
            <div
              role="status"
              className={`mt-6 rounded-2xl border p-4 text-sm ${
                errorCode === 'FALLBACK_PROTOTYPE'
                  ? 'border-emerald-500/35 bg-emerald-950/30 text-emerald-100'
                  : 'border-amber-500/35 bg-amber-950/30 text-amber-100'
              }`}
            >
              <p className="font-medium">{errorMessage}</p>
              {errorCode === 'MISSING_API_KEY' && (
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onGeneratePrototype}
                    className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 cursor-pointer"
                  >
                    Use Built-in Instant Prototype
                  </button>
                  <a
                    href="#setup-guide"
                    className="text-xs font-medium text-amber-200 underline underline-offset-4 hover:text-white"
                  >
                    See how to add your Gemini API key
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Action Bar */}
          <div className="mt-8 flex flex-col gap-4 border-t border-neutral-800 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs text-neutral-400">
              {aiConfigured === false ? (
                <span>
                  Prototype mode ready · Add <code className="font-code text-neutral-200">GEMINI_API_KEY</code> in Settings &gt; Secrets for live AI
                </span>
              ) : (
                <span>
                  Generates a responsive, editable preview you can customize or export as HTML
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onGeneratePrototype}
                disabled={isGenerating}
                className="inline-flex min-h-[46px] items-center justify-center rounded-2xl border border-neutral-800 bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-neutral-200 transition-all hover:border-neutral-700 hover:bg-neutral-800 hover:text-white disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0088FF]"
              >
                Instant Prototype
              </button>

              <button
                type="button"
                onClick={onGenerateAI}
                disabled={isGenerating}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#007BA7] via-[#0088FF] to-[#FF007F] px-7 py-2.5 text-sm font-bold text-white shadow-xl shadow-[#FF007F]/30 transition-all duration-150 hover:brightness-110 active:scale-[0.99] disabled:opacity-70 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF007F]"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>{loadingStage || 'Generating Website...'}</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="h-4 w-4" aria-hidden="true" />
                    <span>Generate Website</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>

        {/* Bottom Scroll Indicator & Footer branding */}
        <div className="mt-16 text-center space-y-2">
          <div className="inline-flex items-center justify-center h-8 w-8 rounded-full border border-neutral-800 bg-neutral-900/60 text-neutral-400 animate-bounce">
            ↓
          </div>
          <div className="text-xs text-neutral-400 font-medium">Scroll to explore more</div>
          <div className="flex items-center justify-center gap-6 pt-4 text-xs font-semibold text-neutral-500">
            <span>Build. Innovate. Grow.</span>
            <span>·</span>
            <span className="text-[#FF007F]">Powered by AI</span>
          </div>
        </div>
      </div>

      {/* Cinematic Section Morphing Divider */}
      <div className="section-morph-divider absolute bottom-0 left-0 right-0" />
    </section>
  );
}
