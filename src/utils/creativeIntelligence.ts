import type {
  ColorThemeId,
  DesignBlueprint,
  FontVibeId,
  GeneratedWebsiteData,
  VisualArchetypeId,
  WebsiteCategory,
  WebsiteItem,
} from '../types/website';

export interface ArchetypeDefinition {
  id: VisualArchetypeId;
  label: string;
  description: string;
  defaultDark: boolean;
  fontVibe: FontVibeId;
  themeId: ColorThemeId;
  heroLayout: 'split' | 'centered' | 'editorial-asymmetric' | 'stacked-bold' | 'card-showcase';
  whitespaceLevel: 'generous' | 'balanced' | 'compact';
  colorPalette: {
    primary: string;
    secondary: string;
    background: string;
    surface: string;
    accent: string;
    contrastRating: string;
    schemeName: string;
  };
  typographyPairing: {
    heading: string;
    body: string;
    rationale: string;
  };
  motionStrategy: {
    entrance: string;
    scrollEffects: string;
    hoverFidelity: string;
    reducedMotionSafe: boolean;
  };
}

export const ARCHETYPES: Record<VisualArchetypeId, ArchetypeDefinition> = {
  'luxury-editorial': {
    id: 'luxury-editorial',
    label: 'Luxury Editorial',
    description: 'High-end editorial aesthetic with refined serif typography, generous whitespace, and muted rich tones.',
    defaultDark: false,
    fontVibe: 'editorial',
    themeId: 'rose-plum',
    heroLayout: 'editorial-asymmetric',
    whitespaceLevel: 'generous',
    colorPalette: {
      primary: '#1c1917',
      secondary: '#44403c',
      background: '#fafaf9',
      surface: '#ffffff',
      accent: '#991b1b',
      contrastRating: 'AAA (12.4:1)',
      schemeName: 'Oat & Crimson Editorial',
    },
    typographyPairing: {
      heading: 'Playfair Display / Georgia',
      body: 'DM Sans',
      rationale: 'Elevated literary rhythm with authoritative editorial warmth.',
    },
    motionStrategy: {
      entrance: 'Slow cinematic fade-rise with 0.8s ease',
      scrollEffects: 'Subtle text line reveals and image parallax scale',
      hoverFidelity: 'Understated opacity and border tone shift',
      reducedMotionSafe: true,
    },
  },

  'minimal-architecture': {
    id: 'minimal-architecture',
    label: 'Minimal Architecture',
    description: 'Precise structural grid lines, disciplined mono accents, and restrained monochrome contrast.',
    defaultDark: false,
    fontVibe: 'minimal',
    themeId: 'emerald-slate',
    heroLayout: 'split',
    whitespaceLevel: 'generous',
    colorPalette: {
      primary: '#09090b',
      secondary: '#52525b',
      background: '#f4f4f5',
      surface: '#ffffff',
      accent: '#059669',
      contrastRating: 'AAA (15.2:1)',
      schemeName: 'Raw Concrete & Forest Stone',
    },
    typographyPairing: {
      heading: 'Plus Jakarta Sans (Medium)',
      body: 'DM Sans + JetBrains Mono',
      rationale: 'Clean geometric proportions with utilitarian architectural clarity.',
    },
    motionStrategy: {
      entrance: 'Crisp 0.35s geometric slide',
      scrollEffects: 'Linear grid-line draws and card elevation shifts',
      hoverFidelity: 'Subtle border stroke brightening',
      reducedMotionSafe: true,
    },
  },

  'creative-studio': {
    id: 'creative-studio',
    label: 'Creative Studio',
    description: 'Expressive typography, staggered portfolio compositions, and bold design-forward rhythm.',
    defaultDark: true,
    fontVibe: 'modern',
    themeId: 'indigo-violet',
    heroLayout: 'stacked-bold',
    whitespaceLevel: 'balanced',
    colorPalette: {
      primary: '#6366f1',
      secondary: '#8b5cf6',
      background: '#090d1a',
      surface: '#111827',
      accent: '#ec4899',
      contrastRating: 'AAA (9.8:1)',
      schemeName: 'Electric Iris & Deep Navy',
    },
    typographyPairing: {
      heading: 'Plus Jakarta Sans (Heavy Bold)',
      body: 'DM Sans',
      rationale: 'Punchy studio energy paired with accessible readability.',
    },
    motionStrategy: {
      entrance: 'Dynamic staggered reveal with subtle rotation',
      scrollEffects: 'Layered 3D tilt on cards and fluid backdrop glow',
      hoverFidelity: 'Multi-directional card lift and glowing shadow burst',
      reducedMotionSafe: true,
    },
  },

  'bold-punchy': {
    id: 'bold-punchy',
    label: 'Bold & Punchy',
    description: 'High-impact display typography, vibrant saturated accents, and urgent clear conversion paths.',
    defaultDark: false,
    fontVibe: 'modern',
    themeId: 'amber-warm',
    heroLayout: 'centered',
    whitespaceLevel: 'compact',
    colorPalette: {
      primary: '#ea580c',
      secondary: '#c2410c',
      background: '#fffbeb',
      surface: '#ffffff',
      accent: '#d97706',
      contrastRating: 'AAA (8.5:1)',
      schemeName: 'Warm Ember & High-Sun Citrus',
    },
    typographyPairing: {
      heading: 'Plus Jakarta Sans (Black / Extra-Bold)',
      body: 'DM Sans',
      rationale: 'Unmissable headline weight that drives immediate conversion.',
    },
    motionStrategy: {
      entrance: 'Bouncy spring 0.4s entrance',
      scrollEffects: 'Progressive badge pop-ins and button shimmer',
      hoverFidelity: 'Scale pop 1.03x with bright accent ring',
      reducedMotionSafe: true,
    },
  },

  'immersive-cinematic': {
    id: 'immersive-cinematic',
    label: 'Immersive Cinematic',
    description: 'Deep midnight obsidian backdrop, atmospheric radial glows, and theatrical depth.',
    defaultDark: true,
    fontVibe: 'modern',
    themeId: 'hyper-orange',
    heroLayout: 'card-showcase',
    whitespaceLevel: 'balanced',
    colorPalette: {
      primary: '#ea580c',
      secondary: '#f97316',
      background: '#07090e',
      surface: '#0d1017',
      accent: '#ea580c',
      contrastRating: 'AAA (14.2:1)',
      schemeName: 'Obsidian & Electric Orange Track',
    },
    typographyPairing: {
      heading: 'Plus Jakarta Sans (Display)',
      body: 'DM Sans',
      rationale: 'Cinematic wide stance that complements visual storytelling.',
    },
    motionStrategy: {
      entrance: 'Depth zoom and atmospheric ambient glow pulse',
      scrollEffects: 'Parallax floating elements and spatial depth blur',
      hoverFidelity: 'Radial glow follow and smooth perspective shift',
      reducedMotionSafe: true,
    },
  },

  'elegant-corporate': {
    id: 'elegant-corporate',
    label: 'Elegant Corporate & Advisory',
    description: 'Trustworthy, balanced, crisp corporate presentation with clear metrics and reassuring authority.',
    defaultDark: false,
    fontVibe: 'minimal',
    themeId: 'ocean-blue',
    heroLayout: 'split',
    whitespaceLevel: 'balanced',
    colorPalette: {
      primary: '#1e40af',
      secondary: '#0369a1',
      background: '#f8fafc',
      surface: '#ffffff',
      accent: '#0284c7',
      contrastRating: 'AAA (11.8:1)',
      schemeName: 'Deep Sapphire & Slate Pearl',
    },
    typographyPairing: {
      heading: 'Plus Jakarta Sans (Semi-Bold)',
      body: 'DM Sans',
      rationale: 'Calm institutional credibility suitable for finance and advisory.',
    },
    motionStrategy: {
      entrance: 'Clean 0.3s opacity and vertical glide',
      scrollEffects: 'Metric counters smoothly easing to final numbers',
      hoverFidelity: 'Subtle elevation shadow shift',
      reducedMotionSafe: true,
    },
  },

  'warm-organic': {
    id: 'warm-organic',
    label: 'Warm Organic & Artisanal',
    description: 'Natural clay, sand, olive tones with tactile craftsmanship and friendly human warmth.',
    defaultDark: false,
    fontVibe: 'editorial',
    themeId: 'amber-warm',
    heroLayout: 'editorial-asymmetric',
    whitespaceLevel: 'generous',
    colorPalette: {
      primary: '#78350f',
      secondary: '#92400e',
      background: '#fdfbf7',
      surface: '#ffffff',
      accent: '#b45309',
      contrastRating: 'AAA (9.2:1)',
      schemeName: 'Sunbaked Terracotta & Sandstone',
    },
    typographyPairing: {
      heading: 'Playfair Display',
      body: 'DM Sans',
      rationale: 'Warm handcrafted rhythm with approachable sophistication.',
    },
    motionStrategy: {
      entrance: 'Soft breathing fade with 0.6s ease',
      scrollEffects: 'Gentle card floating and soft ambient warmth shift',
      hoverFidelity: 'Warm border tone transition and soft card float',
      reducedMotionSafe: true,
    },
  },

  'playful-consumer': {
    id: 'playful-consumer',
    label: 'Playful Consumer Brand',
    description: 'Joyful color pops, rounded pill shapes, friendly badge styling, and optimistic tone.',
    defaultDark: false,
    fontVibe: 'modern',
    themeId: 'rose-plum',
    heroLayout: 'centered',
    whitespaceLevel: 'balanced',
    colorPalette: {
      primary: '#db2777',
      secondary: '#9333ea',
      background: '#fdf2f8',
      surface: '#ffffff',
      accent: '#f59e0b',
      contrastRating: 'AAA (7.8:1)',
      schemeName: 'Wild Berry & Golden Honey',
    },
    typographyPairing: {
      heading: 'Plus Jakarta Sans (Rounded Feel)',
      body: 'DM Sans',
      rationale: 'Upbeat consumer joy with approachable readability.',
    },
    motionStrategy: {
      entrance: 'Bouncy 0.4s pop-in with slight overshoot',
      scrollEffects: 'Playful icon rotations and pill wave animations',
      hoverFidelity: 'Playful 1.04x card bounce and candy shadow burst',
      reducedMotionSafe: true,
    },
  },

  'futuristic-tech': {
    id: 'futuristic-tech',
    label: 'Futuristic Technology',
    description: 'Cybernetic neon accents, tech HUD elements, dark crystalline glass, and high-speed precision.',
    defaultDark: true,
    fontVibe: 'minimal',
    themeId: 'ocean-blue',
    heroLayout: 'split',
    whitespaceLevel: 'balanced',
    colorPalette: {
      primary: '#06b6d4',
      secondary: '#3b82f6',
      background: '#030712',
      surface: '#0f172a',
      accent: '#10b981',
      contrastRating: 'AAA (13.5:1)',
      schemeName: 'Quantum Cyan & Carbon Mesh',
    },
    typographyPairing: {
      heading: 'Plus Jakarta Sans (Tech Weight)',
      body: 'DM Sans + JetBrains Mono',
      rationale: 'Engineered digital precision for next-generation developer & tech tools.',
    },
    motionStrategy: {
      entrance: 'Laser line swipe and HUD telemetry sequence',
      scrollEffects: 'Perspective grid shifts and subtle audio feedback',
      hoverFidelity: 'Cyan neon glow trail and crisp border illumination',
      reducedMotionSafe: true,
    },
  },

  'modern-saas': {
    id: 'modern-saas',
    label: 'Modern SaaS & Product',
    description: 'Clean conversion-driven layout with live feature toggles, clear pricing metrics, and polished product previews.',
    defaultDark: false,
    fontVibe: 'modern',
    themeId: 'indigo-violet',
    heroLayout: 'split',
    whitespaceLevel: 'balanced',
    colorPalette: {
      primary: '#4f46e5',
      secondary: '#6366f1',
      background: '#f8fafc',
      surface: '#ffffff',
      accent: '#06b6d4',
      contrastRating: 'AAA (10.4:1)',
      schemeName: 'Clean Indigo & Cloud Mist',
    },
    typographyPairing: {
      heading: 'Plus Jakarta Sans (Bold)',
      body: 'DM Sans',
      rationale: 'World-class tech product typography that balances elegance with scannability.',
    },
    motionStrategy: {
      entrance: 'Smooth 0.4s stagger upward with subtle card elevation',
      scrollEffects: 'Interactive UI mockups sliding into focus',
      hoverFidelity: 'Elevation shadow bloom and interactive cursor feedback',
      reducedMotionSafe: true,
    },
  },
};

