import React from 'react';
import { Zap } from 'lucide-react';

interface CinematicDividerProps {
  className?: string;
  variant?: 'mjolnir' | 'subtle' | 'lightning';
  label?: string;
  withEmblem?: boolean;
}

export function CinematicDivider({
  className = '',
  variant = 'mjolnir',
  label,
  withEmblem = true,
}: CinematicDividerProps) {
  return (
    <div className={`relative my-8 w-full flex items-center justify-center overflow-hidden py-3 ${className}`}>
      <style>{`
        @keyframes mjolnirDividerPulse {
          0%, 100% {
            opacity: 0.55;
            filter: drop-shadow(0 0 6px rgba(255, 230, 0, 0.3)) drop-shadow(0 0 2px rgba(255, 7, 58, 0.2));
          }
          50% {
            opacity: 1;
            filter: drop-shadow(0 0 16px rgba(255, 230, 0, 0.8)) drop-shadow(0 0 8px rgba(255, 7, 58, 0.6));
          }
        }

        @keyframes mjolnirCorePulse {
          0%, 100% {
            transform: scale(1);
            box-shadow: 0 0 10px rgba(255, 230, 0, 0.5), 0 0 20px rgba(255, 7, 58, 0.3);
          }
          50% {
            transform: scale(1.15);
            box-shadow: 0 0 22px rgba(255, 230, 0, 0.9), 0 0 35px rgba(255, 7, 58, 0.7);
          }
        }

        @keyframes mjolnirLaserBeam {
          0% {
            background-position: -200% 0;
          }
          100% {
            background-position: 200% 0;
          }
        }

        .mjolnir-divider-line {
          animation: mjolnirDividerPulse 3s ease-in-out infinite;
        }

        .mjolnir-core-node {
          animation: mjolnirCorePulse 2s ease-in-out infinite;
        }

        .mjolnir-laser-shimmer {
          background-size: 200% 100%;
          animation: mjolnirLaserBeam 4s linear infinite;
        }
      `}</style>

      {/* Left Gradient Beam */}
      <div className="relative h-[2px] flex-1 overflow-hidden">
        <div
          className="h-full w-full mjolnir-divider-line mjolnir-laser-shimmer"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(255, 230, 0, 0.15) 30%, rgba(255, 230, 0, 0.8) 80%, rgba(255, 7, 58, 0.9) 100%)',
          }}
        />
      </div>

      {/* Central Mjolnir Energy Node */}
      {withEmblem && (
        <div className="relative mx-3 flex items-center justify-center shrink-0">
          {/* Outer glow ring */}
          <div className="absolute h-8 w-8 rounded-full bg-[#FFE600]/20 blur-md pointer-events-none" />

          <div className="relative flex items-center gap-1.5 rounded-full border border-[#FFE600]/50 bg-[#07070a] px-3 py-1 shadow-lg mjolnir-core-node">
            <Zap className="h-3 w-3 text-[#FFE600] animate-pulse" />
            {label ? (
              <span className="font-display text-[10px] font-extrabold uppercase tracking-widest text-[#FFE600]">
                {label}
              </span>
            ) : (
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF073A]" />
            )}
          </div>
        </div>
      )}

      {/* Right Gradient Beam */}
      <div className="relative h-[2px] flex-1 overflow-hidden">
        <div
          className="h-full w-full mjolnir-divider-line mjolnir-laser-shimmer"
          style={{
            background:
              'linear-gradient(90deg, rgba(255, 7, 58, 0.9) 0%, rgba(255, 230, 0, 0.8) 20%, rgba(255, 230, 0, 0.15) 70%, transparent 100%)',
          }}
        />
      </div>
    </div>
  );
}
