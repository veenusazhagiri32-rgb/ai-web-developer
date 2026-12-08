import { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Compass,
  Layers,
  Pencil,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  X,
  Zap,
  HelpCircle,
  Tag,
  MessageSquare,
  Grid,
  Users,
  Image as ImageIcon,
  BarChart3,
  Mail,
} from 'lucide-react';
import { COLOR_THEMES } from '../data/starterTemplates';
import type { GeneratedWebsiteData, VisualArchetypeId, WebsiteItem } from '../types/website';
import { getSiteTheme, getSiteCssVariables } from '../utils/themeUtils';
import { DesignBlueprintModal } from './DesignBlueprintModal';
import { ARCHETYPES, synthesizeDesignBlueprint } from '../utils/creativeIntelligence';
import { runWebsiteSelfVerification } from '../utils/selfVerification';

interface WebsitePreviewRendererProps {
  site: GeneratedWebsiteData;
  inlineEditMode: boolean;
  onUpdateSite: (updater: (prev: GeneratedWebsiteData) => GeneratedWebsiteData) => void;
}

interface EditableTextProps {
  value: string;
  onSave: (next: string) => void;
  inlineEditMode: boolean;
  multiline?: boolean;
  className?: string;
  style?: React.CSSProperties;
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'blockquote';
}

function EditableText({
  value,
  onSave,
  inlineEditMode,
  multiline = false,
  className = '',
  style,
  as = 'p',
}: EditableTextProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value || '');

  useEffect(() => {
    setDraft(value || '');
  }, [value]);

  const commit = () => {
    const trimmed = draft.trim();
    if (trimmed) {
      onSave(trimmed);
    } else {
      setDraft(value || '');
    }
    setEditing(false);
  };

  if (inlineEditMode && editing) {
    return (
      <span className="inline-flex w-full flex-col gap-1.5">
        {multiline ? (
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={3}
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setDraft(value || '');
                setEditing(false);
              }
            }}
            className="w-full rounded-lg border-2 border-indigo-500 bg-slate-950/90 px-3 py-2 text-sm text-white focus:outline-none"
          />
        ) : (
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit();
              if (e.key === 'Escape') {
                setDraft(value || '');
                setEditing(false);
              }
            }}
            className="w-full rounded-lg border-2 border-indigo-500 bg-slate-950/90 px-3 py-1.5 text-sm text-white focus:outline-none"
          />
        )}
        <span className="flex items-center gap-2">
          <button
            type="button"
            onClick={commit}
            className="rounded bg-indigo-600 px-2 py-0.5 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => {
              setDraft(value || '');
              setEditing(false);
            }}
            className="text-xs text-slate-400 hover:text-white cursor-pointer"
          >
            Cancel
          </button>
        </span>
      </span>
    );
  }

  const Tag = as;

  if (inlineEditMode) {
    return (
      <Tag
        style={style}
        onClick={() => setEditing(true)}
        className={`${className} group relative cursor-pointer rounded-sm outline-1 outline-dashed outline-indigo-400/60 hover:bg-indigo-500/10 transition-colors`}
        title="Click to edit text"
      >
        {value || ''}
        <Pencil className="absolute -right-5 top-0 h-3 w-3 text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity" />
      </Tag>
    );
  }

  return <Tag style={style} className={className}>{value || ''}</Tag>;
}

