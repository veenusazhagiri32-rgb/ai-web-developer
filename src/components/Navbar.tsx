import { useState } from 'react';
import { Bell, LayoutGrid, Menu, Moon, Sun, User, X } from 'lucide-react';
import type { AppView, StudioModuleId, ThemeMode } from '../types/studio';

interface NavbarProps {
  activeView: AppView;
  activeModule: StudioModuleId | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigateView: (view: AppView, moduleId?: StudioModuleId) => void;
  onStartBuilding: () => void;
}

export function Navbar({
  activeView,
  activeModule,
  theme,
  onToggleTheme,
  onNavigateView,
  onStartBuilding,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{
    id: string;
    label: string;
    active: boolean;
    onClick: () => void;
  }> = [
    {
      id: 'home',
      label: 'Home',
      active: activeView === 'builder',
      onClick: () => onNavigateView('builder'),
    },
    {
      id: 'tools',
      label: 'Tools',
      active: activeView === 'dashboard',
      onClick: () => onNavigateView('dashboard'),
    },
    {
      id: 'features',
      label: 'Features',
      active: false,
      onClick: () => {
        onNavigateView('builder');
        document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
      },
    },
    {
      id: 'templates',
      label: 'Templates',
      active: false,
      onClick: () => {
        onNavigateView('builder');
        document.getElementById('templates-showcase')?.scrollIntoView({ behavior: 'smooth' });
      },
    },
    {
      id: 'pricing',
      label: 'Pricing',
      active: false,
      onClick: () => onNavigateView('dashboard'),
    },
    {
      id: 'support',
      label: 'Support',
      active: activeView === 'module' && activeModule === 'chatbot',
      onClick: () => onNavigateView('module', 'chatbot'),
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-900 bg-[#050507]/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand Wordmark with Logo Icon */}
        <button
          type="button"
          onClick={() => onNavigateView('builder')}
          className="flex items-center space-x-2.5 font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0088FF] rounded"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-[#007BA7] via-[#0088FF] to-[#FF007F] shadow-lg shadow-[#FF007F]/30 text-white font-extrabold text-sm">
            B
          </div>
          <span className="text-white tracking-wide">BuildSmart AI</span>
        </button>

        {/* Primary Pill Navigation */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1 rounded-full border border-neutral-800 bg-neutral-900/60 p-1 backdrop-blur-md">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0088FF] ${
                item.active
                  ? 'bg-gradient-to-r from-[#0088FF] to-[#FF007F] text-white shadow-md'
                  : 'text-neutral-300 hover:text-white hover:bg-neutral-800/60'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-800 bg-neutral-900/70 text-neutral-300 transition-colors hover:bg-neutral-800 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0088FF]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-300" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-[#0088FF]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onStartBuilding}
            className="hidden sm:inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#007BA7] via-[#0088FF] to-[#FF007F] px-5 py-2 text-xs font-bold text-white shadow-lg shadow-[#FF007F]/40 transition-transform duration-150 hover:scale-105 active:scale-95 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF007F]"
          >
            <span>Start Building</span>
            <span>→</span>
          </button>

          {/* Notification bell */}
          <div className="hidden md:flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-800 bg-neutral-900/70 text-neutral-300 cursor-pointer hover:bg-neutral-800">
            <Bell className="h-4 w-4" />
          </div>

          {/* User profile avatar */}
          <div
            onClick={() => onNavigateView('module', 'auth-profile')}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-[#FF007F] to-[#0088FF] text-white font-bold text-xs cursor-pointer shadow-md hover:scale-105"
            title="User Profile"
          >
            <User className="h-4 w-4" />
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-800 bg-neutral-900/70 text-neutral-300 lg:hidden cursor-pointer hover:bg-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0088FF]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-neutral-800 bg-[#050507] px-4 py-4 lg:hidden">
          <nav className="flex flex-col gap-1.5">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  item.onClick();
                }}
                className={`flex min-h-[44px] items-center rounded-xl px-4 text-left text-xs font-semibold cursor-pointer ${
                  item.active
                    ? 'bg-gradient-to-r from-[#0088FF] to-[#FF007F] text-white'
                    : 'text-neutral-300 hover:bg-neutral-800/70 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onStartBuilding();
              }}
              className="mt-2 flex min-h-[44px] items-center justify-center rounded-xl bg-gradient-to-r from-[#0088FF] to-[#FF007F] px-4 text-xs font-bold text-white shadow-md cursor-pointer"
            >
              Start Building →
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
