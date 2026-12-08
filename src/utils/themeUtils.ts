import { COLOR_THEMES } from '../data/starterTemplates';
import type { ColorThemeConfig, ColorThemeId, GeneratedWebsiteData } from '../types/website';

export interface CuratedAccentPalette {
  name: string;
  hex: string;
  secondaryHex: string;
  category: string;
  description: string;
}

export const CURATED_ACCENT_PALETTES: CuratedAccentPalette[] = [
  {
    name: 'Electric Orange',
    hex: '#ea580c',
    secondaryHex: '#f97316',
    category: 'Kinetic & High-Energy',
    description: 'High-energy kinetic orange engineered for bold motion & interactive punch.',
  },
  {
    name: 'Cyber Crimson',
    hex: '#e11d48',
    secondaryHex: '#ff073a',
    category: 'Bold & Striking',
    description: 'Laser-sharp crimson red commanding immediate visual attention.',
  },
  {
    name: 'Royal Cerulean',
    hex: '#0088ff',
    secondaryHex: '#00b4d8',
    category: 'Tech & Innovation',
    description: 'Luminous electric blue for cutting-edge digital experiences and AI.',
  },
  {
    name: 'Deep Sapphire',
    hex: '#2563eb',
    secondaryHex: '#3b82f6',
    category: 'Corporate & Trust',
    description: 'Authoritative cobalt blue conveying enterprise stability and confidence.',
  },
  {
    name: 'Emerald Mint',
    hex: '#059669',
    secondaryHex: '#10b981',
    category: 'Growth & Vitality',
    description: 'Vibrant botanical emerald ideal for sustainability, finance, and wellness.',
  },
  {
    name: 'Radiant Violet',
    hex: '#7c3aed',
    secondaryHex: '#8b5cf6',
    category: 'Creative & Studio',
    description: 'Deep royal purple signaling prestige, imagination, and artistic flair.',
  },
  {
    name: 'Sunset Amber',
    hex: '#d97706',
    secondaryHex: '#f59e0b',
    category: 'Warm & Editorial',
    description: 'Golden honeycomb amber offering hospitality, warmth, and craft.',
  },
  {
    name: 'Neon Fuchsia',
    hex: '#db2777',
    secondaryHex: '#ff007f',
    category: 'Fashion & Culture',
    description: 'High-octane magenta for avant-garde portfolios and luxury lifestyle.',
  },
  {
    name: 'Cyan Azure',
    hex: '#06b6d4',
    secondaryHex: '#00e5ff',
    category: 'Futuristic & Clean',
    description: 'Bioluminescent cyan for modern SaaS dashboards and Web3 platforms.',
  },
  {
    name: 'Neon Lime',
    hex: '#65a30d',
    secondaryHex: '#84cc16',
    category: 'Sport & Kinetic',
    description: 'Electrifying lime green with high contrast visibility.',
  },
  {
    name: 'Liquid Silver',
    hex: '#f4f4f5',
    secondaryHex: '#a1a1aa',
    category: 'Minimal & Luxury',
    description: 'Polished chrome monochrome with understated architectural restraint.',
  },
  {
    name: 'Obsidian Gold',
    hex: '#ca8a04',
    secondaryHex: '#eab308',
    category: 'Heritage & Prestige',
    description: 'Regal metallic gold for luxury ateliers, fine dining, and jewelry.',
  },
];

export function isValidHex(hex: string): boolean {
  return /^#([A-Fa-f0-9]{3}|[A-Fa-f0-9]{6})$/.test(hex.trim());
}

export function normalizeHex(hex: string): string {
  let clean = hex.trim().toLowerCase();
  if (!clean.startsWith('#')) clean = '#' + clean;
  if (clean.length === 4) {
    clean = '#' + clean[1] + clean[1] + clean[2] + clean[2] + clean[3] + clean[3];
  }
  return clean;
}

export function getLuminance(hex: string): number {
  const clean = normalizeHex(hex).replace('#', '');
  if (clean.length !== 6) return 0.5;
  const r = parseInt(clean.substring(0, 2), 16) / 255;
  const g = parseInt(clean.substring(2, 4), 16) / 255;
  const b = parseInt(clean.substring(4, 6), 16) / 255;
  const a = [r, g, b].map((v) =>
    v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
  );
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}

export function getContrastRatio(hex1: string, hex2: string): number {
  const lum1 = getLuminance(hex1);
  const lum2 = getLuminance(hex2);
  const brightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);
  return (brightest + 0.05) / (darkest + 0.05);
}