/**
 * Intelligent Intent Analyzer: Evaluates the raw prompt, category, and desired tone
 * to determine the optimal Visual Archetype, Target Audience, and Design Blueprint.
 */
export function synthesizeDesignBlueprint(
  prompt: string,
  category: WebsiteCategory,
  requestedArchetype?: VisualArchetypeId
): DesignBlueprint {
  const lowerPrompt = prompt.toLowerCase();

  // If user requested a specific archetype explicitly, honor it directly
  let selectedArchetypeId: VisualArchetypeId = requestedArchetype || 'modern-saas';

  if (!requestedArchetype) {
    if (
      /motion|kinetic|interactive|studio|showreel|glsl|three\.?js|shader|spatial|3d/i.test(
        lowerPrompt
      ) ||
      category === 'Creative Studio'
    ) {
      selectedArchetypeId = 'immersive-cinematic';
    } else if (
      /saas|software|platform|cloud|api|dashboard|telemetry|analytics|pipeline|devtools/i.test(
        lowerPrompt
      ) ||
      category === 'Modern SaaS'
    ) {
      selectedArchetypeId = 'modern-saas';
    } else if (
      /agency|digital product|consultancy|growth|venture studio|marketing agency/i.test(
        lowerPrompt
      ) ||
      category === 'Agency'
    ) {
      selectedArchetypeId = 'creative-studio';
    } else if (
      /luxury|perfume|editorial|fashion|magazine|jewelry|boutique|artisan|slow living|ceramic|author|poet/i.test(
        lowerPrompt
      )
    ) {
      selectedArchetypeId = 'luxury-editorial';
    } else if (
      /architect|studio|timber|concrete|minimal|sculpture|interior|geometry|industrial/i.test(
        lowerPrompt
      )
    ) {
      selectedArchetypeId = 'minimal-architecture';
    } else if (
      /portfolio|creative|motion|video|3d developer|freelance designer|illustrator|director/i.test(
        lowerPrompt
      ) &&
      category === 'Portfolio'
    ) {
      selectedArchetypeId = 'creative-studio';
    } else if (
      /gym|fitness|boxing|energy|rush|esports|tournament|gaming|launch drop|streetwear|bold/i.test(
        lowerPrompt
      )
    ) {
      selectedArchetypeId = lowerPrompt.includes('gaming') || lowerPrompt.includes('esports')
        ? 'futuristic-tech'
        : 'bold-punchy';
    } else if (
      /sci-fi|cyber|space|astronomy|cinema|theatrical|marvel|thor|dark universe/i.test(lowerPrompt)
    ) {
      selectedArchetypeId = 'immersive-cinematic';
    } else if (
      /finance|consulting|accounting|legal|law|corporate|advisory|tax|wealth|capital/i.test(
        lowerPrompt
      )
    ) {
      selectedArchetypeId = 'elegant-corporate';
    } else if (
      /coffee|bakery|garden|pottery|tea|plant|organic|farm|honey|candle|wellness/i.test(
        lowerPrompt
      )
    ) {
      selectedArchetypeId = 'warm-organic';
    } else if (
      /kids|children|toy|candy|party|pet|puppy|playful|snack|fun|ice cream/i.test(lowerPrompt)
    ) {
      selectedArchetypeId = 'playful-consumer';
    } else if (
      /ai|robotics|quantum|api|developer|python|blockchain|cloud|cybersecurity|algorithm/i.test(
        lowerPrompt
      )
    ) {
      selectedArchetypeId = 'futuristic-tech';
    } else {
      // Category Defaults
      switch (category) {
        case 'Blog':
          selectedArchetypeId = 'luxury-editorial';
          break;
        case 'Portfolio':
          selectedArchetypeId = 'creative-studio';
          break;
        case 'Business':
          selectedArchetypeId = 'elegant-corporate';
          break;
        case 'Education':
          selectedArchetypeId = 'modern-saas';
          break;
        case 'E-commerce':
          selectedArchetypeId = 'warm-organic';
          break;
        case 'Gaming':
          selectedArchetypeId = 'futuristic-tech';
          break;
      }
    }
  }

  const def = ARCHETYPES[selectedArchetypeId];

  // Derive Audience & Purpose from prompt
  const audience = deriveAudience(lowerPrompt, category);
  const purpose = derivePurpose(lowerPrompt, category);
  const brandPersonality = derivePersonality(selectedArchetypeId, category);

  return {
    id: `bp-${Date.now()}`,
    analyzedIntent: prompt.trim() || `Tailored high-converting ${category} website`,
    purpose,
    targetAudience: audience,
    brandPersonality,
    visualDirection: selectedArchetypeId,
    visualDirectionLabel: def.label,
    typographyPairing: def.typographyPairing,
    colorPalette: def.colorPalette,
    layoutRhythm: {
      heroLayout: def.heroLayout,
      whitespaceLevel: def.whitespaceLevel,
      sectionOrder: ['hero', 'metrics', 'about', 'showcase', 'stories', 'contact'],
    },
    motionStrategy: def.motionStrategy,
    interactionModel: {
      primaryAction: category === 'E-commerce' ? 'Add to Bag' : category === 'Education' ? 'Enroll / Book Seat' : 'Contact / Consultation',
      interactiveModules: ['Responsive Navigation', 'Live Bag / Inquiry Drawer', 'Inline Text Editor', 'Mobile Device Frame'],
      formValidationRules: 'Required email format check + minimum 3 character name + confirmation toast',
    },
    accessibilitySummary: `WCAG AA compliant (${def.colorPalette.contrastRating}), high-contrast foreground, keyboard navigable, screen-reader friendly semantic tags.`,
  };
}

