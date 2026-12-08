export type WebsiteCategory =
  | 'Creative Studio'
  | 'Modern SaaS'
  | 'Portfolio'
  | 'Agency'
  | 'Business'
  | 'Education'
  | 'E-commerce'
  | 'Blog'
  | 'Gaming';

export type ColorThemeId =
  | 'indigo-violet'
  | 'ocean-blue'
  | 'emerald-slate'
  | 'amber-warm'
  | 'rose-plum'
  | 'hyper-orange'
  | 'monochrome-silver';

export type FontVibeId = 'modern' | 'editorial' | 'minimal';

export type ViewportMode = 'desktop' | 'tablet' | 'mobile';

export type GenerationSource = 'ai' | 'prototype';

export interface WebsiteItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  priceOrMeta: string;
  ctaLabel: string;
}

export interface WebsiteTestimonial {
  quote: string;
  author: string;
  role: string;
}

export interface HypercarSpecs {
  horsepower: string;
  acceleration: string;
  topSpeed: string;
  powertrain: string;
  curbWeight: string;
  downforce: string;
}

export interface VehicleColorOption {
  id: string;
  name: string;
  hex: string;
  accentHex: string;
  description: string;
  imageUrl?: string;
}

export interface GeneratedWebsiteData {
  brandName: string;
  tagline: string;
  category: WebsiteCategory;
  heroHeadline: string;
  heroSubheadline: string;
  primaryCta: string;
  secondaryCta: string;
  aboutTitle: string;
  aboutBody: string;
  sectionTitle: string;
  sectionSubtitle: string;
  items: WebsiteItem[];
  highlightMetrics: Array<{
    value: string;
    label: string;
  }>;
  testimonial: WebsiteTestimonial;
  contactTitle: string;
  contactSubtitle: string;
  contactEmail: string;
  footerNote: string;
  themeId: ColorThemeId;
  darkPreview: boolean;
  fontVibe: FontVibeId;
  heroImageUrl: string;
  secondaryImageUrl?: string;
  cockpitImageUrl?: string;
  aeroImageUrl?: string;
  hypercarSpecs?: HypercarSpecs;
  vehicleColors?: VehicleColorOption[];
  selectedVehicleColor?: string;
  tastePersona?: string;
  spatial3DEnabled?: boolean;
  visualArchetype?: VisualArchetypeId;
  blueprint?: DesignBlueprint;
  verificationReport?: VerificationReport;
  seo?: WebsiteSeoConfig;
  customAccentColor?: string;
  customSecondaryColor?: string;
  animationIntensity?: 'gentle' | 'balanced' | 'high-motion';
  kineticHero?: boolean;
  marqueeRibbon?: string[];
  sections?: string[];
  servicesList?: Array<{
    number: string;
    title: string;
    description: string;
    tags: string[];
  }>;
  caseStudies?: Array<{
    id: string;
    client: string;
    year: string;
    title: string;
    metric: string;
    linkText?: string;
  }>;
  faqItems?: Array<{
    question: string;
    answer: string;
  }>;
  pricingTiers?: Array<{
    id: string;
    name: string;
    monthlyPrice: string;
    annualPrice: string;
    description: string;
    popular?: boolean;
    features: string[];
    ctaLabel: string;
  }>;
  interactiveTabs?: Array<{
    id: string;
    label: string;
    title: string;
    description: string;
    metric?: string;
  }>;
}

export interface WebsiteSeoConfig {
  metaTitle: string;
  metaDescription: string;
  ogTitle: string;
  ogDescription: string;
  ogImageUrl: string;
  ogImageAlt?: string;
  ogType?: 'website' | 'article' | 'product' | 'profile';
  twitterCard?: 'summary_large_image' | 'summary';
  canonicalUrl?: string;
  keywords?: string[];
  author?: string;
  structuredDataType?: 'WebApplication' | 'Organization' | 'Person' | 'Product' | 'LocalBusiness';
}

export type VisualArchetypeId =
  | 'luxury-editorial'
  | 'minimal-architecture'
  | 'creative-studio'
  | 'bold-punchy'
  | 'immersive-cinematic'
  | 'elegant-corporate'
  | 'warm-organic'
  | 'playful-consumer'
  | 'futuristic-tech'
  | 'modern-saas';

export interface DesignBlueprint {
  id: string;
  analyzedIntent: string;
  purpose: string;
  targetAudience: string;
  brandPersonality: string;
  visualDirection: VisualArchetypeId;
  visualDirectionLabel: string;
  typographyPairing: {
    heading: string;
    body: string;
    rationale: string;
  };
  colorPalette: {
    primary: string;
    secondary: string;
    background: string;
    surface: string;
    accent: string;
    contrastRating: string;
    schemeName: string;
  };
  layoutRhythm: {
    heroLayout: 'split' | 'centered' | 'editorial-asymmetric' | 'stacked-bold' | 'card-showcase';
    whitespaceLevel: 'generous' | 'balanced' | 'compact';
    sectionOrder: string[];
  };
  motionStrategy: {
    entrance: string;
    scrollEffects: string;
    hoverFidelity: string;
    reducedMotionSafe: boolean;
  };
  interactionModel: {
    primaryAction: string;
    interactiveModules: string[];
    formValidationRules: string;
  };
  accessibilitySummary: string;
}

export interface VerificationCheck {
  id: string;
  category: 'syntax' | 'responsive' | 'interactive' | 'contrast' | 'motion' | 'links';
  title: string;
  status: 'passed' | 'warning' | 'verified';
  detail: string;
}

export interface VerificationReport {
  timestamp: string;
  overallScore: number;
  checks: VerificationCheck[];
  testedViewports: ('mobile' | 'tablet' | 'desktop')[];
  summary: string;
}

export interface ColorThemeConfig {
  id: ColorThemeId | 'custom';
  name: string;
  swatchClass: string;
  primaryBg: string;
  primaryHover: string;
  accentText: string;
  softBg: string;
  borderAccent: string;
  gradientHero: string;
  hexPrimary: string;
  hexSecondary: string;
  contrastText?: string;
}
