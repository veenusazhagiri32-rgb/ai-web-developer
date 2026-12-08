import React from 'react';
import { motion } from 'motion/react';
import { Sparkles, Zap } from 'lucide-react';

export function ThorEpicHeroBanner() {
  return (
    <div className="relative w-full overflow-hidden rounded-3xl border border-[#FFE600]/30 bg-[#020204] p-8 sm:p-12 shadow-[0_0_50px_rgba(255,230,0,0.15)] my-6">
      {/* CSS Keyframe Lightning Flash Effect every second */}
      <style>{`
        @keyframes thorLightningFlash {
          0%, 88%, 92%, 100% {
            opacity: 0;
            background-color: transparent;
          }
          90% {
            opacity: 0.35;
            background-color: rgba(255, 230, 0, 0.4);
            box-shadow: inset 0 0 100px rgba(255, 230, 0, 0.8), 0 0 40px rgba(255, 7, 58, 0.5);
          }
          91% {
            opacity: 0.6;
            background-color: rgba(255, 7, 58, 0.3);
          }
        }
        .thor-lightning-overlay {
          animation: thorLightningFlash 1s infinite steps(1, end);
        }
      `}</style>

      {/* Lightning Overlay */}
      <div className="absolute inset-0 thor-lightning-overlay pointer-events-none z-10" />

      {/* Background Thor Cinematic Image */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-30 mix-blend-luminosity filter contrast-150"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1920&q=80')`,
        }}
      />

      {/* Obsidian Black Gradient & Laser Crimson Split */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#020204] via-[#020204]/90 to-[#020204]/70" />
      <div className="absolute top-0 right-10 h-72 w-72 rounded-full bg-[#FF073A]/25 blur-[100px]" />
      <div className="absolute bottom-0 left-10 h-72 w-72 rounded-full bg-[#FFE600]/15 blur-[100px]" />

      <div className="relative z-20 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-8 space-y-4">
          <div className="inline-flex items-center space-x-2 rounded-full bg-black/90 px-4 py-1.5 text-xs font-black text-[#FFE600] border border-[#FFE600]/60 shadow-lg shadow-[#FFE600]/30">
            <Zap className="h-3.5 w-3.5 text-[#FFE600] animate-bounce" />
            <span>MJOLLNIR ASGARDIAN PROTOCOL // THUNDER STRIKE ACTIVE</span>
          </div>

          <h2
            className="font-display font-black tracking-tight"
            style={{ fontSize: 'clamp(2rem, 3.5vw, 3.25rem)', lineHeight: 1.1 }}
          >
            <span className="bg-gradient-to-r from-slate-100 via-slate-300 to-slate-400 bg-clip-text text-transparent">
              Asgardian
            </span>{' '}
            <span className="text-[#FF073A] drop-shadow-[0_0_25px_rgba(255,7,58,0.7)]">
              Cinematic Power
            </span>{' '}
            <span className="bg-gradient-to-r from-slate-200 via-slate-300 to-slate-400 bg-clip-text text-transparent">
              Unlocked
            </span>
          </h2>

          <p className="max-w-xl text-sm sm:text-base text-neutral-300 font-medium leading-relaxed">
            Every second, celestial thunder strikes to empower your AI web creations. Obsidian black architecture meets chrome silver typography and laser crimson intensity.
          </p>
        </div>

        <div className="lg:col-span-4 flex flex-col items-end justify-center">
          <div className="rounded-2xl border border-[#FFE600]/40 bg-neutral-950/90 p-5 shadow-2xl backdrop-blur-xl w-full text-center space-y-3">
            <div className="text-xs font-bold text-[#FFE600] tracking-widest uppercase">
              ⚡ Frequency: 1.0s Strike
            </div>
            <div className="text-2xl font-black bg-gradient-to-r from-white via-slate-200 to-[#FFE600] bg-clip-text text-transparent">
              100% IMMERSIVE
            </div>
            <p className="text-[11px] text-neutral-400">
              Powered by Thor's divine energy & Taste Skill design curation.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