export function getContrastRating(ratio: number): {
  rating: 'AAA' | 'AA' | 'AA Large' | 'Fail';
  passesAA: boolean;
  scoreText: string;
} {
  const rounded = Math.round(ratio * 10) / 10;
  if (ratio >= 7.0) {
    return { rating: 'AAA', passesAA: true, scoreText: `${rounded}:1 (WCAG AAA)` };
  }
  if (ratio >= 4.5) {
    return { rating: 'AA', passesAA: true, scoreText: `${rounded}:1 (WCAG AA)` };
  }
  if (ratio >= 3.0) {
    return { rating: 'AA Large', passesAA: true, scoreText: `${rounded}:1 (AA Large Text)` };
  }
  return { rating: 'Fail', passesAA: false, scoreText: `${rounded}:1 (Low Contrast)` };
}

export function synthesizeSecondaryColor(hex: string): string {
  const clean = normalizeHex(hex).replace('#', '');
  if (clean.length !== 6) return '#0088ff';
  let r = parseInt(clean.substring(0, 2), 16);
  let g = parseInt(clean.substring(2, 4), 16);
  let b = parseInt(clean.substring(4, 6), 16);

  // Shift hue / brightness slightly
  r = Math.min(255, Math.max(0, Math.round(r * 1.15)));
  g = Math.min(255, Math.max(0, Math.round(g * 1.08)));
  b = Math.min(255, Math.max(0, Math.round(b * 1.2)));

  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function synthesizeHoverColor(hex: string): string {
  const clean = normalizeHex(hex).replace('#', '');
  if (clean.length !== 6) return hex;
  const isLight = getLuminance(hex) > 0.5;
  const factor = isLight ? 0.88 : 1.15;

  let r = parseInt(clean.substring(0, 2), 16);
  let g = parseInt(clean.substring(2, 4), 16);
  let b = parseInt(clean.substring(4, 6), 16);

  r = Math.min(255, Math.max(0, Math.round(r * factor)));
  g = Math.min(255, Math.max(0, Math.round(g * factor)));
  b = Math.min(255, Math.max(0, Math.round(b * factor)));

  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function createCustomColorTheme(
  hexPrimary: string,
  customName = 'Custom Accent',
  hexSecondary?: string
): ColorThemeConfig {
  const normPrimary = normalizeHex(hexPrimary);
  const normSecondary = hexSecondary ? normalizeHex(hexSecondary) : synthesizeSecondaryColor(normPrimary);
  const hoverColor = synthesizeHoverColor(normPrimary);
  const lum = getLuminance(normPrimary);
  const contrastText = lum > 0.65 ? '#090D18' : '#FFFFFF';

  return {
    id: 'custom',
    name: customName,
    swatchClass: `from-[${normPrimary}] to-[${normSecondary}]`,
    primaryBg: `bg-[var(--site-primary)] ${lum > 0.65 ? 'text-slate-950' : 'text-white'}`,
    primaryHover: 'hover:opacity-90 hover:brightness-110',
    accentText: 'text-[var(--site-primary)]',
    softBg: 'bg-[var(--site-soft-bg)]',
    borderAccent: 'border-[var(--site-border-accent)]',
    gradientHero: `from-[var(--site-primary)]/20 via-[#07090E] to-transparent`,
    hexPrimary: normPrimary,
    hexSecondary: normSecondary,
    contrastText,
  };
}

export function getSiteTheme(site: GeneratedWebsiteData): ColorThemeConfig {
  if (site.customAccentColor && isValidHex(site.customAccentColor)) {
    return createCustomColorTheme(
      site.customAccentColor,
      'Custom Theme',
      site.customSecondaryColor
    );
  }
  return COLOR_THEMES[site.themeId] || COLOR_THEMES['hyper-orange'] || COLOR_THEMES['indigo-violet'];
}

export function getSiteCssVariables(site: GeneratedWebsiteData): React.CSSProperties {
  const theme = getSiteTheme(site);
  const primary = theme.hexPrimary;
  const secondary = theme.hexSecondary;
  const hover = synthesizeHoverColor(primary);
  const contrast = theme.contrastText || (getLuminance(primary) > 0.65 ? '#090D18' : '#FFFFFF');

  // Convert hex to rgb for rgba variants
  const clean = primary.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16) || 0;
  const g = parseInt(clean.substring(2, 4), 16) || 0;
  const b = parseInt(clean.substring(4, 6), 16) || 0;

  return {
    '--site-primary': primary,
    '--site-secondary': secondary,
    '--site-primary-hover': hover,
    '--site-soft-bg': `rgba(${r}, ${g}, ${b}, 0.12)`,
    '--site-border-accent': `rgba(${r}, ${g}, ${b}, 0.35)`,
    '--site-glow': `rgba(${r}, ${g}, ${b}, 0.25)`,
    '--site-text-on-primary': contrast,
  } as React.CSSProperties;
}
