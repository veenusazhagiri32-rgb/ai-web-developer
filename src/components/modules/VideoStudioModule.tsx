import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Film, Loader2, Play, Sparkles, Upload, Video } from 'lucide-react';
import { safeFetchJson } from '../../utils/safeApi';
import { appendMediaLog } from '../../utils/studioStorage';

interface VideoStudioModuleProps {
  initialMode: 'text-to-video' | 'image-to-video';
}

interface StoryboardSlide {
  headline: string;
  caption: string;
  accentHex: string;
}

type MotionPreset = 'dolly' | 'pan' | 'float' | 'tilt';

function buildLocalSlides(text: string): StoryboardSlide[] {
  const colors = ['#6366F1', '#0EA5E9', '#10B981', '#F59E0B'];
  const sentences = text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (sentences.length === 0) {
    return [
      {
        headline: 'BuildSmart AI Studio',
        caption: 'Turn any idea into crisp animated clips.',
        accentHex: colors[0],
      },
      {
        headline: '100% Free & Local Render',
        caption: 'Rendered live on HTML5 Canvas with WebM export.',
        accentHex: colors[1],
      },
    ];
  }

  return sentences.slice(0, 5).map((s, idx) => {
    const words = s.split(/\s+/);
    const headline = words.slice(0, 5).join(' ');
    return {
      headline,
      caption: s,
      accentHex: colors[idx % colors.length],
    };
  });
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 4);
}

