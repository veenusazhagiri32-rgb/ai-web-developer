import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Plus,
  ArrowUp,
  ArrowDown,
  Trash2,
  Layers,
  Sparkles,
  HelpCircle,
  Tag,
  MessageSquare,
  Zap,
  Grid,
  Users,
  Image as ImageIcon,
  BarChart3,
  Mail,
} from 'lucide-react';
import type { GeneratedWebsiteData } from '../types/website';

interface AddSectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  site: GeneratedWebsiteData;
  onUpdateSite: (updater: (prev: GeneratedWebsiteData) => GeneratedWebsiteData) => void;
}

export interface SectionDefinition {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  categoryDefault?: boolean;
}

export const AVAILABLE_SECTION_BLOCKS: SectionDefinition[] = [
  {
    id: 'hero',
    name: 'Hero Banner',
    description: 'Immersive headline, subheadline, CTA buttons, and visual preview.',
    icon: <Sparkles className="h-4 w-4 text-cyan-400" />,
    categoryDefault: true,
  },
  {
    id: 'marquee',
    name: 'Kinetic Marquee Ribbon',
    description: 'Continuous smooth scrolling text banner with high-impact keywords.',
    icon: <Zap className="h-4 w-4 text-amber-400" />,
    categoryDefault: true,
  },
  {
    id: 'about',
    name: 'About & Story',
    description: 'Brand mission, background narrative, and core philosophy.',
    icon: <Tag className="h-4 w-4 text-indigo-400" />,
    categoryDefault: true,
  },
  {
    id: 'showcase',
    name: 'Curated Works / Showcase',
    description: 'Bento grid or cards displaying featured projects, products, or items.',
    icon: <Grid className="h-4 w-4 text-emerald-400" />,
    categoryDefault: true,
  },
  {
    id: 'services',
    name: 'Capabilities & Services',
    description: 'Structured numbered service items with tags and clear descriptions.',
    icon: <Layers className="h-4 w-4 text-blue-400" />,
    categoryDefault: true,
  },
  {
    id: 'pricing',
    name: 'Pricing Table',
    description: 'Monthly/annual pricing tiers with feature checklists and popular badges.',
    icon: <BarChart3 className="h-4 w-4 text-purple-400" />,
    categoryDefault: true,
  },
  {
    id: 'interactive',
    name: 'Interactive Explorer Tabs',
    description: 'Tabbed module letting visitors explore key system pillars.',
    icon: <Zap className="h-4 w-4 text-cyan-400" />,
    categoryDefault: true,
  },
  {
    id: 'stories',
    name: 'Stories & Testimonials',
    description: 'Verified customer quote, author badge, and social proof.',
    icon: <MessageSquare className="h-4 w-4 text-rose-400" />,
    categoryDefault: true,
  },
  {
    id: 'faq',
    name: 'FAQ Accordion',
    description: 'Expandable frequent questions addressing customer inquiries.',
    icon: <HelpCircle className="h-4 w-4 text-amber-400" />,
    categoryDefault: true,
  },
  {
    id: 'stats',
    name: 'Metrics & Stats Counter',
    description: 'High-impact numerical KPI highlights to build instant trust.',
    icon: <BarChart3 className="h-4 w-4 text-emerald-400" />,
  },
  {
    id: 'cta',
    name: 'CTA & Newsletter Banner',
    description: 'High-conversion banner prompting visitor action or email subscription.',
    icon: <Mail className="h-4 w-4 text-indigo-400" />,
  },
  {
    id: 'team',
    name: 'Team & Experts',
    description: 'Professional profiles, leadership headshots, and roles.',
    icon: <Users className="h-4 w-4 text-cyan-400" />,
  },
  {
    id: 'gallery',
    name: 'Image Gallery',
    description: 'Visual grid showcasing portfolio images or atmospheric assets.',
    icon: <ImageIcon className="h-4 w-4 text-purple-400" />,
  },
  {
    id: 'contact',
    name: 'Lead Capture Form',
    description: 'Interactive contact form with real-time validation and success toast.',
    icon: <Mail className="h-4 w-4 text-emerald-400" />,
    categoryDefault: true,
  },
];

