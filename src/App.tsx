import { useEffect, useRef, useState } from 'react';
import './AsgardianEffects.css';
import { ArrowLeft, LayoutGrid } from 'lucide-react';
import { DashboardHub } from './components/DashboardHub';
import { HeroBuilder } from './components/HeroBuilder';
import { HowItWorksAndSetup } from './components/HowItWorksAndSetup';
import { Navbar } from './components/Navbar';
import { CinematicDivider } from './components/CinematicDivider';
import { CinematicSectionNavigator } from './components/CinematicSectionNavigator';
import { TemplateShowcase } from './components/TemplateShowcase';
import {
  VeenusVoiceAssistant,
  type VeenusAction,
} from './components/VeenusVoiceAssistant';
import { WorkspaceSection } from './components/WorkspaceSection';
import { AudioTranscriptionModule } from './components/modules/AudioTranscriptionModule';
import { AuthProfileModule } from './components/modules/AuthProfileModule';
import { DatabaseManagerModule } from './components/modules/DatabaseManagerModule';
import { GoogleMapsModule } from './components/modules/GoogleMapsModule';
import { GoogleSearchModule } from './components/modules/GoogleSearchModule';
import { ImageStudioModule } from './components/modules/ImageStudioModule';
import { MusicStudioModule } from './components/modules/MusicStudioModule';
import { ThreeStudioModule } from './components/modules/ThreeStudioModule';
import { VeenusChatbotModule } from './components/modules/VeenusChatbotModule';
import { VideoStudioModule } from './components/modules/VideoStudioModule';
import { VoiceConversationsModule } from './components/modules/VoiceConversationsModule';
import { CinematicStudioModule } from './components/modules/CinematicStudioModule';
import { HtmlSiteBuilder } from './components/HtmlSiteBuilder';
import {
  buildInstantPrototype,
  CATEGORY_IMAGES,
  PROMPT_INSPIRATIONS,
  STARTER_TEMPLATES,
} from './data/starterTemplates';
import { saveGeneratedWebsite } from './utils/savedWebsitesStorage';
import type {
  AppView,
  CapabilitiesResponse,
  StudioModuleId,
  ThemeMode,
} from './types/studio';
import type {
  GeneratedWebsiteData,
  GenerationSource,
  ViewportMode,
  VisualArchetypeId,
  WebsiteCategory,
} from './types/website';
import { safeFetchJson } from './utils/safeApi';
import { loadThemeMode, saveThemeMode } from './utils/studioStorage';
import { ARCHETYPES, synthesizeDesignBlueprint } from './utils/creativeIntelligence';
import { runWebsiteSelfVerification } from './utils/selfVerification';

const LOADING_STAGES = [
  'Understanding your website idea...',
  'Writing clear headlines & sections...',
  'Designing colors & mobile layout...',
];