export function VideoStudioModule({ initialMode }: VideoStudioModuleProps) {
  const [mode, setMode] = useState<'text-to-video' | 'image-to-video'>(initialMode);
  const [prompt, setPrompt] = useState(
    'Launch your business online with BuildSmart AI. Design clean responsive pages, test live previews, and export anywhere.'
  );
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [durationSec, setDurationSec] = useState<3 | 5 | 8>(5);
  const [motionPreset, setMotionPreset] = useState<MotionPreset>('dolly');
  const [aiSlides, setAiSlides] = useState<StoryboardSlide[] | null>(null);
  const [isPlanningAi, setIsPlanningAi] = useState(false);

  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);

  const [isRendering, setIsRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const slides = useMemo(() => aiSlides ?? buildLocalSlides(prompt), [aiSlides, prompt]);
  const canvasDims = aspectRatio === '16:9' ? { w: 800, h: 450 } : { w: 450, h: 800 };

  const handleUploadImage = (file: File | null) => {
    if (!file) return;
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setImagePreview(dataUrl);
      const img = new window.Image();
      img.onload = () => {
        loadedImageRef.current = img;
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleUseDemoArt = () => {
    const c = document.createElement('canvas');
    c.width = 960;
    c.height = 540;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const g = ctx.createLinearGradient(0, 0, 960, 540);
    g.addColorStop(0, '#090F24');
    g.addColorStop(0.55, '#4338CA');
    g.addColorStop(1, '#0284C7');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 960, 540);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.arc(480, 270, 170, 0, Math.PI * 2);
    ctx.fill();
    const url = c.toDataURL('image/png');
    setImagePreview(url);
    const img = new window.Image();
    img.onload = () => {
      loadedImageRef.current = img;
    };
    img.src = url;
  };

  const drawFrame = useCallback(
    (progress01: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const { w, h } = canvasDims;

      if (mode === 'text-to-video') {
        const count = Math.max(1, slides.length);
        const exactIdx = progress01 * count;
        const slideIdx = Math.min(count - 1, Math.floor(exactIdx));
        const localT = exactIdx - slideIdx;
        const slide = slides[slideIdx];

        const bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, '#070C1D');
        bg.addColorStop(1, '#111C42');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Ambient kinetic orb
        const orbX = w * (0.2 + 0.6 * Math.sin(progress01 * Math.PI * 2) * 0.5 + 0.25);
        const orbY = h * (0.3 + 0.25 * Math.cos(progress01 * Math.PI * 2));
        const rad = ctx.createRadialGradient(orbX, orbY, 20, orbX, orbY, w * 0.45);
        rad.addColorStop(0, slide.accentHex);
        rad.addColorStop(1, 'rgba(7,12,29,0)');
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = rad;
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = 1;

        // Slide counter badge
        ctx.fillStyle = slide.accentHex;
        ctx.fillRect(w * 0.1, h * 0.24, 54, 4);

        const alpha = localT < 0.15 ? localT / 0.15 : localT > 0.88 ? (1 - localT) / 0.12 : 1;
        ctx.globalAlpha = Math.max(0.1, Math.min(1, alpha));
        const yOffset = (1 - Math.min(1, localT * 4)) * 18;

        ctx.fillStyle = '#F8FAFC';
        ctx.font = `800 ${aspectRatio === '9:16' ? 28 : 34}px system-ui, -apple-system, sans-serif`;
        ctx.textAlign = 'left';
        const headLines = wrapTextLines(ctx, slide.headline, w * 0.8);
        headLines.forEach((line, idx) => {
          ctx.fillText(line, w * 0.1, h * 0.34 + idx * 42 + yOffset);
        });

        ctx.fillStyle = '#CBD5E1';
        ctx.font = `500 ${aspectRatio === '9:16' ? 18 : 20}px system-ui, -apple-system, sans-serif`;
        const capLines = wrapTextLines(ctx, slide.caption, w * 0.8);
        capLines.forEach((line, idx) => {
          ctx.fillText(line, w * 0.1, h * 0.54 + idx * 28 + yOffset);
        });

        ctx.globalAlpha = 1;
        // Progress bar at bottom
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(0, h - 6, w, 6);
        ctx.fillStyle = slide.accentHex;
        ctx.fillRect(0, h - 6, w * progress01, 6);
      } else {
        ctx.fillStyle = '#060B19';
        ctx.fillRect(0, 0, w, h);
        const img = loadedImageRef.current;
        if (img) {
          ctx.save();
          let scale = 1.05;
          let tx = 0;
          let ty = 0;
          let rot = 0;
          if (motionPreset === 'dolly') {
            scale = 1.0 + progress01 * 0.16;
          } else if (motionPreset === 'pan') {
            scale = 1.15;
            tx = (progress01 - 0.5) * w * 0.1;
          } else if (motionPreset === 'float') {
            scale = 1.08 + Math.sin(progress01 * Math.PI * 2) * 0.04;
            ty = Math.sin(progress01 * Math.PI * 2) * 14;
          } else {
            scale = 1.14;
            rot = Math.sin(progress01 * Math.PI) * 0.03;
          }

          ctx.translate(w / 2 + tx, h / 2 + ty);
          ctx.rotate(rot);
          ctx.scale(scale, scale);

          const imgRatio = img.width / img.height;
          const canvasRatio = w / h;
          let drawW = w;
          let drawH = h;
          if (imgRatio > canvasRatio) {
            drawH = h;
            drawW = h * imgRatio;
          } else {
            drawW = w;
            drawH = w / imgRatio;
          }
          ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
          ctx.restore();
        } else {
          ctx.fillStyle = '#94A3B8';
          ctx.font = '600 16px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Upload an image or click "Demo Art" to animate', w / 2, h / 2);
        }

        if (prompt.trim()) {
          ctx.fillStyle = 'rgba(6, 11, 25, 0.65)';
          ctx.fillRect(0, h - 68, w, 68);
          ctx.fillStyle = '#F8FAFC';
          ctx.font = '600 16px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(prompt.trim().slice(0, 72), w / 2, h - 30, w * 0.9);
        }
      }
    },
    [canvasDims, mode, slides, aspectRatio, motionPreset, prompt]
  );

  // Smooth live loop preview when not actively exporting
  useEffect(() => {
    if (isRendering) return;
    let start = performance.now();
    const loop = (now: number) => {
      const elapsedSec = (now - start) / 1000;
      const p = (elapsedSec % durationSec) / durationSec;
      drawFrame(p);
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [drawFrame, durationSec, isRendering]);

  const handlePlanAiStoryboard = async () => {
    if (!prompt.trim() || isPlanningAi) return;
    setIsPlanningAi(true);
    setError(null);
    try {
      const res = await safeFetchJson<{
        slides?: StoryboardSlide[];
        error?: string;
      }>('/api/creative/storyboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        timeoutMs: 10000,
        body: JSON.stringify({ prompt: prompt.trim() }),
      });
      if (res.ok && Array.isArray(res.data?.slides) && res.data.slides.length > 0) {
        setAiSlides(res.data.slides);
      } else {
        setAiSlides(null);
      }
    } catch {
      setAiSlides(null);
    } finally {
      setIsPlanningAi(false);
    }
  };

  const handleRenderWebm = async () => {
    const canvas = canvasRef.current;
    if (!canvas || isRendering) return;

    if (mode === 'image-to-video' && !loadedImageRef.current) {
      setError('Please upload an image (or click Demo Art) first to animate.');
      return;
    }

    if (typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      setError('Your browser does not support HTML5 Canvas MediaRecorder WebM export.');
      return;
    }

    setIsRendering(true);
    setRenderProgress(0);
    setError(null);
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
      setVideoUrl(null);
    }

    try {
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm')
          ? 'video/webm'
          : '';
      const stream = canvas.captureStream(30);
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const completed = new Promise<Blob>((resolve, reject) => {
        recorder.onstop = () => {
          resolve(new Blob(chunks, { type: 'video/webm' }));
        };
        recorder.onerror = () => reject(new Error('Recording failed'));
      });

      recorder.start(100);
      const totalMs = durationSec * 1000;
      const startTime = performance.now();

      await new Promise<void>((resolve) => {
        const tick = (now: number) => {
          const elapsed = now - startTime;
          const p = Math.min(1, elapsed / totalMs);
          drawFrame(p);
          setRenderProgress(Math.round(p * 100));
          if (p < 1) {
            requestAnimationFrame(tick);
          } else {
            recorder.stop();
            resolve();
          }
        };
        requestAnimationFrame(tick);
      });

      const blob = await completed;
      const url = URL.createObjectURL(blob);
      setVideoUrl(url);

      appendMediaLog({
        id: `vid-${Date.now()}`,
        kind: 'video',
        title: `${mode === 'image-to-video' ? 'Motion Clip' : 'Storyboard'}: ${prompt.slice(0, 32)}`,
        prompt,
        createdAt: new Date().toISOString(),
        model: 'Canvas MediaRecorder WebM (Free)',
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not render video clip.');
    } finally {
      setIsRendering(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-950/30 dark:text-emerald-200">
        <strong>100% Free Video Studio:</strong> Renders animated multi-slide scripts and camera
        motion image animations directly in your browser using HTML5 Canvas +{' '}
        <code className="font-code">MediaRecorder</code>, producing real downloadable{' '}
        <code className="font-code">.webm</code> video clips with zero Cloud Billing.
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-[#0B1228]">
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-[#070C1D]">
            <button
              type="button"
              onClick={() => setMode('text-to-video')}
              className={`rounded-lg py-2 text-xs font-semibold cursor-pointer ${
                mode === 'text-to-video'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Text-to-Video
            </button>
            <button
              type="button"
              onClick={() => setMode('image-to-video')}
              className={`rounded-lg py-2 text-xs font-semibold cursor-pointer ${
                mode === 'image-to-video'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Image-to-Video
            </button>
          </div>

          {mode === 'image-to-video' && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <label className="flex flex-1 min-h-[84px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-center dark:border-slate-700 dark:bg-[#070C1D] cursor-pointer">
                  <Upload className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <span className="mt-1 text-xs font-semibold text-slate-800 dark:text-white">
                    {imagePreview ? 'Change Photo' : 'Upload Photo'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleUploadImage(e.target.files?.[0] || null)}
                    className="sr-only"
                  />
                </label>
                <button
                  type="button"
                  onClick={handleUseDemoArt}
                  className="flex min-h-[84px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#070C1D] dark:text-slate-200 cursor-pointer"
                >
                  <Film className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <span className="mt-1">Demo Art</span>
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Camera Motion Preset
                </label>
                <select
                  value={motionPreset}
                  onChange={(e) => setMotionPreset(e.target.value as MotionPreset)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
                >
                  <option value="dolly">Smooth Dolly Push-In</option>
                  <option value="pan">Horizontal Pan Sweep</option>
                  <option value="float">Gentle Zoom &amp; Float</option>
                  <option value="tilt">Subtle Orbital Tilt</option>
                </select>
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {mode === 'text-to-video' ? 'Script / Topic / Blog Copy' : 'Lower-Third Caption'}
              </label>
              {mode === 'text-to-video' && (
                <button
                  type="button"
                  disabled={isPlanningAi || !prompt.trim()}
                  onClick={() => void handlePlanAiStoryboard()}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-500 disabled:opacity-40 dark:text-indigo-300 cursor-pointer"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>{isPlanningAi ? 'Structuring...' : 'Free AI Storyboard'}</span>
                </button>
              )}
            </div>
            <textarea
              rows={4}
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                setAiSlides(null);
              }}
              placeholder={
                mode === 'text-to-video'
                  ? 'Enter sentences or script lines to turn into animated slides...'
                  : 'Optional title bar caption...'
              }
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Aspect Ratio
              </label>
              <select
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value as '16:9' | '9:16')}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
              >
                <option value="16:9">16:9 Landscape</option>
                <option value="9:16">9:16 Vertical</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Duration
              </label>
              <select
                value={durationSec}
                onChange={(e) => setDurationSec(Number(e.target.value) as 3 | 5 | 8)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
              >
                <option value={3}>3 seconds</option>
                <option value={5}>5 seconds</option>
                <option value={8}>8 seconds</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            disabled={isRendering}
            onClick={() => void handleRenderWebm()}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
          >
            {isRendering ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4" />
            )}
            <span>
              {isRendering ? `Rendering Clip (${renderProgress}%)...` : 'Render & Export .webm Video'}
            </span>
          </button>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/35 dark:bg-amber-950/30 dark:text-amber-200"
            >
              {error}
            </div>
          )}
        </div>

        {/* Live Animated Canvas + Rendered WebM Output */}
        <div className="flex min-h-[420px] flex-col items-center justify-center gap-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#0B1228]">
          <div className="w-full text-center">
            <div className="mb-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Video className="h-3.5 w-3.5 text-indigo-500" />
                Live Canvas Preview ({aspectRatio})
              </span>
              <span>{durationSec}s loop · {slides.length} slide(s)</span>
            </div>
            <canvas
              ref={canvasRef}
              width={canvasDims.w}
              height={canvasDims.h}
              className="mx-auto max-h-[340px] w-auto max-w-full rounded-xl border border-slate-200 bg-[#070C1D] dark:border-slate-800"
            />
          </div>

          {videoUrl && (
            <div className="w-full space-y-3 border-t border-slate-200 pt-4 text-center dark:border-slate-800">
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                Rendered WebM Clip Ready
              </p>
              <video
                controls
                src={videoUrl}
                className="mx-auto max-h-[260px] w-full rounded-xl border border-slate-200 bg-black dark:border-slate-800"
              />
              <a
                href={videoUrl}
                download={`buildsmart-video-${Date.now()}.webm`}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <Download className="h-4 w-4" />
                <span>Download Video (.webm)</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