export function AddSectionModal({
  isOpen,
  onClose,
  site,
  onUpdateSite,
}: AddSectionModalProps) {
  if (!isOpen) return null;

  // Default sections if none defined
  const currentSections: string[] = site.sections || [
    'hero',
    'marquee',
    'about',
    'showcase',
    'services',
    'pricing',
    'interactive',
    'stories',
    'faq',
    'contact',
  ];

  const handleAddBlock = (blockId: string) => {
    onUpdateSite((prev) => {
      const existing = prev.sections || [
        'hero',
        'marquee',
        'about',
        'showcase',
        'services',
        'pricing',
        'interactive',
        'stories',
        'faq',
        'contact',
      ];
      return {
        ...prev,
        sections: [...existing, blockId],
      };
    });
  };

  const handleMoveSection = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= currentSections.length) return;

    const updated = [...currentSections];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIndex, 0, moved);

    onUpdateSite((prev) => ({
      ...prev,
      sections: updated,
    }));
  };

  const handleRemoveSection = (index: number) => {
    const updated = currentSections.filter((_, i) => i !== index);
    onUpdateSite((prev) => ({
      ...prev,
      sections: updated,
    }));
  };

  const getSectionMeta = (id: string) => {
    return (
      AVAILABLE_SECTION_BLOCKS.find((b) => b.id === id) || {
        id,
        name: id.toUpperCase(),
        description: 'Custom section block',
        icon: <Layers className="h-4 w-4 text-indigo-400" />,
      }
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="relative w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-700 bg-[#0B1228] text-slate-100 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-indigo-600/20 p-2 border border-indigo-500/30">
              <Layers className="h-5 w-5 text-indigo-400" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Add Section &amp; Layout Manager
              </h2>
              <p className="text-xs text-slate-400">
                Inject professional layout blocks and reorder your website flow via move controls.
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

        {/* Body Split */}
        <div className="grid md:grid-cols-12 flex-1 overflow-hidden">
          {/* Left: Available Blocks Library */}
          <div className="md:col-span-6 border-r border-slate-800 p-6 overflow-y-auto">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-indigo-400 mb-3">
              Available Layout Blocks ({AVAILABLE_SECTION_BLOCKS.length})
            </h3>
            <div className="grid gap-3">
              {AVAILABLE_SECTION_BLOCKS.map((block) => (
                <div
                  key={block.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-800 bg-[#070C1D] p-3.5 transition-all hover:border-indigo-500/50 hover:bg-[#0D1533]"
                >
                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-slate-800/80 p-2 mt-0.5 border border-slate-700">
                      {block.icon}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">{block.name}</h4>
                      <p className="mt-0.5 text-xs text-slate-400 leading-relaxed">
                        {block.description}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddBlock(block.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors cursor-pointer shrink-0 shadow-sm"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Current Active Sections Order */}
          <div className="md:col-span-6 p-6 overflow-y-auto bg-[#070C1D]/50 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                Active Sections Order ({currentSections.length})
              </h3>
              <span className="text-[11px] text-slate-500 font-mono">
                Rendered Top to Bottom
              </span>
            </div>

            <div className="space-y-2.5 flex-1">
              {currentSections.map((secId, index) => {
                const meta = getSectionMeta(secId);
                return (
                  <div
                    key={`${secId}-${index}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#0B1228] px-3.5 py-3 shadow-sm group hover:border-cyan-500/40 transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-5 text-center text-xs font-mono text-slate-500 shrink-0">
                        {index + 1}
                      </span>
                      <div className="rounded-md bg-slate-800 p-1.5 border border-slate-700 shrink-0">
                        {meta.icon}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {meta.name}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {meta.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleMoveSection(index, 'up')}
                        disabled={index === 0}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30 transition-colors cursor-pointer"
                        title="Move Up"
                        aria-label="Move Up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveSection(index, 'down')}
                        disabled={index === currentSections.length - 1}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30 transition-colors cursor-pointer"
                        title="Move Down"
                        aria-label="Move Down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveSection(index)}
                        className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/20 hover:text-rose-300 transition-colors cursor-pointer ml-1"
                        title="Remove Section"
                        aria-label="Remove Section"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 rounded-xl border border-dashed border-slate-700 p-3 text-center text-xs text-slate-400">
              Tip: Click <strong>Add</strong> on any block in the left library to instantly append it to your site layout.
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-800 px-6 py-4 bg-[#070C1D]">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors cursor-pointer shadow-lg shadow-indigo-600/20"
          >
            Done &amp; Preview
          </button>
        </div>
      </motion.div>
    </div>
  );
}
