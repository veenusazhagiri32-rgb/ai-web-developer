import React, { useEffect, useState } from 'react';
import { BookOpen, LayoutTemplate, Monitor, Sparkles, Zap } from 'lucide-react';

interface SectionMarker {
  id: string;
  label: string;
  subtitle: string;
  icon: typeof Zap;
}

const SECTIONS: SectionMarker[] = [
  {
    id: 'builder',
    label: 'Hero Builder',
    subtitle: 'Thor Studio & Prompt',
    icon: Zap,
  },
  {
    id: 'workspace',
    label: 'Website Studio',
    subtitle: 'Live Preview & Editor',
    icon: Monitor,
  },
  {
    id: 'templates',
    label: 'Blueprints',
    subtitle: 'Curated Templates',
    icon: LayoutTemplate,
  },
  {
    id: 'setup-guide',
    label: 'Setup Guide',
    subtitle: 'How BuildSmart Works',
    icon: BookOpen,
  },
];

export function CinematicSectionNavigator() {
  const [activeSection, setActiveSection] = useState<string>('builder');
  const [isHovered, setIsHovered] = useState<boolean>(false);

  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + window.innerHeight * 0.35;

      for (let i = SECTIONS.length - 1; i >= 0; i--) {
        const sectionEl = document.getElementById(SECTIONS[i].id);
        if (sectionEl) {
          const top = sectionEl.offsetTop;
          if (scrollPosition >= top) {
            setActiveSection(SECTIONS[i].id);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <nav
      aria-label="Section Navigation"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="fixed right-4 top-1/2 -translate-y-1/2 z-40 hidden lg:flex flex-col items-end gap-3.5 select-none"
    >
      <style>{`
        @keyframes mjolnirMarkerImpact {
          0% {
            transform: scale(0.9);
            box-shadow: 0 0 0 0 rgba(255, 230, 0, 0.9), 0 0 0 0 rgba(255, 7, 58, 0.6);
            border-color: rgba(255, 230, 0, 1);
          }
          50% {
            transform: scale(1.12);
            box-shadow: 0 0 16px 4px rgba(255, 230, 0, 0.6), 0 0 24px 8px rgba(255, 7, 58, 0.4);
            border-color: rgba(255, 7, 58, 0.9);
          }
          100% {
            transform: scale(0.9);
            box-shadow: 0 0 0 0 rgba(255, 230, 0, 0), 0 0 0 0 rgba(255, 7, 58, 0);
            border-color: rgba(255, 230, 0, 1);
          }
        }
        .mjolnir-active-pulse {
          animation: mjolnirMarkerImpact 1.8s cubic-bezier(0.16, 1, 0.3, 1) infinite;
        }
      `}</style>

      {/* Navigator Backing Card */}
      <div className="flex flex-col items-end gap-3 rounded-2xl border border-neutral-800/80 bg-[#07070a]/85 p-2 backdrop-blur-xl shadow-2xl shadow-black/80">
        {SECTIONS.map((sec) => {
          const isActive = activeSection === sec.id;
          const Icon = sec.icon;

          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => scrollToSection(sec.id)}
              className="group relative flex items-center justify-end gap-2.5 cursor-pointer outline-none"
              title={sec.label}
            >
              {/* Tooltip Label (visible on hover or when expanded) */}
              <div
                className={`flex flex-col items-end rounded-xl border border-neutral-800 bg-neutral-950/95 px-3 py-1.5 shadow-xl transition-all duration-200 pointer-events-none ${
                  isHovered || isActive
                    ? 'opacity-100 translate-x-0'
                    : 'opacity-0 translate-x-2'
                }`}
              >
                <span
                  className={`text-xs font-bold whitespace-nowrap ${
                    isActive ? 'text-[#FFE600]' : 'text-neutral-300'
                  }`}
                >
                  {sec.label}
                </span>
                <span className="text-[10px] text-neutral-500 whitespace-nowrap">
                  {sec.subtitle}
                </span>
              </div>

              {/* Marker Button with Mjolnir-impact Pulse Effect */}
              <div
                className={`relative flex h-9 w-9 items-center justify-center rounded-xl border transition-all duration-200 ${
                  isActive
                    ? 'border-[#FFE600] bg-neutral-900 text-[#FFE600] shadow-lg shadow-[#FFE600]/30 mjolnir-active-pulse'
                    : 'border-neutral-800 bg-neutral-950/80 text-neutral-400 hover:border-neutral-700 hover:text-white'
                }`}
              >
                {/* Embedded Mjolnir Impact Radial Ripple on Active Marker */}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-xl animate-mjolnir-impact pointer-events-none"
                  />
                )}

                <Icon className={`h-4 w-4 relative z-10 ${isActive ? 'animate-pulse' : ''}`} />
              </div>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
