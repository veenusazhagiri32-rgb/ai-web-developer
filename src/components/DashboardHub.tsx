import {
  ArrowLeft,
  ArrowRight,
  AudioLines,
  Bot,
  Box,
  Code2,
  Database,
  Film,
  Globe,
  Image as ImageIcon,
  MapPin,
  Mic,
  Music,
  Search,
  UserCheck,
  Video,
} from 'lucide-react';
import type { CapabilitiesResponse, StudioModuleId } from '../types/studio';

interface DashboardHubProps {
  capabilities: CapabilitiesResponse | null;
  onSelectModule: (moduleId: StudioModuleId) => void;
  onOpenBuilder: () => void;
}

interface DashboardCardDef {
  id: StudioModuleId;
  title: string;
  description: string;
  category: 'Core AI' | 'Media & Audio' | 'Data & Interactive';
  icon: typeof Bot;
  statusText: (caps: CapabilitiesResponse | null) => string;
  available: (caps: CapabilitiesResponse | null) => boolean;
}

const DASHBOARD_CARDS: DashboardCardDef[] = [
  {
    id: 'chatbot',
    title: 'Gemini AI Chatbot',
    description:
      'Multi-turn Veenus assistant that remembers context and gives step-by-step guidance.',
    category: 'Core AI',
    icon: Bot,
    statusText: (c) => (c?.aiConfigured ? 'Ready · Free Tier (gemini-4-hydrogen)' : 'Needs GEMINI_API_KEY'),
    available: (c) => Boolean(c?.aiConfigured),
  },
  {
    id: 'search',
    title: 'Web Search & Citations',
    description:
      'Retrieve verified Wikipedia & DuckDuckGo answers clearly separated from clickable source links.',
    category: 'Core AI',
    icon: Search,
    statusText: () => 'Ready · Wikipedia + DuckDuckGo (Free)',
    available: () => true,
  },
  {
    id: 'maps',
    title: 'OpenStreetMap & Directions',
    description:
      'Search worldwide places via Nominatim, compute turn-by-turn OSRM routes, and ask the Maps assistant.',
    category: 'Core AI',
    icon: MapPin,
    statusText: () => 'Ready · OpenStreetMap + OSRM (Free)',
    available: () => true,
  },
  {
    id: 'text-to-video',
    title: 'Text-to-Video',
    description:
      'Turn blog posts, scripts, and product copy into animated kinetic video slides with .webm export.',
    category: 'Media & Audio',
    icon: Video,
    statusText: () => 'Ready · Free Canvas + WebM Export',
    available: () => true,
  },
  {
    id: 'image-to-video',
    title: 'Image-to-Video',
    description:
      'Upload photos or artwork and animate them with camera motion presets and real .webm video export.',
    category: 'Media & Audio',
    icon: Film,
    statusText: () => 'Ready · Free Motion + WebM Export',
    available: () => true,
  },
  {
    id: 'transcribe',
    title: 'Audio Transcription',
    description:
      'Free browser voice dictation, live mic streaming, and audio file transcription with .txt export.',
    category: 'Media & Audio',
    icon: AudioLines,
    statusText: () => 'Ready · Free Browser Dictation & AI',
    available: () => true,
  },
  {
    id: 'live-voice',
    title: 'Voice Conversations',
    description:
      'Spoken voice dialogue with Veenus using free Web Speech synthesis or Gemini Live audio.',
    category: 'Media & Audio',
    icon: Mic,
    statusText: () => 'Ready · Free Browser Voice + Live AI',
    available: () => true,
  },
  {
    id: 'image-studio',
    title: 'Image Canvas & Graphic Studio',
    description:
      'Create crisp SVG & PNG vector artwork from prompts or adjust photos with live HTML5 Canvas filters.',
    category: 'Media & Audio',
    icon: ImageIcon,
    statusText: () => 'Ready · Free Canvas & SVG/PNG',
    available: () => true,
  },
  {
    id: 'music',
    title: 'Music & Synth Studio',
    description:
      'Compose polyphonic soundtracks, jingles, and lyrics with free Web Audio synthesis and .wav export.',
    category: 'Media & Audio',
    icon: Music,
    statusText: () => 'Ready · Free Web Audio Synth (.wav)',
    available: () => true,
  },
  {
    id: 'auth-profile',
    title: 'Local Accounts & User Profile',
    description:
      'Register, switch, and manage local creator accounts and workspace preferences in your browser.',
    category: 'Data & Interactive',
    icon: UserCheck,
    statusText: () => 'Ready · Free Local Accounts',
    available: () => true,
  },
  {
    id: 'database',
    title: 'Interactive SQL & Local Storage',
    description:
      'Query local workspace tables with live SQL filters, manage notes, and export JSON/CSV backups.',
    category: 'Data & Interactive',
    icon: Database,
    statusText: () => 'Ready · Local SQL & Backup',
    available: () => true,
  },
  {
    id: 'threejs-studio',
    title: 'Three.js 3D Workspace',
    description:
      'Inspect and customize procedural 3D scenes with orbit controls, PBR materials, and HDR lighting.',
    category: 'Data & Interactive',
    icon: Box,
    statusText: () => 'Ready · Interactive WebGL',
    available: () => true,
  },
  {
    id: 'cinematic-studio',
    title: 'Cinematic Film Studio',
    description:
      'Generate code-driven cinematography, Ken Burns camera sweeps, voiceover narrative synchs, and visual storytelling.',
    category: 'Media & Audio',
    icon: Film,
    statusText: () => 'Ready · Open-Source Cinematic Skill',
    available: () => true,
  },
  {
    id: 'html-builder',
    title: 'Standalone HTML Studio',
    description:
      'Generate complete single-file standalone responsive HTML with 6 design directions, GSAP animations, and inline SVG art using Gemini 4 Hydrogen.',
    category: 'Core AI',
    icon: Code2,
    statusText: (c) => (c?.aiConfigured ? 'Ready · gemini-4-hydrogen' : 'Needs GEMINI_API_KEY'),
    available: (c) => Boolean(c?.aiConfigured),
  },
];