const MODULE_META: Record<StudioModuleId, { title: string; subtitle: string }> = {
  chatbot: {
    title: 'Gemini AI Chatbot (Veenus)',
    subtitle: 'Multi-turn conversation partner with saved context and step-by-step help.',
  },
  search: {
    title: 'Free Web Search & Citations',
    subtitle: 'Verified Wikipedia & DuckDuckGo answers clearly separated from source links.',
  },
  maps: {
    title: 'Interactive OpenStreetMap & Directions',
    subtitle: 'Search worldwide places, calculate free OSRM routes, and ask the Maps AI assistant.',
  },
  'text-to-video': {
    title: 'Text-to-Video Studio',
    subtitle: 'Convert scripts, blog intros, and product copy into animated clips with free .webm export.',
  },
  'image-to-video': {
    title: 'Image-to-Video Animation',
    subtitle: 'Animate uploaded photos with camera motion presets and real browser .webm video export.',
  },
  transcribe: {
    title: 'Audio Transcription',
    subtitle: 'Live browser dictation, microphone streaming, and audio file transcription into editable text.',
  },
  'live-voice': {
    title: 'Voice Conversations',
    subtitle: 'Spoken dialogue with Veenus using free browser voice or Gemini Live audio.',
  },
  'image-studio': {
    title: 'Image Canvas & Graphic Studio',
    subtitle: 'Design crisp SVG/PNG vector graphics or edit uploaded photos locally on HTML5 Canvas.',
  },
  music: {
    title: 'Music & Synth Studio',
    subtitle: 'Compose original polyphonic soundtracks and lyrics using free Web Audio synthesis (.wav).',
  },
  'auth-profile': {
    title: 'Local Accounts & User Profile',
    subtitle: 'Create, switch, and manage local workspace accounts and preferences with zero billing.',
  },
  database: {
    title: 'Interactive SQL & Local Storage',
    subtitle: 'Query local workspace tables with SQL filters, manage records, and export JSON/CSV backups.',
  },
  'threejs-studio': {
    title: 'Three.js 3D Workspace',
    subtitle: 'Explore procedural 3D scenes with orbit controls, PBR materials, and HDR lighting.',
  },
  'cinematic-studio': {
    title: 'Cinematic Film Studio',
    subtitle: 'Generate code-driven cinematography, Ken Burns camera sweeps, and storytelling scenes.',
  },
  'html-builder': {
    title: 'Standalone HTML Studio (Gemini 4 Hydrogen)',
    subtitle: 'Generate complete, single-file responsive websites with 6 design directions, GSAP animations, and inline SVG art.',
  },
};

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadThemeMode());
  const [activeView, setActiveView] = useState<AppView>('builder');
  const [activeModule, setActiveModule] = useState<StudioModuleId | null>(null);
  const [capabilities, setCapabilities] = useState<CapabilitiesResponse | null>(null);

  // Preserved BuildSmart AI Website Builder State
  const [selectedCategory, setSelectedCategory] = useState<WebsiteCategory>('Creative Studio');
  const [prompt, setPrompt] = useState<string>(
    'A motion-first creative studio showcasing high-end interactive websites, brand identities, and 3D spatial experiences with smooth kinetic typography and bento showcase grids.'
  );
  const [currentSite, setCurrentSite] = useState<GeneratedWebsiteData | null>(
    () => STARTER_TEMPLATES['Creative Studio']
  );
  const [generationSource, setGenerationSource] = useState<GenerationSource>('prototype');
  const [viewport, setViewport] = useState<ViewportMode>('desktop');
  const [inlineEditMode, setInlineEditMode] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingStageIndex, setLoadingStageIndex] = useState(0);
  const [variationCount, setVariationCount] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemeMode(theme);
  }, [theme]);

  useEffect(() => {
    let active = true;
    safeFetchJson<CapabilitiesResponse>('/api/capabilities', { timeoutMs: 8000 })
      .then((res) => {
        if (!active) return;
        if (res.ok && res.data) {
          setCapabilities(res.data);
          setAiConfigured(Boolean(res.data.aiConfigured));
        } else {
          setAiConfigured(false);
        }
      })
      .catch(() => {
        if (active) setAiConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isGenerating) return;
    setLoadingStageIndex(0);
    const interval = window.setInterval(() => {
      setLoadingStageIndex((prev) => (prev + 1) % LOADING_STAGES.length);
    }, 1100);
    return () => window.clearInterval(interval);
  }, [isGenerating]);

  const handleNavigateView = (view: AppView, moduleId?: StudioModuleId) => {
    setActiveView(view);
    if (view === 'module' && moduleId) {
      setActiveModule(moduleId);
    } else if (view !== 'module') {
      setActiveModule(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToWorkspace = () => {
    setActiveView('builder');
    setActiveModule(null);
    window.setTimeout(() => {
      const el = document.getElementById('workspace');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  };

  const handleSelectCategory = (category: WebsiteCategory) => {
    setSelectedCategory(category);
    setErrorMessage(null);
    setErrorCode(null);
    const isDefaultPrompt = Object.values(PROMPT_INSPIRATIONS).some((list) =>
      list.includes(prompt)
    );
    if (isDefaultPrompt) {
      setPrompt(PROMPT_INSPIRATIONS[category][0]);
    }
  };

  const handleGeneratePrototype = (
    nextVariation?: number,
    overridePrompt?: string,
    overrideCategory?: WebsiteCategory
  ) => {
    setErrorMessage(null);
    setErrorCode(null);
    const step = typeof nextVariation === 'number' ? nextVariation : variationCount + 1;
    setVariationCount(step);
    const targetCategory = overrideCategory ?? selectedCategory;
    const effectivePrompt =
      (overridePrompt ?? prompt).trim() || PROMPT_INSPIRATIONS[targetCategory][0];
    setPrompt(effectivePrompt);
    if (overrideCategory) setSelectedCategory(overrideCategory);
    const generated = buildInstantPrototype(step, effectivePrompt, targetCategory);
    saveGeneratedWebsite(generated, effectivePrompt);
    setCurrentSite(generated);
    setGenerationSource('prototype');
    scrollToWorkspace();
  };

  const callServerGeneration = async (
    refinement?: string,
    overridePrompt?: string,
    overrideCategory?: WebsiteCategory
  ) => {
    const activePrompt = (overridePrompt ?? prompt).trim();
    const activeCategory = overrideCategory ?? selectedCategory;

    if (!activePrompt && !refinement) {
      setErrorMessage(
        'Please describe the website you want above (or click one of the starter ideas below).'
      );
      setErrorCode('INVALID_INPUT');
      textareaRef.current?.focus();
      return;
    }

    if (overridePrompt) setPrompt(overridePrompt);
    if (overrideCategory) setSelectedCategory(overrideCategory);

    setIsGenerating(true);
    setErrorMessage(null);
    setErrorCode(null);

    try {
      const result = await safeFetchJson<{
        website?: Omit<GeneratedWebsiteData, 'heroImageUrl'>;
        error?: string;
        code?: string;
      }>('/api/generate-website', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        timeoutMs: 14000,
        body: JSON.stringify({
          prompt: activePrompt,
          category: activeCategory,
          refinement,
          previousSite: refinement ? currentSite : undefined,
        }),
      });

      const payload = result.data;
      if (!result.ok || !payload?.website) {
        const shouldAutoFallback =
          result.networkOrHtmlError ||
          result.status === 502 ||
          result.status === 503 ||
          result.status === 504 ||
          payload?.code === 'MISSING_API_KEY' ||
          payload?.code === 'SERVICE_UNAVAILABLE' ||
          payload?.code === 'RATE_LIMITED';

        if (shouldAutoFallback) {
          if (refinement && currentSite) {
            setCurrentSite((prev) =>
              prev
                ? {
                    ...prev,
                    heroSubheadline: `${prev.heroSubheadline.split(' (Updated:')[0]} (Updated: ${refinement})`,
                  }
                : null
            );
            setGenerationSource('prototype');
          } else {
            handleGeneratePrototype(variationCount + 1, activePrompt, activeCategory);
          }
          setErrorMessage(
            result.networkOrHtmlError
              ? 'Backend live AI is unavailable on this host—built instantly with BuildSmart Local Engine so you can keep editing and exporting.'
              : 'Live AI is experiencing brief high demand—built instantly with BuildSmart Local Engine so you can customize and export right away.'
          );
          setErrorCode('FALLBACK_PROTOTYPE');
          return;
        }

        setErrorMessage(result.error || payload?.error || 'Could not generate website right now.');
        setErrorCode(payload?.code || 'AI_GENERATION_FAILED');
        return;
      }

      const rawWebsite = payload.website;
      const baseSite: GeneratedWebsiteData = {
        ...rawWebsite,
        category: activeCategory,
        heroImageUrl: CATEGORY_IMAGES[activeCategory],
      };
      const blueprint = synthesizeDesignBlueprint(activePrompt, activeCategory);
      baseSite.visualArchetype = blueprint.visualDirection;
      baseSite.blueprint = blueprint;
      baseSite.verificationReport = runWebsiteSelfVerification(baseSite);

      saveGeneratedWebsite(baseSite, activePrompt);
      setCurrentSite(baseSite);
      setGenerationSource('ai');
      setAiConfigured(true);
      scrollToWorkspace();
    } catch {
      handleGeneratePrototype(variationCount + 1, activePrompt, activeCategory);
      setErrorMessage(
        'Built instantly with BuildSmart Local Engine so you can keep editing and exporting.'
      );
      setErrorCode('FALLBACK_PROTOTYPE');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRegenerate = () => {
    if (generationSource === 'ai' && aiConfigured) {
      void callServerGeneration(
        'Create a fresh creative variation with a new brand angle, headline, and card ideas while keeping the same topic.'
      );
    } else {
      handleGeneratePrototype(variationCount + 1);
    }
  };

  const handleRefine = (instruction: string) => {
    const lower = instruction.toLowerCase();

    // Check for archetype-specific visual direction change requests
    const archetypeMatches: Array<{ key: VisualArchetypeId; keywords: string[] }> = [
      { key: 'luxury-editorial', keywords: ['editorial', 'luxury', 'high fashion', 'magazine', 'vogue'] },
      { key: 'minimal-architecture', keywords: ['minimal', 'architecture', 'clean', 'swiss', 'bauhaus', 'monochrome'] },
      { key: 'creative-studio', keywords: ['creative studio', 'studio', 'agency', 'artistic', 'design firm'] },
      { key: 'bold-punchy', keywords: ['bold', 'punchy', 'loud', 'brutalist', 'impact'] },
      { key: 'immersive-cinematic', keywords: ['cinematic', 'film', 'movie', 'immersive', 'dramatic', 'theater'] },
      { key: 'elegant-corporate', keywords: ['corporate', 'finance', 'consulting', 'enterprise', 'formal', 'executive'] },
      { key: 'warm-organic', keywords: ['warm', 'organic', 'earthy', 'natural', 'bakery', 'artisan', 'coffee', 'craft'] },
      { key: 'playful-consumer', keywords: ['playful', 'fun', 'colorful', 'candy', 'youth', 'friendly'] },
      { key: 'futuristic-tech', keywords: ['futuristic', 'cyberpunk', 'neon', 'sci-fi', 'space', 'robotics'] },
      { key: 'modern-saas', keywords: ['saas', 'software', 'dashboard', 'tech platform', 'product'] },
    ];

    const matched = archetypeMatches.find((m) => m.keywords.some((k) => lower.includes(k)));

    if (matched && currentSite) {
      const archDef = ARCHETYPES[matched.key];
      const newBp = synthesizeDesignBlueprint(
        currentSite.brandName + ' ' + currentSite.tagline,
        currentSite.category,
        matched.key
      );
      setCurrentSite((prev) => {
        if (!prev) return prev;
        const updated: GeneratedWebsiteData = {
          ...prev,
          themeId: archDef.themeId,
          fontVibe: archDef.fontVibe,
          darkPreview: archDef.defaultDark,
          visualArchetype: matched.key,
          blueprint: newBp,
        };
        updated.verificationReport = runWebsiteSelfVerification(updated);
        return updated;
      });
      scrollToWorkspace();
      return;
    }

    if (aiConfigured) {
      void callServerGeneration(instruction);
    } else {
      setCurrentSite((prev) => {
        if (!prev) return null;
        const updated: GeneratedWebsiteData = {
          ...prev,
          heroSubheadline: `${prev.heroSubheadline.split(' (Updated:')[0]} (Updated: ${instruction})`,
        };
        updated.verificationReport = runWebsiteSelfVerification(updated);
        return updated;
      });
      setGenerationSource('prototype');
      scrollToWorkspace();
    }
  };

  const handleLoadTemplate = (category: WebsiteCategory) => {
    setSelectedCategory(category);
    setPrompt(PROMPT_INSPIRATIONS[category][0]);
    const tpl = STARTER_TEMPLATES[category];
    const fullSite: GeneratedWebsiteData = {
      ...tpl,
      blueprint: tpl.blueprint || synthesizeDesignBlueprint(tpl.brandName + ' ' + tpl.tagline, category, tpl.visualArchetype),
    };
    fullSite.verificationReport = tpl.verificationReport || runWebsiteSelfVerification(fullSite);
    setCurrentSite(fullSite);
    setGenerationSource('prototype');
    setErrorMessage(null);
    setErrorCode(null);
    scrollToWorkspace();
  };

  const handleUpdateSite = (
    updater: (prev: GeneratedWebsiteData) => GeneratedWebsiteData
  ) => {
    setCurrentSite((prev) => (prev ? updater(prev) : prev));
  };

  const handleStartBuilding = () => {
    setActiveView('builder');
    setActiveModule(null);
    window.setTimeout(() => {
      const builderEl = document.getElementById('builder');
      if (builderEl) {
        builderEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      window.setTimeout(() => {
        textareaRef.current?.focus();
      }, 300);
    }, 50);
  };

  const handleVeenusAction = (action: VeenusAction): string | void => {
    switch (action.type) {
      case 'generate_website': {
        const targetCat = action.category || selectedCategory;
        const targetPrompt =
          action.prompt?.trim() || prompt.trim() || PROMPT_INSPIRATIONS[targetCat][0];
        if (aiConfigured) {
          void callServerGeneration(undefined, targetPrompt, targetCat);
          return `Action: Generating ${targetCat} website with AI`;
        }
        handleGeneratePrototype(variationCount + 1, targetPrompt, targetCat);
        return `Action: Built ${targetCat} website preview`;
      }
      case 'set_category': {
        if (action.category) {
          handleSelectCategory(action.category);
          return `Action: Switched category to ${action.category}`;
        }
        return;
      }
      case 'load_sample': {
        const cat = action.category || selectedCategory;
        handleLoadTemplate(cat);
        return `Action: Loaded ${cat} sample preview`;
      }
      case 'set_viewport': {
        if (action.viewport && currentSite) {
          setViewport(action.viewport);
          scrollToWorkspace();
          return `Action: Preview set to ${action.viewport} view`;
        }
        return;
      }
      case 'set_dark_preview': {
        if (typeof action.darkPreview === 'boolean' && currentSite) {
          setCurrentSite((prev) =>
            prev ? { ...prev, darkPreview: action.darkPreview! } : prev
          );
          return `Action: Preview set to ${action.darkPreview ? 'Dark Navy' : 'Crisp Light'} mode`;
        }
        return;
      }
      case 'toggle_inline_edit': {
        if (currentSite) {
          setInlineEditMode((prev) => !prev);
          scrollToWorkspace();
          return 'Action: Toggled inline text editing';
        }
        return;
      }
      default:
        return;
    }
  };

  const renderActiveModule = () => {
    const aiReady = Boolean(aiConfigured);
    switch (activeModule) {
      case 'chatbot':
        return <VeenusChatbotModule aiConfigured={aiReady} />;
      case 'search':
        return <GoogleSearchModule aiConfigured={aiReady} />;
      case 'maps':
        return <GoogleMapsModule aiConfigured={aiReady} />;
      case 'text-to-video':
        return <VideoStudioModule key="text-to-video" initialMode="text-to-video" />;
      case 'image-to-video':
        return <VideoStudioModule key="image-to-video" initialMode="image-to-video" />;
      case 'transcribe':
        return <AudioTranscriptionModule aiConfigured={aiReady} />;
      case 'live-voice':
        return <VoiceConversationsModule aiConfigured={aiReady} />;
      case 'image-studio':
        return <ImageStudioModule />;
      case 'music':
        return <MusicStudioModule />;
      case 'auth-profile':
        return (
          <AuthProfileModule
            capabilities={capabilities}
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          />
        );
      case 'database':
        return <DatabaseManagerModule capabilities={capabilities} />;
      case 'threejs-studio':
        return <ThreeStudioModule />;
      case 'cinematic-studio':
        return <CinematicStudioModule />;
      case 'html-builder':
        return <HtmlSiteBuilder />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#060B19] dark:text-slate-100 relative">
      <Navbar
        activeView={activeView}
        activeModule={activeModule}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onNavigateView={handleNavigateView}
        onStartBuilding={handleStartBuilding}
      />

      <main>
        {activeView === 'builder' && (
          <>
            <CinematicSectionNavigator />
            <HeroBuilder
              prompt={prompt}
              onPromptChange={setPrompt}
              selectedCategory={selectedCategory}
              onSelectCategory={handleSelectCategory}
              onGenerateAI={() => void callServerGeneration()}
              onGeneratePrototype={() => handleGeneratePrototype()}
              onOpenDashboard={() => handleNavigateView('dashboard')}
              onOpenModule={(modId) => handleNavigateView('module', modId)}
              isGenerating={isGenerating}
              loadingStage={LOADING_STAGES[loadingStageIndex]}
              errorMessage={errorMessage}
              errorCode={errorCode}
              aiConfigured={aiConfigured}
              textareaRef={textareaRef}
            />

            <WorkspaceSection
              site={currentSite}
              source={generationSource}
              viewport={viewport}
              onViewportChange={setViewport}
              inlineEditMode={inlineEditMode}
              onToggleInlineEdit={() => setInlineEditMode((prev) => !prev)}
              onUpdateSite={handleUpdateSite}
              onRegenerate={handleRegenerate}
              onRefineWithAI={handleRefine}
              onLoadSampleCategory={handleLoadTemplate}
              onFocusPrompt={handleStartBuilding}
              isGenerating={isGenerating}
              onRevertSite={(snapshot) => {
                setCurrentSite(snapshot);
                setGenerationSource('prototype');
              }}
              onOpenHtmlStudio={() => handleNavigateView('module', 'html-builder')}
            />

            <div className="bg-slate-50 dark:bg-[#060B19] py-2 px-4">
              <CinematicDivider label="CURATED TEMPLATES" className="max-w-6xl mx-auto" />
            </div>

            <TemplateShowcase
              activeCategory={selectedCategory}
              onSelectTemplate={handleLoadTemplate}
            />

            <HowItWorksAndSetup aiConfigured={aiConfigured} />
          </>
        )}

        {activeView === 'dashboard' && (
          <DashboardHub
            capabilities={capabilities}
            onSelectModule={(modId) => handleNavigateView('module', modId)}
            onOpenBuilder={() => handleNavigateView('builder')}
          />
        )}

        {activeView === 'module' && activeModule && (
          <section className="min-h-[calc(100vh-4rem)] py-8 sm:py-10">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              {/* Module Top Breadcrumb & Switcher */}
              <div className="mb-6 flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
                <div>
                  <button
                    type="button"
                    onClick={() => handleNavigateView('dashboard')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 dark:text-indigo-300 dark:hover:text-white cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Back to AI Dashboard
                  </button>
                  <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                    {MODULE_META[activeModule].title}
                  </h1>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    {MODULE_META[activeModule].subtitle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleNavigateView('dashboard')}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B1228] dark:text-slate-200 cursor-pointer"
                  >
                    <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>All 13 Tools</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigateView('builder')}
                    className="inline-flex min-h-[40px] items-center rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B1228] dark:text-slate-200 cursor-pointer"
                  >
                    Website Builder
                  </button>
                </div>
              </div>

              {renderActiveModule()}

              <footer className="mt-14 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
                  <span className="font-display font-semibold text-slate-900 dark:text-slate-200">
                    BuildSmart AI
                  </span>
                  <span>Founded by Veenus · Unified AI Creative Suite</span>
                </div>
              </footer>
            </div>
          </section>
        )}
      </main>

      <VeenusVoiceAssistant
        currentCategory={selectedCategory}
        hasSite={Boolean(currentSite)}
        currentBrandName={currentSite?.brandName}
        aiConfigured={aiConfigured}
        onExecuteAction={handleVeenusAction}
      />
    </div>
  );
}
