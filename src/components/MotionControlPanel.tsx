import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Sliders, Zap, Sparkles, Activity, Layers, Check } from 'lucide-react';
import type { GeneratedWebsiteData } from '../types/website';

interface MotionControlPanelProps {
  isOpen: boolean;
  onClose: () => void;
  site: GeneratedWebsiteData;
  onUpdateSite: (updater: (prev: GeneratedWebsiteData) => GeneratedWebsiteData) => void;
}

export function MotionControlPanel({
  isOpen,
  onClose,
  site,
  onUpdateSite,
}: MotionControlPanelProps) {
  if (!isOpen) return null;

  const currentIntensity = site.animationIntensity || 'balanced';
  const sections = site.sections || [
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

  const handleIntensityChange = (intensity: 'gentle' | 'balanced' | 'high-motion') => {
    onUpdateSite((prev) => ({
      ...prev,
      animationIntensity: intensity,
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="relative w-full max-w-xl rounded-2xl border border-slate-700 bg-[#0B1228] text-slate-100 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-cyan-600/20 p-2 border border-cyan-500/30">
              <Zap className="h-5 w-5 text-cyan-400" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Motion Control Panel
              </h2>
              <p className="text-xs text-slate-400">
                Configure entrance animation intensity, stagger effects, and kinetics.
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

        {/* Body */}
        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Intensity Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-cyan-400 mb-3">
              Global Entrance Animation Intensity
            </label>
            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  { id: 'gentle', label: 'Gentle', desc: 'Subtle 0.2s fade & slide' },
                  { id: 'balanced', label: 'Balanced', desc: 'Pro 0.45s fluid easing' },
                  { id: 'high-motion', label: 'High-Motion', desc: 'Kinetic 0.7s bouncy scale' },
                ] as const
              ).map((mode) => {
                const active = currentIntensity === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => handleIntensityChange(mode.id)}
                    className={`flex flex-col items-start rounded-xl border p-4 text-left transition-all cursor-pointer ${
                      active
                        ? 'border-cyan-500 bg-cyan-500/15 shadow-lg shadow-cyan-500/10'
                        : 'border-slate-800 bg-[#070C1D] hover:border-slate-700'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="text-sm font-bold text-white">{mode.label}</span>
                      {active && <Check className="h-4 w-4 text-cyan-400" />}
                    </div>
                    <span className="mt-1 text-[11px] text-slate-400 leading-tight">
                      {mode.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section Stagger Control */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                Active Sections Stagger Order ({sections.length})
              </label>
              <span className="text-[11px] text-slate-500 font-mono">Stagger delay: 0.08s</span>
            </div>
            <div className="space-y-2 rounded-xl border border-slate-800 bg-[#070C1D] p-3">
              {sections.map((sec, i) => (
                <div
                  key={`${sec}-${i}`}
                  className="flex items-center justify-between rounded-lg bg-[#0B1228] px-3 py-2 border border-slate-800 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-cyan-400 font-bold w-5">{i + 1}.</span>
                    <span className="font-semibold capitalize text-white">{sec} section</span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-mono">
                    Stagger Active
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-slate-800 px-6 py-4 bg-[#070C1D]">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-cyan-600 px-5 py-2 text-xs font-semibold text-white hover:bg-cyan-500 transition-colors cursor-pointer shadow-lg shadow-cyan-600/20"
          >
            Apply Motion Settings
          </button>
        </div>
      </motion.div>
    </div>
  );
}
