import React from 'react';

export function CinematicParticleOverlay() {
  return (
    <div className="absolute inset-0 pointer-events-none z-20 overflow-hidden">
      <style>{`
        @keyframes floatEmbers {
          0% {
            transform: translateY(105vh) translateX(0) scale(0.8);
            opacity: 0;
          }
          20% {
            opacity: 0.6;
          }
          80% {
            opacity: 0.6;
          }
          100% {
            transform: translateY(-10vh) translateX(40px) scale(1.2);
            opacity: 0;
          }
        }
        .ember-particle {
          position: absolute;
          background: radial-gradient(circle, rgba(255,230,0,0.9) 0%, rgba(255,7,58,0.5) 60%, transparent 100%);
          border-radius: 50%;
          animation: floatEmbers 7s linear infinite;
        }
      `}</style>

      {/* Generate subtle drifting Asgardian embers */}
      <div className="ember-particle h-1.5 w-1.5 left-[10%] animation-delay-0" style={{ animationDuration: '6s', animationDelay: '0s' }} />
      <div className="ember-particle h-2 w-2 left-[25%] animation-delay-1" style={{ animationDuration: '8s', animationDelay: '1.5s' }} />
      <div className="ember-particle h-1 w-1 left-[40%] animation-delay-2" style={{ animationDuration: '5.5s', animationDelay: '0.5s' }} />
      <div className="ember-particle h-2.5 w-2.5 left-[60%] animation-delay-3" style={{ animationDuration: '9s', animationDelay: '2s' }} />
      <div className="ember-particle h-1.5 w-1.5 left-[75%] animation-delay-4" style={{ animationDuration: '7s', animationDelay: '1s' }} />
      <div className="ember-particle h-2 w-2 left-[90%] animation-delay-5" style={{ animationDuration: '6.5s', animationDelay: '3s' }} />
    </div>
  );
}