function deriveAudience(lower: string, cat: WebsiteCategory): string {
  if (lower.includes('motion') || lower.includes('studio') || lower.includes('kinetic')) {
    return 'Creative directors, brand founders, and product teams seeking high-end motion design and interactive digital platforms';
  }
  if (lower.includes('saas') || lower.includes('platform') || lower.includes('api')) {
    return 'Engineering leads, product managers, and modern software teams needing real-time reliability and scale';
  }
  if (lower.includes('agency')) {
    return 'Ambitious founders, enterprise innovators, and marketing leaders seeking transformative digital products';
  }
  if (lower.includes('coffee') || lower.includes('cafe')) return 'Coffee enthusiasts, local neighborhood patrons, and subscription bean lovers';
  if (lower.includes('dental') || lower.includes('clinic')) return 'Local patients seeking caring dental health with clear transparent pricing';
  if (lower.includes('finance') || lower.includes('consult')) return 'Independent founders, small businesses, and growing agency owners';
  if (lower.includes('photo') || lower.includes('architect')) return 'Architectural firms, creative directors, and editorial art buyers';
  if (lower.includes('python') || lower.includes('robot')) return 'Curious middle-school students, beginner coders, and forward-thinking parents';
  if (lower.includes('ceramic') || lower.includes('homeware')) return 'Conscious homeowners, mindful interior enthusiasts, and design collectors';
  if (lower.includes('gaming') || lower.includes('esports')) return 'Competitive tournament squads, streamers, and passionate esports players';
  switch (cat) {
    case 'Creative Studio':
      return 'Brands and founders demanding award-winning motion interfaces and bespoke visual identity';
    case 'Modern SaaS':
      return 'Tech-forward development teams and scale-up leaders';
    case 'Agency':
      return 'High-growth businesses looking for an end-to-end digital partner';
    case 'E-commerce':
      return 'Mindful shoppers seeking high-quality curated products with transparent details';
    case 'Education':
      return 'Eager learners looking for friendly, accessible, cohort-based mentorship';
    case 'Portfolio':
      return 'Prospective clients, creative directors, and agency talent leads';
    case 'Blog':
      return 'Thoughtful readers seeking practical insights and long-form inspiration';
    case 'Gaming':
      return 'Enthusiastic gamers seeking tournaments, custom gear, and squad chat';
    case 'Business':
    default:
      return 'Prospective clients seeking dependable expertise and clear transparent outcomes';
  }
}

