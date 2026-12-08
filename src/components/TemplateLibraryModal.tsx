import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Sparkles, ArrowRight, Layers, LayoutGrid, Zap, Globe } from 'lucide-react';
import type { GeneratedWebsiteData, WebsiteCategory } from '../types/website';
import { STARTER_TEMPLATES } from '../data/starterTemplates';

interface TemplateLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTemplate: (site: GeneratedWebsiteData) => void;
}

interface TemplatePreset {
  id: string;
  name: string;
  category: WebsiteCategory;
  badge: string;
  description: string;
  gradient: string;
}

const MOTION_PRESETS: TemplatePreset[] = [
  {
    id: 'kinetic-studio',
    name: 'Kinetic Studio Pro',
    category: 'Creative Studio',
    badge: 'Motion-First Atelier',
    description: 'Award-winning immersive dark aesthetic with kinetic marquee banners, bento showcase grids, and fluid typography.',
    gradient: 'from-cyan-500 via-indigo-600 to-rose-500',
  },
  {
    id: 'saas-aurora',
    name: 'Aurora Platform',
    category: 'Modern SaaS',
    badge: 'High-Velocity SaaS',
    description: 'Real-time software platform template with pricing calculators, telemetry metrics, and high-conversion layout blocks.',
    gradient: 'from-blue-600 via-indigo-500 to-cyan-400',
  },
  {
    id: 'editorial-portfolio',
    name: 'Atelier Minimalist',
    category: 'Portfolio',
    badge: 'Minimal Luxury',
    description: 'Discerning editorial style with structured case studies, serene whitespace, and refined typography.',
    gradient: 'from-amber-600 via-rose-500 to-purple-600',
  },
  {
    id: 'agency-aura',
    name: 'Aura Interactive',
    category: 'Agency',
    badge: 'Strategic Growth',
    description: 'Bold agency digital partner layout featuring transparent service pillars, client proof, and lead capture.',
    gradient: 'from-emerald-500 via-teal-600 to-cyan-600',
  },
];

export function TemplateLibraryModal({
  isOpen,
  onClose,
  onSelectTemplate,
}: TemplateLibraryModalProps) {
  if (!isOpen) return null;

  const handlePick = (category: WebsiteCategory) => {
    const template = STARTER_TEMPLATES[category];
    if (template) {
      onSelectTemplate(template);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="relative w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-700 bg-[#0B1228] text-slate-100 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-gradient-to-tr from-cyan-500 to-rose-500 p-2 text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                MotionSite.ai Template &amp; Portfolio Library
              </h2>
              <p className="text-xs text-slate-400">
                Choose from professional motion-first templates inspired by modern design portfolios.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Preset Cards Grid */}
        <div className="p-6 overflow-y-auto grid gap-4 md:grid-cols-2">
          {MOTION_PRESETS.map((preset) => (
            <div
              key={preset.id}
              className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#070C1D] p-6 transition-all hover:border-cyan-500/50 hover:bg-[#0D1533] shadow-lg relative overflow-hidden"
            >
              {/* Top Accent Glow */}
              <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${preset.gradient}`} />

              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 px-3 py-1 text-[11px] font-semibold">
                    {preset.badge}
                  </span>
                  <span className="text-xs font-mono text-slate-500">{preset.category}</span>
                </div>

                <h3 className="font-display text-xl font-bold text-white group-hover:text-cyan-300 transition-colors">
                  {preset.name}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  {preset.description}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between">
                <span className="text-[11px] font-mono text-slate-500">Instant One-Click Load</span>
                <button
                  type="button"
                  onClick={() => handlePick(preset.category)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-500 transition-colors cursor-pointer shadow-md"
                >
                  <span>Load Theme</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-800 px-6 py-4 bg-[#070C1D]">
          <p className="text-xs text-slate-400">
            All templates include responsive layouts, dark/light presets, and full inline editing.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-800 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-700 transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </motion.div>
    </div>
  );
}