export function DashboardHub({
  capabilities,
  onSelectModule,
  onOpenBuilder,
}: DashboardHubProps) {
  return (
    <section className="min-h-[calc(100vh-4rem)] bg-slate-50 py-10 sm:py-14 dark:bg-[#060B19]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header & System Readiness */}
        <div className="flex flex-col gap-6 border-b border-slate-200 pb-8 lg:flex-row lg:items-end lg:justify-between dark:border-slate-800">
          <div className="max-w-2xl">
            <button
              type="button"
              onClick={onOpenBuilder}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 dark:text-indigo-300 dark:hover:text-white cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Website Builder
            </button>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              BuildSmart AI Workspace Dashboard
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
              All 13 AI, media, maps, data, and 3D creative modules organized in one responsive hub.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-[#0B1228]">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Gemini Free API
              </div>
              <div className="mt-0.5 text-xs font-semibold text-slate-900 dark:text-white">
                {capabilities?.aiConfigured ? 'Connected (Free)' : 'Prototype Ready'}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-[#0B1228]">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Maps &amp; Routes
              </div>
              <div className="mt-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                OpenStreetMap (Free)
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-[#0B1228]">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Cloud Billing
              </div>
              <div className="mt-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                None Required (Free)
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-[#0B1228]">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                3D, Games &amp; Media
              </div>
              <div className="mt-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                Browser Native
              </div>
            </div>
          </div>
        </div>

        {/* Preserved Website Builder Quick Card */}
        <div className="mt-8 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-blue-50 p-5 sm:p-6 dark:border-indigo-500/30 dark:from-[#0E1838] dark:via-[#0B1228] dark:to-[#0D1A3A]">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <Globe className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  BuildSmart AI Website Builder
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Generate responsive websites in plain English, edit text inline, preview desktop/mobile, and export standalone HTML or ZIP packages.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenBuilder}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-500 whitespace-nowrap cursor-pointer"
            >
              <span>Open Website Builder</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 13 Studio Feature Cards */}
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {DASHBOARD_CARDS.map((card) => {
            const Icon = card.icon;
            const isAvailable = card.available(capabilities);
            const status = card.statusText(capabilities);

            return (
              <article
                key={card.id}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-all hover:border-indigo-400 hover:shadow-md dark:border-slate-800 dark:bg-[#0B1228] dark:hover:border-indigo-500/60"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-indigo-600 dark:border-slate-700 dark:bg-[#111B3B] dark:text-indigo-300">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {card.category}
                    </span>
                  </div>

                  <h3 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {card.description}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800/80">
                  <span
                    className={`text-xs font-medium ${
                      isAvailable
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {status}
                  </span>

                  <button
                    type="button"
                    onClick={() => onSelectModule(card.id)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors group-hover:border-indigo-500 group-hover:bg-indigo-600 group-hover:text-white dark:border-slate-700 dark:bg-[#101A3B] dark:text-slate-100 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Open</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <footer className="mt-14 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
            <span className="font-display font-semibold text-slate-900 dark:text-slate-200">
              BuildSmart AI
            </span>
            <span>Founded by Veenus · Unified AI Creative Suite</span>
          </div>
        </footer>
      </div>
    </section>
  );
}