export function WebsitePreviewRenderer({
  site,
  inlineEditMode,
  onUpdateSite,
}: WebsitePreviewRendererProps) {
  const prefersReduced = useReducedMotion();
  const [bagItems, setBagItems] = useState<WebsiteItem[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [activeModalItem, setActiveModalItem] = useState<WebsiteItem | null>(null);
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submissionInfo, setSubmissionInfo] = useState<{ name: string; email: string; time: string } | null>(null);
  const [imageError, setImageError] = useState(false);
  const [blueprintModalOpen, setBlueprintModalOpen] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [annualBilling, setAnnualBilling] = useState(true);
  const [activeTabId, setActiveTabId] = useState<string>('0');

  if (!site) {
    return (
      <div className="flex min-h-[400px] w-full items-center justify-center p-8 text-center">
        <p className="text-sm text-slate-400">Loading website preview...</p>
      </div>
    );
  }

  const theme = getSiteTheme(site);
  const cssVars = getSiteCssVariables(site);
  const isDark = site.darkPreview;
  const heroLayout = site.blueprint?.layoutRhythm?.heroLayout || 'split';

  const headingFontClass =
    site.fontVibe === 'editorial'
      ? 'font-editorial'
      : site.fontVibe === 'minimal'
        ? 'font-body tracking-tight'
        : 'font-display tracking-tight';

  const canvasClass = isDark ? 'bg-[#06080F] text-slate-100' : 'bg-slate-50 text-slate-900';
  const surfaceClass = isDark
    ? 'bg-[#0D1222] border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';
  const mutedText = isDark ? 'text-slate-400' : 'text-slate-600';
  const borderClass = isDark ? 'border-slate-800/80' : 'border-slate-200';

  const handleCardAction = (item: WebsiteItem) => {
    if (inlineEditMode) return;
    if (site.category === 'E-commerce') {
      setBagItems((prev) => [...prev, item]);
      setBagOpen(true);
    } else {
      setActiveModalItem(item);
    }
  };

  const handleApplyArchetype = (archetypeId: VisualArchetypeId) => {
    const archDef = ARCHETYPES[archetypeId];
    const newBp = synthesizeDesignBlueprint(
      (site.brandName || 'Studio') + ' ' + (site.tagline || ''),
      site.category || 'Creative Studio',
      archetypeId
    );
    onUpdateSite((prev) => {
      const updated: GeneratedWebsiteData = {
        ...prev,
        themeId: archDef.themeId,
        fontVibe: archDef.fontVibe,
        darkPreview: archDef.defaultDark,
        visualArchetype: archetypeId,
        blueprint: newBp,
      };
      updated.verificationReport = runWebsiteSelfVerification(updated);
      return updated;
    });
  };

  const handleRerunVerification = () => {
    onUpdateSite((prev) => ({
      ...prev,
      verificationReport: runWebsiteSelfVerification(prev),
    }));
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(contactEmail.trim())) {
      setFormError('Please enter a valid email address (e.g. name@domain.com).');
      return;
    }

    if (contactName.trim().length < 2) {
      setFormError('Please provide your name or business.');
      return;
    }

    setSubmissionInfo({
      name: contactName.trim(),
      email: contactEmail.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
    setContactSubmitted(true);
  };

  const marqueeKeywords = site.marqueeRibbon && site.marqueeRibbon.length > 0
    ? site.marqueeRibbon
    : [
        'KINETIC TYPOGRAPHY',
        'MOTION ARCHITECTURE',
        '3D SPATIAL SYSTEMS',
        'BENTO SHOWCASES',
        'FLUID TRANSITIONS',
        'ACCESSIBLE MOTION',
        'RESPONSIVE CLARITY',
        'PERFORMANCE FIRST',
      ];

  const motionVariants = {
    hidden: { opacity: prefersReduced ? 1 : 0, y: prefersReduced ? 0 : 16 },
    visible: (custom: number) => ({
      opacity: 1,
      y: 0,
      transition: {
        duration: prefersReduced ? 0 : 0.45,
        delay: prefersReduced ? 0 : custom * 0.08,
        ease: [0.16, 1, 0.3, 1] as const,
      },
    }),
  };

  const activeSections = site.sections && site.sections.length > 0 ? site.sections : [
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

  const safeHighlightMetrics = site.highlightMetrics || [
    { value: '100%', label: 'Responsive Design & Code Quality' },
    { value: '60 FPS', label: 'Smooth Animation Benchmark' },
    { value: 'WCAG', label: 'Accessible Semantic Markup' },
  ];

  const safeItems = site.items || [
    { id: 'item-1', title: 'Featured Module One', subtitle: 'System', description: 'Engineered for high performance and clarity.', priceOrMeta: 'Standard', ctaLabel: 'Learn More' },
    { id: 'item-2', title: 'Featured Module Two', subtitle: 'Platform', description: 'Seamless scaling across desktop and mobile viewports.', priceOrMeta: 'Advanced', ctaLabel: 'Explore' },
    { id: 'item-3', title: 'Featured Module Three', subtitle: 'Atelier', description: 'Crafted with precision typography and tactile aesthetics.', priceOrMeta: 'Custom', ctaLabel: 'Discover' },
  ];

  const safeServices = site.servicesList || [];
  const safePricing = site.pricingTiers || [];
  const safeFaq = site.faqItems || [];
  const safeCaseStudies = site.caseStudies || [];
  const safeTestimonial = site.testimonial || {
    quote: 'The output quality and fluid interactions exceeded expectations entirely.',
    author: 'Elena Vance',
    role: 'Creative Director',
  };

  return (
    <div style={cssVars} className={`relative min-h-[620px] w-full transition-colors duration-200 ${canvasClass}`}>
      {/* Motion-First Intelligence Bar */}
      <div className={`px-5 py-2.5 text-[11px] font-bold border-b tracking-wider uppercase flex flex-wrap items-center justify-between gap-3 ${borderClass} ${isDark ? 'bg-gradient-to-r from-cyan-950/40 via-indigo-950/50 to-blue-950/40 text-cyan-200' : 'bg-gradient-to-r from-cyan-50 via-indigo-50 to-blue-50 text-indigo-900'}`}>
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
          <span>Motion-First Architecture · {site.blueprint?.visualDirectionLabel || 'Kinetic Studio'}</span>
          {site.verificationReport && (
            <span className="rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 px-2 py-0.5 text-[10px] font-mono">
              Audit: {site.verificationReport.overallScore}% Verified
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setBlueprintModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-600/20 px-3 py-1 text-[11px] font-semibold text-cyan-100 hover:bg-cyan-600/40 transition-colors cursor-pointer"
        >
          <Compass className="h-3 w-3" />
          <span>Design Blueprint &amp; 10 Archetypes</span>
        </button>
      </div>

      {/* Top Navigation Bar - Single Line 3-Zone Contract */}
      <header className={`border-b ${borderClass} px-5 py-4 sm:px-8`}>
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6">
          <EditableText
            as="span"
            value={site.brandName || 'Brand'}
            inlineEditMode={inlineEditMode}
            onSave={(val) => onUpdateSite((prev) => ({ ...prev, brandName: val }))}
            className={`${headingFontClass} text-lg font-bold whitespace-nowrap shrink-0`}
          />

          <nav className={`hidden md:flex items-center gap-6 text-sm font-medium ${mutedText}`}>
            <a href="#preview-about" className="hover:text-cyan-400 transition-colors whitespace-nowrap">
              About
            </a>
            <a href="#preview-showcase" className="hover:text-cyan-400 transition-colors whitespace-nowrap">
              {site.category === 'E-commerce'
                ? 'Collection'
                : site.category === 'Education'
                  ? 'Cohorts'
                  : site.category === 'Modern SaaS'
                    ? 'Features'
                    : 'Work'}
            </a>
            {safeServices.length > 0 && (
              <a href="#preview-services" className="hover:text-cyan-400 transition-colors whitespace-nowrap">
                Capabilities
              </a>
            )}
            {safePricing.length > 0 && (
              <a href="#preview-pricing" className="hover:text-cyan-400 transition-colors whitespace-nowrap">
                Pricing
              </a>
            )}
            <a href="#preview-stories" className="hover:text-cyan-400 transition-colors whitespace-nowrap">
              Stories
            </a>
            <a href="#preview-contact" className="hover:text-cyan-400 transition-colors whitespace-nowrap">
              Contact
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {site.category === 'E-commerce' && (
              <button
                type="button"
                onClick={() => setBagOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${borderClass}`}
              >
                <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="tabular-nums">Bag ({bagItems.length})</span>
              </button>
            )}
            <a
              href="#preview-contact"
              style={{ backgroundColor: theme.hexPrimary, color: theme.contrastText || '#ffffff' }}
              className="rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-all hover:scale-105 active:scale-95 shadow-md shadow-indigo-500/20"
            >
              {site.primaryCta || 'Get Started'}
            </a>
          </div>
        </div>
      </header>

      {/* Interactive Shopping Bag Drawer (E-commerce) */}
      {site.category === 'E-commerce' && bagOpen && (
        <div
          className={`border-b ${borderClass} ${isDark ? 'bg-[#0F1733]' : 'bg-slate-100'} px-5 py-4 sm:px-8`}
        >
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold">
                Your Shopping Bag ({bagItems.length}{' '}
                {bagItems.length === 1 ? 'item' : 'items'})
              </p>
              <p className={`text-xs ${mutedText}`}>
                {bagItems.length === 0
                  ? 'Click "Add to Bag" on any product card below to test the cart.'
                  : bagItems.map((b) => `${b.title} (${b.priceOrMeta})`).join(' · ')}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {bagItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => setBagItems([])}
                  className="rounded-lg border border-slate-500/30 px-3 py-1.5 text-xs font-medium cursor-pointer hover:opacity-80"
                >
                  Clear Bag
                </button>
              )}
              <button
                type="button"
                onClick={() => setBagOpen(false)}
                className="rounded-lg p-1.5 cursor-pointer hover:opacity-70"
                aria-label="Close shopping bag"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dynamic Sections Loop */}
      {activeSections.map((secId, sIdx) => {
        const key = `${secId}-${sIdx}`;
        switch (secId) {
          case 'hero':
            return (
              <section key={key} className="relative overflow-hidden px-5 py-16 sm:px-8 sm:py-24">
                <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-gradient-to-tr from-cyan-500/10 via-indigo-500/15 to-transparent blur-3xl pointer-events-none" />

                <div className="relative mx-auto max-w-6xl">
                  {heroLayout === 'centered' ? (
                    <div className="mx-auto max-w-3xl flex flex-col items-center text-center">
                      <motion.div
                        custom={0}
                        initial="hidden"
                        animate="visible"
                        variants={motionVariants}
                        className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 mb-4"
                      >
                        <Sparkles className="h-3 w-3" />
                        <EditableText
                          as="span"
                          value={site.tagline || ''}
                          inlineEditMode={inlineEditMode}
                          onSave={(val) => onUpdateSite((prev) => ({ ...prev, tagline: val }))}
                        />
                      </motion.div>

                      <motion.div custom={1} initial="hidden" animate="visible" variants={motionVariants}>
                        <EditableText
                          as="h1"
                          value={site.heroHeadline || ''}
                          inlineEditMode={inlineEditMode}
                          onSave={(val) => onUpdateSite((prev) => ({ ...prev, heroHeadline: val }))}
                          className={`${headingFontClass} text-4xl font-extrabold sm:text-6xl leading-[1.08] [text-wrap:balance] tracking-tight`}
                        />
                      </motion.div>

                      <motion.div custom={2} initial="hidden" animate="visible" variants={motionVariants}>
                        <EditableText
                          as="p"
                          multiline
                          value={site.heroSubheadline || ''}
                          inlineEditMode={inlineEditMode}
                          onSave={(val) => onUpdateSite((prev) => ({ ...prev, heroSubheadline: val }))}
                          className={`mt-5 max-w-2xl text-base sm:text-lg leading-relaxed ${mutedText}`}
                        />
                      </motion.div>

                      <motion.div
                        custom={3}
                        initial="hidden"
                        animate="visible"
                        variants={motionVariants}
                        className="mt-8 flex flex-wrap items-center justify-center gap-3.5"
                      >
                        <a
                          href="#preview-contact"
                          style={{ backgroundColor: theme.hexPrimary, color: theme.contrastText || '#ffffff' }}
                          className="rounded-xl px-7 py-3 text-sm font-bold shadow-lg shadow-indigo-500/25 transition-all hover:scale-105 active:scale-95"
                        >
                          {site.primaryCta || 'Get Started'}
                        </a>
                        <a
                          href="#preview-showcase"
                          className={`rounded-xl border px-6 py-3 text-sm font-semibold transition-all hover:border-slate-400 ${borderClass} ${
                            isDark ? 'bg-slate-900/60' : 'bg-white'
                          }`}
                        >
                          {site.secondaryCta || 'Learn More'}
                        </a>
                      </motion.div>

                      <motion.div
                        custom={4}
                        initial="hidden"
                        animate="visible"
                        variants={motionVariants}
                        className={`mt-12 w-full overflow-hidden rounded-2xl border ${borderClass} shadow-2xl relative max-h-[420px]`}
                      >
                        {!imageError && site.heroImageUrl ? (
                          <img
                            src={site.heroImageUrl}
                            alt={`${site.brandName || 'Brand'} showcase`}
                            referrerPolicy="no-referrer"
                            onError={() => setImageError(true)}
                            className="h-72 sm:h-96 w-full object-cover transition-transform duration-700 hover:scale-102"
                          />
                        ) : (
                          <div className={`flex h-72 sm:h-96 w-full items-center justify-center bg-gradient-to-br ${theme.gradientHero} p-8 text-center text-white`}>
                            <div>
                              <p className={`${headingFontClass} text-3xl font-extrabold`}>{site.brandName || 'Brand'}</p>
                              <p className="mt-2 text-sm opacity-80">{site.tagline || ''}</p>
                            </div>
                          </div>
                        )}
                      </motion.div>
                    </div>
                  ) : (
                    <div className="grid gap-12 lg:grid-cols-12 items-center">
                      <div className="lg:col-span-7 space-y-5">
                        <motion.div
                          custom={0}
                          initial="hidden"
                          animate="visible"
                          variants={motionVariants}
                          className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30"
                        >
                          <Sparkles className="h-3 w-3" />
                          <EditableText
                            as="span"
                            value={site.tagline || ''}
                            inlineEditMode={inlineEditMode}
                            onSave={(val) => onUpdateSite((prev) => ({ ...prev, tagline: val }))}
                          />
                        </motion.div>

                        <motion.div custom={1} initial="hidden" animate="visible" variants={motionVariants}>
                          <EditableText
                            as="h1"
                            value={site.heroHeadline || ''}
                            inlineEditMode={inlineEditMode}
                            onSave={(val) => onUpdateSite((prev) => ({ ...prev, heroHeadline: val }))}
                            className={`${headingFontClass} text-3xl sm:text-5xl lg:text-[3.25rem] font-extrabold leading-[1.08] [text-wrap:balance] tracking-tight`}
                          />
                        </motion.div>

                        <motion.div custom={2} initial="hidden" animate="visible" variants={motionVariants}>
                          <EditableText
                            as="p"
                            multiline
                            value={site.heroSubheadline || ''}
                            inlineEditMode={inlineEditMode}
                            onSave={(val) => onUpdateSite((prev) => ({ ...prev, heroSubheadline: val }))}
                            className={`max-w-xl text-base sm:text-lg leading-relaxed ${mutedText}`}
                          />
                        </motion.div>

                        <motion.div
                          custom={3}
                          initial="hidden"
                          animate="visible"
                          variants={motionVariants}
                          className="pt-2 flex flex-wrap items-center gap-3.5"
                        >
                          <a
                            href="#preview-contact"
                            style={{ backgroundColor: theme.hexPrimary, color: theme.contrastText || '#ffffff' }}
                            className="rounded-xl px-6 py-3 text-sm font-bold shadow-lg shadow-indigo-500/25 transition-all hover:scale-105 active:scale-95"
                          >
                            {site.primaryCta || 'Get Started'}
                          </a>
                          <a
                            href="#preview-showcase"
                            className={`rounded-xl border px-5 py-3 text-sm font-semibold transition-all hover:border-slate-400 ${borderClass} ${
                              isDark ? 'bg-slate-900/60' : 'bg-white'
                            }`}
                          >
                            {site.secondaryCta || 'Learn More'}
                          </a>
                        </motion.div>

                        <motion.div
                          custom={4}
                          initial="hidden"
                          animate="visible"
                          variants={motionVariants}
                          className="pt-4 flex items-center gap-6 text-xs text-slate-400 border-t border-slate-800/60"
                        >
                          <div className="flex items-center gap-1.5 text-amber-400">
                            {[1, 2, 3, 4, 5].map((i) => (
                              <Star key={i} className="h-3.5 w-3.5 fill-current" />
                            ))}
                          </div>
                          <span>Verified 5.0 Rating</span>
                          <span>·</span>
                          <span>Production-Grade Responsive</span>
                        </motion.div>
                      </div>

                      <div className="lg:col-span-5">
                        <motion.div
                          custom={3}
                          initial="hidden"
                          animate="visible"
                          variants={motionVariants}
                          className={`relative overflow-hidden rounded-2xl border ${borderClass} shadow-2xl group min-h-[300px] sm:min-h-[380px] flex items-center justify-center`}
                        >
                          {!imageError && site.heroImageUrl ? (
                            <img
                              src={site.heroImageUrl}
                              alt={site.brandName || 'Brand'}
                              referrerPolicy="no-referrer"
                              onError={() => setImageError(true)}
                              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                            />
                          ) : (
                            <div className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${theme.gradientHero} p-8 text-center text-white`}>
                              <div>
                                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 border border-white/20 mb-3">
                                  <Layers className="h-7 w-7 text-white" />
                                </div>
                                <p className={`${headingFontClass} text-2xl font-bold`}>{site.brandName || 'Brand'}</p>
                                <p className="mt-1 text-xs opacity-70">Interactive Canvas System</p>
                              </div>
                            </div>
                          )}
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent"
                          />
                        </motion.div>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            );

          case 'marquee':
            return (
              <div key={key} className={`overflow-hidden border-y ${borderClass} bg-black/40 py-3 relative`}>
                <div className="flex w-[200%] animate-marquee gap-8 whitespace-nowrap text-xs font-mono font-bold tracking-widest text-slate-400">
                  {[...marqueeKeywords, ...marqueeKeywords, ...marqueeKeywords].map((word, idx) => (
                    <span key={idx} className="flex items-center gap-3">
                      <span className="text-cyan-400">⚡</span>
                      <span>{word}</span>
                    </span>
                  ))}
                </div>
              </div>
            );

          case 'stats':
            return (
              <section key={key} className={`border-b ${borderClass} px-5 py-10 sm:px-8`}>
                <div className="mx-auto max-w-6xl">
                  <div className="grid gap-4 sm:grid-cols-3">
                    {safeHighlightMetrics.map((metric, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, y: 12 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.4, delay: idx * 0.1 }}
                        className={`rounded-2xl border p-6 transition-all hover:border-cyan-500/40 ${surfaceClass}`}
                      >
                        <div className={`${headingFontClass} text-3xl sm:text-4xl font-extrabold tabular-nums text-cyan-400`}>
                          {metric.value}
                        </div>
                        <p className={`mt-1.5 text-sm font-medium ${mutedText}`}>{metric.label}</p>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </section>
            );

          case 'about':
            return (
              <section key={key} id="preview-about" className={`border-b ${borderClass} px-5 py-16 sm:px-8`}>
                <div className="mx-auto max-w-6xl">
                  <div className="grid gap-8 lg:grid-cols-12 items-start">
                    <div className="lg:col-span-5">
                      <span className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400">
                        Philosophy &amp; Standards
                      </span>
                      <EditableText
                        as="h2"
                        value={site.aboutTitle || 'About Our Work'}
                        inlineEditMode={inlineEditMode}
                        onSave={(val) => onUpdateSite((prev) => ({ ...prev, aboutTitle: val }))}
                        className={`mt-2 ${headingFontClass} text-2xl sm:text-3xl font-extrabold`}
                      />
                    </div>
                    <div className="lg:col-span-7">
                      <EditableText
                        as="p"
                        multiline
                        value={site.aboutBody || 'Crafted with intentional focus and uncompromising standards.'}
                        inlineEditMode={inlineEditMode}
                        onSave={(val) => onUpdateSite((prev) => ({ ...prev, aboutBody: val }))}
                        className={`text-base sm:text-lg leading-relaxed ${mutedText}`}
                      />
                    </div>
                  </div>
                </div>
              </section>
            );

          case 'showcase':
            return (
              <section key={key} id="preview-showcase" className={`border-b ${borderClass} px-5 py-16 sm:px-8`}>
                <div className="mx-auto max-w-6xl">
                  <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
                    <div>
                      <span className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400">
                        Curated Work &amp; Modules
                      </span>
                      <EditableText
                        as="h2"
                        value={site.sectionTitle || 'Featured Showcase'}
                        inlineEditMode={inlineEditMode}
                        onSave={(val) => onUpdateSite((prev) => ({ ...prev, sectionTitle: val }))}
                        className={`mt-1.5 ${headingFontClass} text-2xl sm:text-3xl font-extrabold`}
                      />
                      <EditableText
                        as="p"
                        value={site.sectionSubtitle || 'Explore our flagship items and recent projects.'}
                        inlineEditMode={inlineEditMode}
                        onSave={(val) => onUpdateSite((prev) => ({ ...prev, sectionSubtitle: val }))}
                        className={`mt-2 text-sm sm:text-base ${mutedText}`}
                      />
                    </div>
                  </div>

                  <div className="grid gap-6 md:grid-cols-3">
                    {safeItems.map((item, idx) => (
                      <motion.article
                        key={item.id || idx}
                        initial={{ opacity: 0, y: 16 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.45, delay: idx * 0.08 }}
                        className={`group flex flex-col justify-between rounded-2xl border p-6 transition-all duration-300 ${surfaceClass} hover:border-cyan-500/60 hover:-translate-y-1 hover:shadow-xl hover:shadow-cyan-500/10 cursor-pointer`}
                        onClick={() => handleCardAction(item)}
                      >
                        <div>
                          <div className="flex items-center justify-between text-xs font-semibold text-cyan-400 mb-2">
                            <span>{item.subtitle}</span>
                            <span className="font-mono text-slate-400">{item.priceOrMeta}</span>
                          </div>
                          <EditableText
                            as="h3"
                            value={item.title}
                            inlineEditMode={inlineEditMode}
                            onSave={(val) =>
                              onUpdateSite((prev) => ({
                                ...prev,
                                items: (prev.items || []).map((it, i) => (i === idx ? { ...it, title: val } : it)),
                              }))
                            }
                            className={`mt-1 ${headingFontClass} text-xl font-bold`}
                          />
                          <EditableText
                            as="p"
                            multiline
                            value={item.description}
                            inlineEditMode={inlineEditMode}
                            onSave={(val) =>
                              onUpdateSite((prev) => ({
                                ...prev,
                                items: (prev.items || []).map((it, i) => (i === idx ? { ...it, description: val } : it)),
                              }))
                            }
                            className={`mt-3 text-sm leading-relaxed ${mutedText}`}
                          />
                        </div>

                        <div className="mt-6 pt-4 border-t border-slate-800/40 flex items-center justify-between">
                          <span className="text-xs font-bold text-cyan-400 group-hover:translate-x-1 transition-transform flex items-center gap-1">
                            <span>{item.ctaLabel || 'Learn More'}</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </motion.article>
                    ))}
                  </div>
                </div>
              </section>
            );

          case 'services':
            return safeServices.length > 0 ? (
              <section key={key} id="preview-services" className={`border-b ${borderClass} px-5 py-16 sm:px-8`}>
                <div className="mx-auto max-w-6xl">
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400">
                    Core Capabilities
                  </span>
                  <h2 className={`mt-2 ${headingFontClass} text-2xl sm:text-3xl font-extrabold mb-8`}>
                    What We Deliver
                  </h2>

                  <div className="divide-y divide-slate-800/60 border-y border-slate-800/60">
                    {safeServices.map((srv, i) => (
                      <div
                        key={i}
                        className="py-6 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors hover:bg-slate-900/30 px-3 rounded-xl"
                      >
                        <div className="flex items-start gap-4 md:w-1/3">
                          <span className="font-mono text-cyan-400 text-sm font-bold">{srv.number || String(i + 1)}.</span>
                          <h3 className={`${headingFontClass} text-lg font-bold text-white`}>{srv.title}</h3>
                        </div>
                        <p className={`md:w-1/2 text-sm leading-relaxed ${mutedText}`}>{srv.description}</p>
                        <div className="flex flex-wrap gap-1.5 md:w-1/5 justify-end">
                          {(srv.tags || []).slice(0, 2).map((t, ti) => (
                            <span key={ti} className="text-[11px] font-mono text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            ) : null;

          case 'pricing':
            return safePricing.length > 0 ? (
              <section key={key} id="preview-pricing" className={`border-b ${borderClass} px-5 py-16 sm:px-8`}>
                <div className="mx-auto max-w-6xl">
                  <div className="text-center max-w-2xl mx-auto mb-10">
                    <span className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400">
                      Transparent Plans
                    </span>
                    <h2 className={`mt-2 ${headingFontClass} text-2xl sm:text-3xl font-extrabold`}>
                      Simple, Predictable Engagements
                    </h2>
                    <div className="mt-5 inline-flex items-center gap-3 p-1 rounded-xl bg-slate-900 border border-slate-800 text-xs">
                      <button
                        type="button"
                        onClick={() => setAnnualBilling(false)}
                        className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                          !annualBilling ? 'bg-cyan-500 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Monthly
                      </button>
                      <button
                        type="button"
                        onClick={() => setAnnualBilling(true)}
                        className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                          annualBilling ? 'bg-cyan-500 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <span>Annual Billing</span>
                        <span className="text-[10px] bg-emerald-500 text-black px-1.5 py-0.2 rounded font-bold">Save 20%</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-6 md:grid-cols-2 max-w-4xl mx-auto">
                    {safePricing.map((tier) => (
                      <div
                        key={tier.id}
                        className={`rounded-2xl border p-8 flex flex-col justify-between relative ${surfaceClass} ${
                          tier.popular ? 'border-cyan-500 ring-2 ring-cyan-500/20' : ''
                        }`}
                      >
                        {tier.popular && (
                          <div className="absolute -top-3 right-6 bg-cyan-500 text-neutral-950 px-3 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider">
                            Most Popular
                          </div>
                        )}
                        <div>
                          <h3 className={`${headingFontClass} text-xl font-bold`}>{tier.name}</h3>
                          <p className={`mt-1.5 text-xs ${mutedText}`}>{tier.description}</p>
                          <div className="mt-5 flex items-baseline gap-1">
                            <span className="text-3xl sm:text-4xl font-extrabold text-white">
                              {annualBilling ? tier.annualPrice : tier.monthlyPrice}
                            </span>
                          </div>

                          <ul className="mt-6 space-y-2.5 text-xs text-slate-300">
                            {(tier.features || []).map((feat, fi) => (
                              <li key={fi} className="flex items-center gap-2">
                                <Check className="h-4 w-4 text-cyan-400 shrink-0" />
                                <span>{feat}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <a
                          href="#preview-contact"
                          style={{ backgroundColor: tier.popular ? theme.hexPrimary : undefined }}
                          className={`mt-8 w-full rounded-xl py-3 text-center text-xs font-bold transition block cursor-pointer ${
                            tier.popular
                              ? 'text-white shadow-lg shadow-indigo-500/25'
                              : 'border border-slate-700 bg-slate-900 text-white hover:bg-slate-800'
                          }`}
                        >
                          {tier.ctaLabel || 'Get Started'}
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            ) : null;

          case 'interactive':
            return (
              <section key={key} className={`border-b ${borderClass} px-5 py-16 sm:px-8`}>
                <div className="mx-auto max-w-6xl">
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400">Interactive Pillars</span>
                  <h2 className={`mt-2 ${headingFontClass} text-2xl sm:text-3xl font-extrabold mb-6`}>Core System Explorer</h2>
                  <div className="flex flex-wrap gap-2 mb-6 border-b border-slate-800 pb-4">
                    {(site.interactiveTabs || [
                      { id: '0', label: 'Architecture', title: 'Modular Design System', description: 'Engineered for scalability, seamless composition, and clean separation of concerns.' },
                      { id: '1', label: 'Motion', title: 'Purposed Motion & Transitions', description: 'Smooth, physics-inspired motion that enhances UX without obstructing tasks.' },
                      { id: '2', label: 'Performance', title: 'Lightning Fast Delivery', description: 'Optimized asset pipelines, zero jank, and responsive layouts across all viewports.' },
                    ]).map((tab, ti) => {
                      const active = activeTabId === tab.id || (activeTabId === '0' && ti === 0);
                      return (
                        <button
                          key={tab.id || ti}
                          type="button"
                          onClick={() => setActiveTabId(tab.id || String(ti))}
                          className={`rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                            active ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                  {(() => {
                    const tabs = site.interactiveTabs || [
                      { id: '0', label: 'Architecture', title: 'Modular Design System', description: 'Engineered for scalability, seamless composition, and clean separation of concerns.' },
                      { id: '1', label: 'Motion', title: 'Purposed Motion & Transitions', description: 'Smooth, physics-inspired motion that enhances UX without obstructing tasks.' },
                      { id: '2', label: 'Performance', title: 'Lightning Fast Delivery', description: 'Optimized asset pipelines, zero jank, and responsive layouts across all viewports.' },
                    ];
                    const currentTab = tabs.find(t => t.id === activeTabId) || tabs[0];
                    return (
                      <div className={`rounded-2xl border p-7 ${surfaceClass}`}>
                        <h3 className={`${headingFontClass} text-xl font-bold text-white`}>{currentTab.title}</h3>
                        <p className={`mt-2 text-sm leading-relaxed ${mutedText}`}>{currentTab.description}</p>
                      </div>
                    );
                  })()}
                </div>
              </section>
            );

          case 'stories':
            return (
              <section key={key} id="preview-stories" className={`border-b ${borderClass} px-5 py-16 sm:px-8`}>
                <div className="mx-auto max-w-4xl">
                  <div className={`rounded-2xl border p-8 sm:p-10 ${surfaceClass}`}>
                    <EditableText
                      as="blockquote"
                      multiline
                      value={`“${safeTestimonial.quote}”`}
                      inlineEditMode={inlineEditMode}
                      onSave={(val) =>
                        onUpdateSite((prev) => ({
                          ...prev,
                          testimonial: { ...(prev.testimonial || safeTestimonial), quote: val.replace(/^[“"]|[”"]$/g, '') },
                        }))
                      }
                      className={`${headingFontClass} text-lg leading-relaxed sm:text-2xl font-medium`}
                    />
                    <div className="mt-6 flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 to-indigo-600 font-bold text-white text-xs">
                        {(safeTestimonial.author || 'Client').slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-white">{safeTestimonial.author || 'Client'}</div>
                        <div className={`text-xs ${mutedText}`}>{safeTestimonial.role || 'Verified User'}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            );

          case 'faq':
            return safeFaq.length > 0 ? (
              <section key={key} id="preview-faq" className={`border-b ${borderClass} px-5 py-16 sm:px-8`}>
                <div className="mx-auto max-w-3xl">
                  <div className="text-center mb-8">
                    <span className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400">
                      Common Inquiries
                    </span>
                    <h2 className={`mt-2 ${headingFontClass} text-2xl sm:text-3xl font-extrabold`}>
                      Frequently Asked Questions
                    </h2>
                  </div>

                  <div className="divide-y divide-slate-800 border-y border-slate-800">
                    {safeFaq.map((faq, fi) => (
                      <div key={fi} className="py-4">
                        <button
                          type="button"
                          onClick={() => setOpenFaqIndex(openFaqIndex === fi ? null : fi)}
                          className="flex w-full items-center justify-between text-left text-sm font-bold text-white hover:text-cyan-400 transition cursor-pointer"
                        >
                          <span>{faq.question}</span>
                          <ChevronDown
                            className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                              openFaqIndex === fi ? 'rotate-180 text-cyan-400' : ''
                            }`}
                          />
                        </button>
                        <AnimatePresence>
                          {openFaqIndex === fi && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                              className="overflow-hidden"
                            >
                              <p className={`pt-3 text-xs leading-relaxed ${mutedText}`}>{faq.answer}</p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            ) : null;

          case 'cta':
            return (
              <section key={key} className={`border-b ${borderClass} px-5 py-16 sm:px-8 bg-gradient-to-r from-indigo-900/30 to-cyan-900/30 text-center`}>
                <div className="mx-auto max-w-3xl">
                  <h3 className={`${headingFontClass} text-2xl font-bold text-white mb-3`}>Ready to build with {site.brandName || 'Brand'}?</h3>
                  <p className={`text-sm mb-6 ${mutedText}`}>Get in touch today to explore how we can elevate your project.</p>
                  <a href="#preview-contact" style={{ backgroundColor: theme.hexPrimary, color: theme.contrastText || '#ffffff' }} className="inline-block rounded-xl px-8 py-3 text-sm font-bold shadow-lg transition-all hover:scale-105">
                    {site.primaryCta || 'Get Started'}
                  </a>
                </div>
              </section>
            );

          case 'team':
            return (
              <section key={key} className={`border-b ${borderClass} px-5 py-16 sm:px-8`}>
                <div className="mx-auto max-w-6xl">
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400">Leadership &amp; Experts</span>
                  <h2 className={`mt-2 ${headingFontClass} text-2xl sm:text-3xl font-extrabold mb-8`}>Meet the Team</h2>
                  <div className="grid gap-6 sm:grid-cols-3">
                    {['Elena Rostova', 'Marcus Vance', 'Aria Chen'].map((name, ti) => (
                      <div key={ti} className={`rounded-2xl border p-6 text-center ${surfaceClass}`}>
                        <div className="mx-auto h-16 w-16 rounded-full bg-gradient-to-tr from-cyan-500 to-indigo-600 mb-4 flex items-center justify-center text-white font-bold text-lg">
                          {name.split(' ').map(n => n[0]).join('')}
                        </div>
                        <h3 className="font-bold text-white text-base">{name}</h3>
                        <p className="text-xs text-cyan-400 mt-0.5">{ti === 0 ? 'Founder & Creative Lead' : ti === 1 ? 'Principal Architect' : 'Head of Experience'}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );

          case 'gallery':
            return (
              <section key={key} className={`border-b ${borderClass} px-5 py-16 sm:px-8`}>
                <div className="mx-auto max-w-6xl">
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-400">Atmospheric Gallery</span>
                  <h2 className={`mt-2 ${headingFontClass} text-2xl sm:text-3xl font-extrabold mb-8`}>Visual Impressions</h2>
                  <div className="grid gap-4 sm:grid-cols-3">
                    {[1, 2, 3].map((gi) => (
                      <div key={gi} className="rounded-2xl overflow-hidden border border-slate-800 h-48 bg-slate-900 flex items-center justify-center relative group">
                        <div className="absolute inset-0 bg-gradient-to-tr from-cyan-900/40 to-indigo-900/40 opacity-80" />
                        <span className="relative text-xs font-mono font-bold text-cyan-300">Impression {gi} · {site.brandName || 'Brand'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );

          case 'contact':
            return (
              <section key={key} id="preview-contact" className={`border-b ${borderClass} px-5 py-16 sm:px-8`}>
                <div className="mx-auto max-w-2xl">
                  <div className={`rounded-2xl border p-6 sm:p-9 ${surfaceClass}`}>
                    <EditableText
                      as="h2"
                      value={site.contactTitle || 'Get in Touch'}
                      inlineEditMode={inlineEditMode}
                      onSave={(val) => onUpdateSite((prev) => ({ ...prev, contactTitle: val }))}
                      className={`${headingFontClass} text-2xl font-bold`}
                    />
                    <EditableText
                      as="p"
                      value={site.contactSubtitle || 'We would love to hear from you. Send us a message below.'}
                      inlineEditMode={inlineEditMode}
                      onSave={(val) => onUpdateSite((prev) => ({ ...prev, contactSubtitle: val }))}
                      className={`mt-2 text-sm ${mutedText}`}
                    />

                    {contactSubmitted && submissionInfo ? (
                      <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-sm space-y-2">
                        <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                          <Check className="h-4 w-4" />
                          <span>Inquiry received successfully!</span>
                        </div>
                        <p className={`text-xs ${mutedText}`}>
                          Thank you, <strong className="text-emerald-300">{submissionInfo.name}</strong> ({submissionInfo.email}). Your inquiry submitted at {submissionInfo.time} was received and validated.
                        </p>
                        <div className="pt-2">
                          <button
                            type="button"
                            onClick={() => {
                              setContactSubmitted(false);
                              setSubmissionInfo(null);
                              setContactName('');
                              setContactEmail('');
                              setContactMsg('');
                            }}
                            className="text-xs font-semibold text-cyan-400 hover:underline cursor-pointer"
                          >
                            ← Send another inquiry
                          </button>
                        </div>
                      </div>
                    ) : (
                      <form onSubmit={handleFormSubmit} className="mt-6 grid gap-3.5">
                        {formError && (
                          <div className="rounded-lg bg-rose-500/15 border border-rose-500/40 p-3 text-xs text-rose-300">
                            {formError}
                          </div>
                        )}
                        <div>
                          <input
                            type="text"
                            value={contactName}
                            onChange={(e) => setContactName(e.target.value)}
                            required
                            placeholder="Your full name"
                            className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/40 ${
                              isDark
                                ? 'border-slate-800 bg-[#070B16] text-white placeholder-slate-500'
                                : 'border-slate-300 bg-slate-50 text-slate-900 placeholder-slate-400'
                            }`}
                          />
                        </div>
                        <div>
                          <input
                            type="email"
                            value={contactEmail}
                            onChange={(e) => setContactEmail(e.target.value)}
                            required
                            placeholder="Your email address"
                            className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/40 ${
                              isDark
                                ? 'border-slate-800 bg-[#070B16] text-white placeholder-slate-500'
                                : 'border-slate-300 bg-slate-50 text-slate-900 placeholder-slate-400'
                            }`}
                          />
                        </div>
                        <div>
                          <textarea
                            rows={3}
                            value={contactMsg}
                            onChange={(e) => setContactMsg(e.target.value)}
                            placeholder="Tell us about your project, timeline, or question..."
                            className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/40 ${
                              isDark
                                ? 'border-slate-800 bg-[#070B16] text-white placeholder-slate-500'
                                : 'border-slate-300 bg-slate-50 text-slate-900 placeholder-slate-400'
                            }`}
                          />
                        </div>
                        <button
                          type="submit"
                          style={{ backgroundColor: theme.hexPrimary, color: theme.contrastText || '#ffffff' }}
                          className="mt-1 rounded-xl px-5 py-3 text-sm font-bold cursor-pointer hover:opacity-90 transition-opacity shadow-lg shadow-indigo-500/25"
                        >
                          {site.primaryCta || 'Submit Inquiry'}
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              </section>
            );

          default:
            return null;
        }
      })}

      {/* Footer */}
      <footer className={`px-5 py-8 text-center text-xs ${mutedText}`}>
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-3">
          <EditableText
            as="p"
            value={site.footerNote || `© ${site.brandName || 'Brand'} · All rights reserved`}
            inlineEditMode={inlineEditMode}
            onSave={(val) => onUpdateSite((prev) => ({ ...prev, footerNote: val }))}
          />
          <p className="font-mono">{site.contactEmail || 'hello@brand.example'}</p>
        </div>
      </footer>

      {/* Interactive Item Detail Modal inside Preview */}
      {activeModalItem && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        >
          <div className={`w-full max-w-lg rounded-2xl border p-6 shadow-2xl ${surfaceClass}`}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-cyan-400">
                  {activeModalItem.subtitle} · {activeModalItem.priceOrMeta}
                </div>
                <h3 className={`mt-1 ${headingFontClass} text-xl font-bold`}>
                  {activeModalItem.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModalItem(null)}
                aria-label="Close detail view"
                className="rounded-lg p-1.5 cursor-pointer hover:opacity-70"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className={`mt-4 text-sm leading-relaxed ${mutedText}`}>
              {activeModalItem.description}
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setActiveModalItem(null)}
                style={{ backgroundColor: theme.hexPrimary, color: theme.contrastText || '#ffffff' }}
                className="rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Design Blueprint & Archetypes Modal */}
      <DesignBlueprintModal
        site={site}
        isOpen={blueprintModalOpen}
        onClose={() => setBlueprintModalOpen(false)}
        onApplyArchetype={handleApplyArchetype}
        onRerunVerification={handleRerunVerification}
      />
    </div>
  );
}
