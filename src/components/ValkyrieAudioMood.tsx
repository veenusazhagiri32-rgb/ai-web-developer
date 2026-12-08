import React, { useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  Flame,
  Loader2,
  Music,
  Pause,
  Play,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { safeFetchJson } from '../utils/safeApi';

interface ValkyrieAudioMoodProps {
  onOpenMusicStudio?: () => void;
  className?: string;
}

interface SoundscapePreset {
  id: string;
  name: string;
  description: string;
  droneNotes: number[]; // MIDI notes
  arpeggioNotes: number[];
  filterCutoff: number;
  bpm: number;
  wave: OscillatorType;
  accentColor: string;
}

const ASGARDIAN_PRESETS: SoundscapePreset[] = [
  {
    id: 'bifrost-shimmer',
    name: 'Bifrost Shimmer',
    description: 'Celestial harmonics & shimmering arpeggios across the rainbow bridge',
    droneNotes: [45, 57, 64], // A1, A2, E3
    arpeggioNotes: [57, 60, 64, 67, 69, 72, 76], // A minor / pentatonic celestial
    filterCutoff: 1800,
    bpm: 78,
    wave: 'sine',
    accentColor: '#FFE600',
  },
  {
    id: 'valhalla-choir',
    name: 'Valhalla Choir',
    description: 'Deep heroic minor chords & ancient resonance for fallen warriors',
    droneNotes: [43, 50, 55], // G1, D2, G2
    arpeggioNotes: [50, 55, 58, 62, 65, 67, 70],
    filterCutoff: 1200,
    bpm: 84,
    wave: 'triangle',
    accentColor: '#FF073A',
  },
  {
    id: 'thunder-surge',
    name: "Thor's Thunderstorm",
    description: 'Rumbling sub-bass drone & crackling electrical atmospheric surge',
    droneNotes: [36, 48, 55], // C1, C2, G2
    arpeggioNotes: [48, 51, 55, 58, 60, 63, 67],
    filterCutoff: 800,
    bpm: 92,
    wave: 'sawtooth',
    accentColor: '#0088FF',
  },
  {
    id: 'valkyrie-flight',
    name: 'Valkyrie Flight',
    description: 'Mythic driving pulse & heroic high soaring strings in battle formation',
    droneNotes: [47, 54, 59], // B1, F#2, B2
    arpeggioNotes: [54, 59, 63, 66, 71, 75, 78],
    filterCutoff: 2400,
    bpm: 108,
    wave: 'triangle',
    accentColor: '#FF007F',
  },
];

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function ValkyrieAudioMood({ onOpenMusicStudio, className = '' }: ValkyrieAudioMoodProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [activePresetIndex, setActivePresetIndex] = useState(0);
  const [volume, setVolume] = useState(0.4);
  const [isMuted, setIsMuted] = useState(false);
  const [isAiComposing, setIsAiComposing] = useState(false);
  const [currentLinerNote, setCurrentLinerNote] = useState<string>(
    'Asgardian Valkyrie soundscape engine ready. Click to summon celestial resonance.'
  );

  const activePreset = ASGARDIAN_PRESETS[activePresetIndex];

  // Web Audio Refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const droneOscsRef = useRef<{ osc: OscillatorNode; gain: GainNode }[]>([]);
  const arpeggioTimerRef = useRef<number | null>(null);
  const stepRef = useRef<number>(0);
  const currentPresetRef = useRef<SoundscapePreset>(activePreset);

  useEffect(() => {
    currentPresetRef.current = activePreset;
  }, [activePreset]);

  // Sync master volume
  useEffect(() => {
    if (masterGainRef.current && audioCtxRef.current) {
      const now = audioCtxRef.current.currentTime;
      masterGainRef.current.gain.cancelScheduledValues(now);
      const targetGain = isMuted ? 0 : volume;
      masterGainRef.current.gain.linearRampToValueAtTime(targetGain, now + 0.1);
    }
  }, [volume, isMuted]);

  const stopAudio = () => {
    if (arpeggioTimerRef.current) {
      window.clearInterval(arpeggioTimerRef.current);
      arpeggioTimerRef.current = null;
    }

    if (masterGainRef.current && audioCtxRef.current) {
      const now = audioCtxRef.current.currentTime;
      masterGainRef.current.gain.cancelScheduledValues(now);
      masterGainRef.current.gain.linearRampToValueAtTime(0.001, now + 0.35);
    }

    setTimeout(() => {
      droneOscsRef.current.forEach(({ osc, gain }) => {
        try {
          gain.disconnect();
          osc.stop();
          osc.disconnect();
        } catch {
          // ignore already stopped
        }
      });
      droneOscsRef.current = [];
    }, 400);

    setIsPlaying(false);
  };

  const startAudio = async (presetToUse = currentPresetRef.current) => {
    try {
      let ctx = audioCtxRef.current;
      if (!ctx || ctx.state === 'closed') {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        ctx = new AudioContextClass();
        audioCtxRef.current = ctx;
      }

      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      // Cleanup existing oscs
      droneOscsRef.current.forEach(({ osc, gain }) => {
        try {
          gain.disconnect();
          osc.stop();
          osc.disconnect();
        } catch {
          // ignore
        }
      });
      droneOscsRef.current = [];

      if (arpeggioTimerRef.current) {
        window.clearInterval(arpeggioTimerRef.current);
        arpeggioTimerRef.current = null;
      }

      // Master Gain & Filter
      const masterGain = ctx.createGain();
      const currentTargetVol = isMuted ? 0 : volume;
      masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
      masterGain.gain.linearRampToValueAtTime(currentTargetVol, ctx.currentTime + 0.5);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(presetToUse.filterCutoff, ctx.currentTime);
      filter.Q.setValueAtTime(2.5, ctx.currentTime);

      masterGain.connect(ctx.destination);
      filter.connect(masterGain);
      masterGainRef.current = masterGain;

      // 1. Drones - Rich polyphonic low end
      presetToUse.droneNotes.forEach((midi, idx) => {
        if (!ctx) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = presetToUse.wave;
        // Subtle detune for epic analog chorus
        const detuneCents = (idx - 1) * 7;
        osc.frequency.setValueAtTime(midiToFreq(midi), ctx.currentTime);
        osc.detune.setValueAtTime(detuneCents, ctx.currentTime);

        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.18 / (idx + 1), ctx.currentTime + 1.2);

        osc.connect(gain);
        gain.connect(filter);
        osc.start();

        droneOscsRef.current.push({ osc, gain });
      });

      // 2. Sub-bass pulse
      const subOsc = ctx.createOscillator();
      const subGain = ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(midiToFreq(presetToUse.droneNotes[0] - 12), ctx.currentTime);
      subGain.gain.setValueAtTime(0.14, ctx.currentTime);
      subOsc.connect(subGain);
      subGain.connect(masterGain);
      subOsc.start();
      droneOscsRef.current.push({ osc: subOsc, gain: subGain });

      // 3. Arpeggiator Step Sequencer
      stepRef.current = 0;
      const stepIntervalMs = Math.round((60 / presetToUse.bpm / 2) * 1000);

      arpeggioTimerRef.current = window.setInterval(() => {
        if (!audioCtxRef.current || audioCtxRef.current.state !== 'running') return;
        const actx = audioCtxRef.current;
        const curPreset = currentPresetRef.current;
        const noteIndex = stepRef.current % curPreset.arpeggioNotes.length;
        const midi = curPreset.arpeggioNotes[noteIndex];
        stepRef.current += 1;

        // Skip some steps randomly for organic breathing space
        if (Math.random() < 0.22 && stepRef.current % 4 !== 0) return;

        const noteOsc = actx.createOscillator();
        const noteGain = actx.createGain();
        const panner = actx.createStereoPanner ? actx.createStereoPanner() : null;

        noteOsc.type = curPreset.wave === 'sawtooth' ? 'sine' : curPreset.wave;
        noteOsc.frequency.setValueAtTime(midiToFreq(midi), actx.currentTime);

        const now = actx.currentTime;
        const dur = (60 / curPreset.bpm) * 0.9;

        noteGain.gain.setValueAtTime(0.001, now);
        noteGain.gain.linearRampToValueAtTime(0.12, now + 0.04);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        if (panner) {
          // Dynamic stereo panning for atmospheric width
          const pan = Math.sin(stepRef.current * 0.6) * 0.7;
          panner.pan.setValueAtTime(pan, now);
          noteOsc.connect(noteGain);
          noteGain.connect(panner);
          panner.connect(filter);
        } else {
          noteOsc.connect(noteGain);
          noteGain.connect(filter);
        }

        noteOsc.start(now);
        noteOsc.stop(now + dur + 0.1);
      }, stepIntervalMs);

      setIsPlaying(true);
    } catch (err) {
      console.warn('Web Audio playback error:', err);
      setIsPlaying(false);
    }
  };

  const toggleSoundscape = () => {
    if (isPlaying) {
      stopAudio();
    } else {
      void startAudio(activePreset);
    }
  };

  const handleSelectPreset = (index: number) => {
    setActivePresetIndex(index);
    const selected = ASGARDIAN_PRESETS[index];
    currentPresetRef.current = selected;
    setCurrentLinerNote(`${selected.name}: ${selected.description}`);
    if (isPlaying) {
      void startAudio(selected);
    }
  };

  const handleAiComposeMood = async () => {
    if (isAiComposing) return;
    setIsAiComposing(true);
    try {
      const res = await safeFetchJson<{
        bpm?: number;
        scaleNotes?: number[];
        lyrics?: string;
      }>('/api/creative/music-score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        timeoutMs: 8000,
        body: JSON.stringify({
          prompt: `Cinematic Asgardian epic orchestral ambient soundscape for Thor and Valkyrie with celestial resonance`,
          genre: 'Cinematic Orchestral',
          mood: 'Dramatic & Heroic',
        }),
      });

      if (res.ok && res.data) {
        if (res.data.lyrics) {
          setCurrentLinerNote(`AI Inscription: ${res.data.lyrics.split('\n')[0]}`);
        }
        if (Array.isArray(res.data.scaleNotes) && res.data.scaleNotes.length >= 4) {
          const customPreset: SoundscapePreset = {
            id: 'ai-asgardian-score',
            name: 'Odinic AI Prophecy',
            description: 'Custom mythic frequencies generated by Gemini creative engine',
            droneNotes: [res.data.scaleNotes[0] - 12, res.data.scaleNotes[0], res.data.scaleNotes[1]],
            arpeggioNotes: res.data.scaleNotes,
            filterCutoff: 1600,
            bpm: res.data.bpm || 88,
            wave: 'triangle',
            accentColor: '#FFE600',
          };
          currentPresetRef.current = customPreset;
          if (isPlaying) {
            void startAudio(customPreset);
          }
        }
      }
    } catch {
      // Clean fallback if API key or server offline
      setCurrentLinerNote('Synthesized ancient Asgardian mythic harmonic sequence.');
    } finally {
      setIsAiComposing(false);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (arpeggioTimerRef.current) {
        window.clearInterval(arpeggioTimerRef.current);
      }
      droneOscsRef.current.forEach(({ osc, gain }) => {
        try {
          gain.disconnect();
          osc.stop();
          osc.disconnect();
        } catch {
          // ignore
        }
      });
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close();
      }
    };
  }, []);

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-neutral-800 bg-[#07070a]/90 p-4 backdrop-blur-xl shadow-2xl transition-all ${className}`}
    >
      {/* Subtle background ambient glow */}
      <div
        className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full blur-[60px] transition-colors duration-700"
        style={{
          backgroundColor: isPlaying ? `${activePreset.accentColor}25` : 'transparent',
        }}
      />

      <div className="relative z-10 flex flex-col gap-4">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all ${
                isPlaying
                  ? 'border-[#FFE600] bg-[#FFE600]/15 text-[#FFE600] shadow-[0_0_15px_rgba(255,230,0,0.3)]'
                  : 'border-neutral-800 bg-neutral-900 text-neutral-400'
              }`}
            >
              <Music className={`h-4 w-4 ${isPlaying ? 'animate-pulse' : ''}`} />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-xs font-bold uppercase tracking-wider text-white">
                  Valkyrie Audio Mood
                </span>
                <span className="rounded-full bg-neutral-900 px-2 py-0.5 text-[10px] font-mono text-[#FFE600] border border-[#FFE600]/30">
                  {isPlaying ? 'ACTIVE' : 'STANDBY'}
                </span>
              </div>
              <p className="text-[11px] text-neutral-400">
                Cinematic Asgardian ambient soundscape for hero immersion
              </p>
            </div>
          </div>

          {/* Master Toggle Button */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSoundscape}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all hover:scale-105 active:scale-95 cursor-pointer ${
                isPlaying
                  ? 'bg-gradient-to-r from-[#FFE600] via-amber-400 to-[#FF073A] text-neutral-950 shadow-lg shadow-[#FFE600]/25'
                  : 'border border-neutral-700 bg-neutral-900 text-neutral-200 hover:border-[#FFE600]/50 hover:text-white'
              }`}
              title={isPlaying ? 'Pause soundscape' : 'Summon Asgardian soundscape'}
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5 fill-current" />
                  <span>Pause Soundscape</span>
                  {/* Equalizer wave bars */}
                  <div className="flex items-end gap-0.5 h-3">
                    <span className="w-0.5 bg-neutral-950 rounded-full animate-[bounce_0.6s_ease-in-out_infinite]" />
                    <span className="w-0.5 bg-neutral-950 rounded-full animate-[bounce_0.8s_ease-in-out_infinite_0.1s]" />
                    <span className="w-0.5 bg-neutral-950 rounded-full animate-[bounce_0.7s_ease-in-out_infinite_0.2s]" />
                  </div>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current text-[#FFE600]" />
                  <span>Play Soundscape</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Preset Selector Chips */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {ASGARDIAN_PRESETS.map((preset, idx) => {
            const isSelected = activePresetIndex === idx;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(idx)}
                className={`group relative flex flex-col items-start rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[#FFE600]/60 bg-neutral-900/90 shadow-md ring-1 ring-[#FFE600]/30'
                    : 'border-neutral-800/80 bg-neutral-950/60 hover:border-neutral-700 hover:bg-neutral-900/50'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span
                    className={`text-[11px] font-bold ${
                      isSelected ? 'text-[#FFE600]' : 'text-neutral-300 group-hover:text-white'
                    }`}
                  >
                    {preset.name}
                  </span>
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: preset.accentColor }}
                  />
                </div>
                <span className="mt-0.5 text-[10px] text-neutral-500 line-clamp-1">
                  {preset.bpm} BPM · {preset.wave}
                </span>
              </button>
            );
          })}
        </div>

        {/* Controls & Studio Link Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-800/80 pt-3">
          {/* Volume Control */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsMuted((m) => !m)}
              className="text-neutral-400 hover:text-white transition-colors cursor-pointer"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="h-4 w-4 text-[#FF073A]" />
              ) : (
                <Volume2 className="h-4 w-4 text-[#FFE600]" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                setVolume(parseFloat(e.target.value));
                if (isMuted) setIsMuted(false);
              }}
              className="h-1.5 w-24 sm:w-28 accent-[#FFE600] bg-neutral-800 rounded-lg cursor-pointer"
              title="Soundscape Volume"
            />
            <span className="text-[10px] font-mono text-neutral-400 tabular-nums">
              {Math.round((isMuted ? 0 : volume) * 100)}%
            </span>
          </div>

          {/* AI Re-Score & Open Music Studio */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isAiComposing}
              onClick={() => void handleAiComposeMood()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-900 px-2.5 py-1.5 text-[11px] font-semibold text-neutral-300 hover:border-[#FFE600]/40 hover:text-[#FFE600] disabled:opacity-50 transition-colors cursor-pointer"
              title="Compose custom harmonic blueprint with AI"
            >
              {isAiComposing ? (
                <Loader2 className="h-3 w-3 animate-spin text-[#FFE600]" />
              ) : (
                <Sparkles className="h-3 w-3 text-[#FFE600]" />
              )}
              <span>AI Harmonics</span>
            </button>

            {onOpenMusicStudio && (
              <button
                type="button"
                onClick={onOpenMusicStudio}
                className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/30 bg-indigo-950/40 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-300 hover:bg-indigo-900/40 hover:text-white transition-colors cursor-pointer"
                title="Open complete 100% Free Web Audio Music Studio"
              >
                <span>Full Music Studio</span>
                <ExternalLink className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        {/* Liner Note Bar */}
        <div className="flex items-center gap-2 rounded-lg bg-black/60 px-3 py-1.5 text-[10px] text-neutral-400">
          <Zap className="h-3 w-3 text-[#FFE600] shrink-0" />
          <span className="truncate">{currentLinerNote}</span>
        </div>
      </div>
    </div>
  );
}