function derivePurpose(lower: string, cat: WebsiteCategory): string {
  if (lower.includes('motion') || lower.includes('studio') || lower.includes('kinetic')) {
    return 'Demonstrate motion-first design craft, present interactive case studies, and book high-value creative partnerships.';
  }
  if (lower.includes('saas') || lower.includes('platform') || lower.includes('cloud')) {
    return 'Demonstrate platform speed and reliability, convert trial signups, and showcase real-time telemetry capabilities.';
  }
  if (lower.includes('agency')) {
    return 'Communicate strategic capabilities, showcase client outcomes, and schedule discovery calls.';
  }
  if (lower.includes('book') || lower.includes('appoint')) return 'Generate qualified appointment bookings and answer visitor questions clearly.';
  if (lower.includes('shop') || lower.includes('sell') || lower.includes('mug') || lower.includes('cloth')) return 'Showcase flagship products, drive cart conversions, and build customer loyalty.';
  if (lower.includes('hire') || lower.includes('freelance')) return 'Attract high-value creative commissions and showcase proof of craftsmanship.';
  switch (cat) {
    case 'Creative Studio':
      return 'Showcase kinetic craftsmanship, engage visitors with fluid interactions, and secure client commissions.';
    case 'Modern SaaS':
      return 'Drive platform adoption, accelerate developer onboarding, and display real-time performance.';
    case 'Agency':
      return 'Position as industry authority, demonstrate proven ROI, and generate qualified inbound inquiries.';
    case 'E-commerce':
      return 'Provide frictionless product browsing, instant cart evaluation, and effortless checkout.';
    case 'Portfolio':
      return 'Establish design authority, exhibit standout case studies, and facilitate quick client contact.';
    case 'Education':
      return 'Demystify complex subjects, demonstrate beginner progress, and fill upcoming cohort seats.';
    case 'Blog':
      return 'Deliver serene reading experiences, deepen subscriber loyalty, and archive essays.';
    case 'Gaming':
      return 'Ignite competitive excitement, register teams for leagues, and promote equipment.';
    case 'Business':
    default:
      return 'Build immediate trust, explain core service offerings, and prompt inquiry submissions.';
  }
}

function derivePersonality(archetype: VisualArchetypeId, cat: WebsiteCategory): string {
  switch (archetype) {
    case 'luxury-editorial':
      return 'Poised, refined, understated, literary, and discerning';
    case 'minimal-architecture':
      return 'Disciplined, structural, authentic, honest, and unadorned';
    case 'creative-studio':
      return 'Design-forward, expressive, original, audacious, and energetic';
    case 'bold-punchy':
      return 'High-voltage, assertive, direct, urgent, and confident';
    case 'immersive-cinematic':
      return 'Epic, theatrical, atmospheric, mysterious, and awe-inspiring';
    case 'elegant-corporate':
      return 'Authoritative, dependable, crystal-clear, transparent, and experienced';
    case 'warm-organic':
      return 'Tactile, grounded, comforting, artisanal, and welcoming';
    case 'playful-consumer':
      return 'Joyful, uplifting, sunny, accessible, and delightful';
    case 'futuristic-tech':
      return 'Hyper-precise, visionary, cutting-edge, agile, and cybernetic';
    case 'modern-saas':
    default:
      return 'Professional, frictionless, intelligent, modern, and reliable';
  }
}
