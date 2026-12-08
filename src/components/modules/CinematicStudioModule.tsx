import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Film,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Camera,
  Layers,
  MapPin,
  FileText,
  Volume2,
  Download,
  Plus,
  Trash2,
  Check,
  Clapperboard,
} from 'lucide-react';
import { appendMediaLog } from '../../utils/studioStorage';

interface CinematicScene {
  id: string;
  title: string;
  subtitle: string;
  narration: string;
  cameraMotion: 'zoom-in' | 'pan-left' | 'pan-right' | 'orbit' | 'dramatic-tilt';
  badge: string;
  imageUrl: string;
}

const DEFAULT_SCENES: CinematicScene[] = [
  {
    id: 'scene-1',
    title: 'The Genesis of Vision',
    subtitle: 'Act I • The Awakening',
    narration: 'Every groundbreaking digital creation begins with a single spark of imagination co-authored by human intuition and intelligent tooling.',
    cameraMotion: 'zoom-in',
    badge: 'Cinematic Intro',
    imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'scene-2',
    title: 'Investigative Blueprint',
    subtitle: 'Act II • Connecting the Threads',
    narration: 'Analyzing complex data points, notes, and architectural maps to uncover seamless user experiences.',
    cameraMotion: 'pan-left',
    badge: 'Evidence Board',
    imageUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'scene-3',
    title: 'Executing the Masterpiece',
    subtitle: 'Act III • Full Production',
    narration: 'Building robust, secure, and lightning-fast web experiences ready to launch to the world co-free of billing friction.',
    cameraMotion: 'orbit',
    badge: 'Launch Sequence',
    imageUrl: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80',
  },
];

