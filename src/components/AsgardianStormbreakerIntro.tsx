import React, { useEffect, useState } from 'react';

export function AsgardianStormbreakerIntro() {
  const [active, setActive] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setActive(false);
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  if (!active) return null;

  return (
    <div className="absolute inset-0 pointer-events-none z-30 overflow-hidden flex items-center justify-center">
      <style>{`
        @keyframes stormbreakerImpact {
          0% {
            transform: scale(0.1);
            opacity: 1;
            filter: drop-shadow(0 0 0px #FFE600);
          }
          50% {
            transform: scale(1.8);
            opacity: 0.85;
            filter: drop-shadow(0 0 50px #FFE600) drop-shadow(0 0 100px #FF073A);
          }
          100% {
            transform: scale(3.5);
            opacity: 0;
            filter: drop-shadow(0 0 120px #FFE600);
          }
        }
        .stormbreaker-shockwave {
          animation: stormbreakerImpact 2.2s cubic-bezier(0.1, 0.9, 0.2, 1) forwards;
        }
      `}</style>

      {/* Cinematic 3D Hammer Impact Shockwave Ring */}
      <div className="absolute h-96 w-96 rounded-full border-4 border-[#FFE600] bg-gradient-to-tr from-[#FFE600]/40 via-[#FF073A]/30 to-transparent stormbreaker-shockwave" />
      <div className="absolute h-64 w-64 rounded-full border-2 border-white bg-white/20 stormbreaker-shockwave" style={{ animationDelay: '0.2s' }} />
    </div>
  );
}