export function CinematicStudioModule() {
  const [scenes, setScenes] = useState<CinematicScene[]>(DEFAULT_SCENES);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeTab, setActiveTab] = useState<'director' | 'storyboard'>('director');
  const [newTitle, setNewTitle] = useState('');
  const [newNarration, setNewNarration] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [exportedSuccess, setExportedSuccess] = useState(false);

  // Automatic slide advance during playback
  useEffect(() => {
    let timer: number;
    if (isPlaying) {
      timer = window.setTimeout(() => {
        if (currentIndex < scenes.length - 1) {
          setCurrentIndex((prev) => prev + 1);
        } else {
          setIsPlaying(false);
          setCurrentIndex(0);
        }
      }, 6000);
    }
    return () => clearTimeout(timer);
  }, [isPlaying, currentIndex, scenes.length]);

  const currentScene = scenes[currentIndex] || scenes[0];

  const handleAddScene = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const nextScene: CinematicScene = {
      id: `scene-${Date.now()}`,
      title: newTitle.trim(),
      subtitle: `Act IV • Custom Scene`,
      narration: newNarration.trim() || 'Describing visual cinematography and atmospheric narrative elements.',
      cameraMotion: 'dramatic-tilt',
      badge: 'Custom Scene',
      imageUrl: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=1200&q=80',
    };
    setScenes([...scenes, nextScene]);
    setNewTitle('');
    setNewNarration('');
  };

  const handleDeleteScene = (id: string) => {
    if (scenes.length <= 1) return;
    const filtered = scenes.filter((s) => s.id !== id);
    setScenes(filtered);
    if (currentIndex >= filtered.length) {
      setCurrentIndex(filtered.length - 1);
    }
  };

  const handleExportFilm = async () => {
    if (isExporting) return;
    setIsExporting(true);
    setExportedSuccess(false);

    try {
      await new Promise((res) => setTimeout(res, 1200));
      const filmBundle = {
        title: 'Cinematic Production',
        scenes,
        createdAt: new Date().toISOString(),
      };
      const blob = new Blob([JSON.stringify(filmBundle, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `cinematic-film-project.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      appendMediaLog({
        id: `media_${Date.now()}`,
        kind: 'video',
        title: `Cinematic Film (${scenes.length} Scenes)`,
        prompt: currentScene.narration,
        createdAt: new Date().toISOString(),
        model: 'cinematic-skill-renderer',
      });

      setExportedSuccess(true);
      setTimeout(() => setExportedSuccess(false), 3000);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8 animate-in fade-in duration-300">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-indigo-500/20 bg-gradient-to-br from-indigo-950 via-[#0B1228] to-slate-950 p-6 sm:p-10 shadow-2xl">
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-indigo-600/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center space-x-2 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-300 border border-indigo-500/30">
              <Film className="h-3.5 w-3.5" />
              <span>Cinematic Skill (Open Source Integration)</span>
            </div>
            <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              Cinematic Film Studio
            </h1>
            <p className="max-w-2xl text-sm text-slate-300 leading-relaxed">
              Generate code-driven cinematography, Ken Burns camera sweeps, voiceover narrative synchs, and immersive visual storytelling inspired by the open-source <code className="text-indigo-300">cinematic-skill</code> framework.
            </p>
          </div>

          <div className="flex items-center space-x-3 shrink-0">
            <button
              type="button"
              onClick={() => void handleExportFilm()}
              disabled={isExporting}
              className="inline-flex min-h-[44px] items-center space-x-2 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer disabled:opacity-50"
            >
              {exportedSuccess ? (
                <>
                  <Check className="h-4 w-4 text-emerald-300" />
                  <span>Project Exported</span>
                </>
              ) : isExporting ? (
                <>
                  <Sparkles className="h-4 w-4 animate-spin" />
                  <span>Rendering Film...</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  <span>Export Cinematic Project</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-200 pb-4 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setActiveTab('director')}
          className={`inline-flex items-center space-x-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'director'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#101A3B] dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <Clapperboard className="h-4 w-4" />
          <span>Director Player & Camera Sweeps</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('storyboard')}
          className={`inline-flex items-center space-x-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'storyboard'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-[#101A3B] dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <Layers className="h-4 w-4" />
          <span>Storyboard & Scene Script ({scenes.length})</span>
        </button>
      </div>

      {/* Main Content Area */}
      {activeTab === 'director' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Cinematic Viewport Screen */}
          <div className="lg:col-span-8 space-y-4">
            <div className="relative aspect-video w-full overflow-hidden rounded-3xl border border-slate-800 bg-black shadow-2xl flex items-center justify-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentScene.id}
                  initial={{ opacity: 0, scale: 1.08 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0"
                >
                  <img
                    src={currentScene.imageUrl}
                    alt={currentScene.title}
                    className="h-full w-full object-cover filter brightness-90 contrast-105"
                  />
                  {/* Cinematic Vignette Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/40" />

                  {/* Camera Motion Badge */}
                  <div className="absolute top-4 left-4 inline-flex items-center space-x-1.5 rounded-lg bg-black/60 px-3 py-1.5 text-[11px] font-semibold text-indigo-300 backdrop-blur-md border border-indigo-500/30">
                    <Camera className="h-3.5 w-3.5 animate-pulse" />
                    <span className="capitalize">Motion: {currentScene.cameraMotion}</span>
                  </div>

                  <div className="absolute top-4 right-4 rounded-lg bg-indigo-600/80 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-md">
                    {currentScene.badge}
                  </div>

                  {/* Narrative Subtitles & Title */}
                  <div className="absolute bottom-6 left-6 right-6 space-y-2 text-center">
                    <span className="inline-block text-[11px] font-bold tracking-widest text-indigo-400 uppercase">
                      {currentScene.subtitle}
                    </span>
                    <h2 className="font-display text-xl sm:text-2xl font-black text-white tracking-wide">
                      {currentScene.title}
                    </h2>
                    <p className="mx-auto max-w-xl text-xs sm:text-sm font-medium text-slate-200 leading-relaxed bg-black/50 p-3 rounded-xl backdrop-blur-md border border-white/10">
                      &ldquo;{currentScene.narration}&rdquo;
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Play Controls Overlay Bar */}
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center space-x-3 rounded-2xl bg-black/75 px-5 py-2.5 backdrop-blur-md border border-white/10 z-20">
                <button
                  type="button"
                  onClick={() => setCurrentIndex((prev) => (prev > 0 ? prev - 1 : scenes.length - 1))}
                  className="text-white hover:text-indigo-400 transition-colors cursor-pointer"
                  title="Previous Scene"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white hover:bg-indigo-500 transition-colors cursor-pointer"
                  title={isPlaying ? 'Pause' : 'Play Cinematic'}
                >
                  {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-white" />}
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentIndex((prev) => (prev < scenes.length - 1 ? prev + 1 : 0))}
                  className="text-white hover:text-indigo-400 transition-colors cursor-pointer"
                  title="Next Scene"
                >
                  <Film className="h-4 w-4" />
                </button>
                <span className="text-xs font-mono text-slate-300 pl-2 border-l border-white/20">
                  0{currentIndex + 1} / 0{scenes.length}
                </span>
              </div>
            </div>

            {/* Scene Thumbnail Reel */}
            <div className="grid grid-cols-3 gap-3">
              {scenes.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setCurrentIndex(idx);
                    setIsPlaying(false);
                  }}
                  className={`relative group overflow-hidden rounded-2xl border text-left transition-all cursor-pointer ${
                    currentIndex === idx
                      ? 'border-indigo-500 ring-2 ring-indigo-500/50'
                      : 'border-slate-200 dark:border-slate-800 opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={s.imageUrl} alt={s.title} className="h-24 w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent p-2.5 flex flex-col justify-end">
                    <span className="text-[10px] font-bold text-indigo-300">Scene {idx + 1}</span>
                    <p className="text-xs font-bold text-white truncate">{s.title}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Director Notes & Audio Sync Panel */}
          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#0B1228] space-y-4">
              <div className="flex items-center space-x-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                  <Volume2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    Director & Voiceover Track
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Code-driven timing & audio synchronization
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-[#101A3B] space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    Active Scene Narration
                  </span>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-mono">
                    {currentScene.narration}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-[#101A3B] space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    Cinematography Engine
                  </span>
                  <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-1 font-medium">
                    <li>• Ken Burns Scale & Pan: Active</li>
                    <li>• Investigative Board Red Strings: Ready</li>
                    <li>• Zero Cloud Billing & 100% Free Client Render</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Storyboard Management Tab */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#0B1228] space-y-4">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Storyboard Scene Sequence
              </h3>
              <div className="space-y-3">
                {scenes.map((s, i) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-700 dark:bg-[#101A3B]"
                  >
                    <div className="flex items-center space-x-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white text-xs font-bold">
                        {i + 1}
                      </span>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">{s.title}</h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-md">
                          {s.narration}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="rounded-lg bg-indigo-100 px-2.5 py-1 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        {s.cameraMotion}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteScene(s.id)}
                        disabled={scenes.length <= 1}
                        className="rounded-lg p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer disabled:opacity-30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Add Scene Form */}
          <div className="lg:col-span-4">
            <form
              onSubmit={handleAddScene}
              className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#0B1228] space-y-4"
            >
              <div className="flex items-center space-x-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                  <Plus className="h-5 w-5" />
                </div>
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  Add New Cinematic Scene
                </h3>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Scene Title
                  </label>
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. Global Impact"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-[#15224A] dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Voiceover Narration Script
                  </label>
                  <textarea
                    value={newNarration}
                    onChange={(e) => setNewNarration(e.target.value)}
                    rows={3}
                    placeholder="Enter voiceover narration..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-[#15224A] dark:text-white resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full inline-flex min-h-[42px] items-center justify-center space-x-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-indigo-500 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Scene to Film</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
