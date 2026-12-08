import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Image as ImageIcon, Palette, RotateCcw, Sliders, Upload } from 'lucide-react';
import { appendMediaLog } from '../../utils/studioStorage';

type PatternStyle = 'waves' | 'grid' | 'rings' | 'prism';
type PaletteId = 'indigo' | 'ocean' | 'emerald' | 'coral' | 'gold';
type AspectId = '1:1' | '16:9' | '4:3' | '9:16';

const PALETTES: Record<
  PaletteId,
  { name: string; bg1: string; bg2: string; accent1: string; accent2: string; text: string }
> = {
  indigo: {
    name: 'Indigo Cosmos',
    bg1: '#090F24',
    bg2: '#1E1B4B',
    accent1: '#6366F1',
    accent2: '#38BDF8',
    text: '#F8FAFC',
  },
  ocean: {
    name: 'Ocean Breeze',
    bg1: '#06202A',
    bg2: '#0F3B57',
    accent1: '#0EA5E9',
    accent2: '#2DD4BF',
    text: '#F0FDFA',
  },
  emerald: {
    name: 'Emerald Studio',
    bg1: '#062019',
    bg2: '#0E3A2F',
    accent1: '#10B981',
    accent2: '#A3E635',
    text: '#ECFDF5',
  },
  coral: {
    name: 'Sunset Coral',
    bg1: '#270E1F',
    bg2: '#521B35',
    accent1: '#F43F5E',
    accent2: '#FB923C',
    text: '#FFF1F2',
  },
  gold: {
    name: 'Midnight Gold',
    bg1: '#111827',
    bg2: '#1F2937',
    accent1: '#F59E0B',
    accent2: '#FDE047',
    text: '#FEFCE8',
  },
};

const ASPECT_DIMS: Record<AspectId, { w: number; h: number }> = {
  '1:1': { w: 800, h: 800 },
  '16:9': { w: 960, h: 540 },
  '4:3': { w: 800, h: 600 },
  '9:16': { w: 540, h: 960 },
};

function hashText(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function ImageStudioModule() {
  const [tab, setTab] = useState<'graphic' | 'canvas'>('graphic');

  // Procedural SVG Graphic Studio state
  const [headline, setHeadline] = useState('BuildSmart AI Studio');
  const [subline, setSubline] = useState('Modern Creative Design · Free Forever');
  const [pattern, setPattern] = useState<PatternStyle>('waves');
  const [paletteId, setPaletteId] = useState<PaletteId>('indigo');
  const [aspect, setAspect] = useState<AspectId>('16:9');

  // Canvas Photo Editor state
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [grayscale, setGrayscale] = useState(0);
  const [sepia, setSepia] = useState(0);
  const [vignette, setVignette] = useState(20);
  const [overlayText, setOverlayText] = useState('');
  const [overlayPosition, setOverlayPosition] = useState<'top' | 'center' | 'bottom'>('bottom');
  const [overlayColor, setOverlayColor] = useState('#FFFFFF');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const dims = ASPECT_DIMS[aspect];
  const palette = PALETTES[paletteId];

  const svgMarkup = useMemo(() => {
    const { w, h } = dims;
    const seed = hashText(`${headline}|${subline}|${pattern}|${paletteId}`);
    const cx = Math.round(w * (0.42 + ((seed % 16) / 100)));
    const cy = Math.round(h * (0.42 + (((seed >> 4) % 16) / 100)));

    let shapes = '';
    if (pattern === 'waves') {
      const wave1 = `M 0 ${Math.round(h * 0.65)} Q ${Math.round(w * 0.3)} ${Math.round(h * 0.42)} ${Math.round(w * 0.62)} ${Math.round(h * 0.66)} T ${w} ${Math.round(h * 0.52)} L ${w} ${h} L 0 ${h} Z`;
      const wave2 = `M 0 ${Math.round(h * 0.78)} Q ${Math.round(w * 0.35)} ${Math.round(h * 0.56)} ${Math.round(w * 0.7)} ${Math.round(h * 0.78)} T ${w} ${Math.round(h * 0.68)} L ${w} ${h} L 0 ${h} Z`;
      shapes = `
        <circle cx="${Math.round(w * 0.78)}" cy="${Math.round(h * 0.24)}" r="${Math.round(Math.min(w, h) * 0.22)}" fill="${palette.accent2}" opacity="0.22" />
        <path d="${wave1}" fill="${palette.accent1}" opacity="0.32" />
        <path d="${wave2}" fill="${palette.accent2}" opacity="0.26" />
      `;
    } else if (pattern === 'rings') {
      const rings = [0.16, 0.27, 0.38, 0.5].map((ratio, idx) => {
        const r = Math.round(Math.min(w, h) * ratio);
        return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${idx % 2 === 0 ? palette.accent1 : palette.accent2}" stroke-width="${3 + (idx % 2) * 2}" opacity="${0.55 - idx * 0.1}" />`;
      });
      shapes = `
        <circle cx="${cx}" cy="${cy}" r="${Math.round(Math.min(w, h) * 0.12)}" fill="${palette.accent1}" opacity="0.45" />
        ${rings.join('\n')}
      `;
    } else if (pattern === 'grid') {
      const step = 64;
      const lines: string[] = [];
      for (let x = step; x < w; x += step) {
        lines.push(`<line x1="${x}" y1="0" x2="${x}" y2="${h}" stroke="${palette.accent2}" stroke-width="1" opacity="0.16" />`);
      }
      for (let y = step; y < h; y += step) {
        lines.push(`<line x1="0" y1="${y}" x2="${w}" y2="${y}" stroke="${palette.accent1}" stroke-width="1" opacity="0.16" />`);
      }
      shapes = `
        ${lines.join('\n')}
        <rect x="${Math.round(w * 0.14)}" y="${Math.round(h * 0.18)}" width="${Math.round(w * 0.72)}" height="${Math.round(h * 0.64)}" rx="28" fill="${palette.accent1}" opacity="0.14" stroke="${palette.accent2}" stroke-width="2" />
      `;
    } else {
      shapes = `
        <polygon points="${Math.round(w * 0.5)},${Math.round(h * 0.08)} ${Math.round(w * 0.88)},${Math.round(h * 0.84)} ${Math.round(w * 0.12)},${Math.round(h * 0.84)}" fill="${palette.accent1}" opacity="0.28" />
        <polygon points="${Math.round(w * 0.5)},${Math.round(h * 0.18)} ${Math.round(w * 0.78)},${Math.round(h * 0.76)} ${Math.round(w * 0.22)},${Math.round(h * 0.76)}" fill="${palette.accent2}" opacity="0.22" />
      `;
    }

    const safeHeadline = escapeXml(headline.trim() || 'BuildSmart AI');
    const safeSubline = escapeXml(subline.trim());
    const fontSize = aspect === '9:16' ? 38 : 48;

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${palette.bg1}" />
      <stop offset="100%" stop-color="${palette.bg2}" />
    </linearGradient>
    <radialGradient id="glowGrad" cx="50%" cy="40%" r="60%">
      <stop offset="0%" stop-color="${palette.accent1}" stop-opacity="0.35" />
      <stop offset="100%" stop-color="${palette.bg1}" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#bgGrad)" />
  <rect width="${w}" height="${h}" fill="url(#glowGrad)" />
  ${shapes}
  <text x="50%" y="48%" text-anchor="middle" fill="${palette.text}" font-family="system-ui, -apple-system, sans-serif" font-size="${fontSize}" font-weight="800" letter-spacing="-0.02em">${safeHeadline}</text>
  ${
    safeSubline
      ? `<text x="50%" y="${Math.round(h * 0.48 + fontSize * 0.9)}" text-anchor="middle" fill="${palette.text}" opacity="0.82" font-family="system-ui, -apple-system, sans-serif" font-size="20" font-weight="500">${safeSubline}</text>`
      : ''
  }
</svg>`;
  }, [dims, headline, subline, pattern, paletteId, palette, aspect]);

  const handleImageUpload = (file: File | null) => {
    if (!file) return;
    setStatusMessage(null);
    const reader = new FileReader();
    reader.onload = () => {
      setUploadedPreview(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
  };

  const handleLoadStarterCanvas = () => {
    const offscreen = document.createElement('canvas');
    offscreen.width = 960;
    offscreen.height = 540;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return;
    const grad = ctx.createLinearGradient(0, 0, 960, 540);
    grad.addColorStop(0, '#0F172A');
    grad.addColorStop(0.5, '#312E81');
    grad.addColorStop(1, '#0284C7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 960, 540);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(720, 170, 140, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(240, 400, 180, 0, Math.PI * 2);
    ctx.fill();
    setUploadedPreview(offscreen.toDataURL('image/png'));
    if (!overlayText) setOverlayText('BuildSmart AI');
  };

  useEffect(() => {
    if (tab !== 'canvas' || !uploadedPreview || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new window.Image();
    img.onload = () => {
      const maxW = 760;
      const scale = Math.min(1, maxW / img.width);
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      ctx.save();
      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) grayscale(${grayscale}%) sepia(${sepia}%)`;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      ctx.restore();

      if (vignette > 0) {
        const rad = ctx.createRadialGradient(
          canvas.width / 2,
          canvas.height / 2,
          canvas.width * 0.25,
          canvas.width / 2,
          canvas.height / 2,
          canvas.width * 0.72
        );
        rad.addColorStop(0, 'rgba(0,0,0,0)');
        rad.addColorStop(1, `rgba(0,0,0,${(vignette / 100) * 0.75})`);
        ctx.fillStyle = rad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      if (overlayText.trim()) {
        const fontPx = Math.max(22, Math.round(canvas.width * 0.055));
        ctx.font = `700 ${fontPx}px system-ui, -apple-system, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0,0,0,0.55)';
        ctx.shadowBlur = 12;
        ctx.fillStyle = overlayColor;
        const yPos =
          overlayPosition === 'top'
            ? canvas.height * 0.16
            : overlayPosition === 'center'
              ? canvas.height * 0.5
              : canvas.height * 0.84;
        ctx.fillText(overlayText.trim(), canvas.width / 2, yPos, canvas.width * 0.88);
      }
    };
    img.src = uploadedPreview;
  }, [
    tab,
    uploadedPreview,
    brightness,
    contrast,
    saturate,
    grayscale,
    sepia,
    vignette,
    overlayText,
    overlayPosition,
    overlayColor,
  ]);

  const downloadSvg = () => {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `buildsmart-graphic-${Date.now()}.svg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    appendMediaLog({
      id: `img-svg-${Date.now()}`,
      kind: 'image',
      title: `SVG Graphic: ${headline.slice(0, 36)}`,
      prompt: `${pattern} · ${palette.name}`,
      createdAt: new Date().toISOString(),
      model: 'Browser Vector SVG (Free)',
    });
    setStatusMessage('SVG graphic exported!');
  };

  const downloadGraphicAsPng = () => {
    const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const svgUrl = URL.createObjectURL(svgBlob);
    const img = new window.Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = dims.w;
      c.height = dims.h;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, dims.w, dims.h);
        const pngUrl = c.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = `buildsmart-graphic-${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        appendMediaLog({
          id: `img-png-${Date.now()}`,
          kind: 'image',
          title: `PNG Poster: ${headline.slice(0, 36)}`,
          prompt: `${pattern} · ${palette.name}`,
          createdAt: new Date().toISOString(),
          model: 'HTML5 Canvas PNG (Free)',
        });
        setStatusMessage('PNG image exported!');
      }
      URL.revokeObjectURL(svgUrl);
    };
    img.src = svgUrl;
  };

  const downloadCanvasPng = () => {
    if (!canvasRef.current) return;
    const url = canvasRef.current.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = `buildsmart-edited-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    appendMediaLog({
      id: `img-edit-${Date.now()}`,
      kind: 'image',
      title: `Edited Photo: ${overlayText || 'Canvas Filter'}`,
      prompt: `B:${brightness}% C:${contrast}% S:${saturate}%`,
      createdAt: new Date().toISOString(),
      model: 'HTML5 Canvas Editor (Free)',
    });
    setStatusMessage('Edited PNG exported!');
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-950/30 dark:text-emerald-200">
        <strong>100% Free Creative Image Studio:</strong> Design vector banners &amp; posters or
        apply real-time color grading and text overlays on your own photos directly in the browser
        using SVG &amp; HTML5 Canvas — zero paid APIs or Cloud Billing required.
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-[#0B1228]">
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-[#070C1D]">
            <button
              type="button"
              onClick={() => {
                setTab('graphic');
                setStatusMessage(null);
              }}
              className={`rounded-lg py-2 text-xs font-semibold cursor-pointer ${
                tab === 'graphic'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Graphic &amp; SVG Studio
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('canvas');
                setStatusMessage(null);
              }}
              className={`rounded-lg py-2 text-xs font-semibold cursor-pointer ${
                tab === 'canvas'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Photo Canvas Editor
            </button>
          </div>

          {tab === 'graphic' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Headline Text
                </label>
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="Enter banner title..."
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Subtitle / Tagline
                </label>
                <input
                  type="text"
                  value={subline}
                  onChange={(e) => setSubline(e.target.value)}
                  placeholder="Optional caption..."
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Vector Pattern
                  </label>
                  <select
                    value={pattern}
                    onChange={(e) => setPattern(e.target.value as PatternStyle)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
                  >
                    <option value="waves">Orbital Waves</option>
                    <option value="rings">Aura Rings</option>
                    <option value="grid">Geometric Grid</option>
                    <option value="prism">Prism Burst</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Aspect Ratio
                  </label>
                  <select
                    value={aspect}
                    onChange={(e) => setAspect(e.target.value as AspectId)}
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
                  >
                    <option value="16:9">16:9 Banner</option>
                    <option value="1:1">1:1 Square</option>
                    <option value="4:3">4:3 Classic</option>
                    <option value="9:16">9:16 Story</option>
                  </select>
                </div>
              </div>

              <div>
                <span className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                  <Palette className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>Color Palette</span>
                </span>
                <div className="mt-2 grid grid-cols-5 gap-2">
                  {(Object.keys(PALETTES) as PaletteId[]).map((pid) => {
                    const p = PALETTES[pid];
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => setPaletteId(pid)}
                        title={p.name}
                        className={`flex h-9 items-center justify-center rounded-xl border text-[10px] font-semibold cursor-pointer ${
                          paletteId === pid
                            ? 'ring-2 ring-indigo-500 border-white'
                            : 'border-slate-300 dark:border-slate-700'
                        }`}
                        style={{
                          background: `linear-gradient(135deg, ${p.bg1}, ${p.accent1})`,
                        }}
                      >
                        <span className="sr-only">{p.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={downloadPngSafe(downloadGraphicAsPng)}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export PNG</span>
                </button>
                <button
                  type="button"
                  onClick={downloadSvg}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#070C1D] dark:text-slate-100 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export SVG</span>
                </button>
              </div>
            </div>
          )}

          {tab === 'canvas' && (
            <div className="space-y-3.5">
              <div className="flex gap-2">
                <label className="flex flex-1 min-h-[76px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-center dark:border-slate-700 dark:bg-[#070C1D] cursor-pointer">
                  <Upload className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <span className="mt-1 text-xs font-semibold text-slate-800 dark:text-white">
                    {uploadedPreview ? 'Replace Photo' : 'Upload Photo'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e.target.files?.[0] || null)}
                    className="sr-only"
                  />
                </label>
                <button
                  type="button"
                  onClick={handleLoadStarterCanvas}
                  className="flex min-h-[76px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-3 text-center text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#070C1D] dark:text-slate-200 cursor-pointer"
                >
                  <Sliders className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <span className="mt-1">Starter Canvas</span>
                </button>
              </div>

              {[
                { label: 'Brightness', value: brightness, set: setBrightness, min: 40, max: 180 },
                { label: 'Contrast', value: contrast, set: setContrast, min: 40, max: 180 },
                { label: 'Saturation', value: saturate, set: setSaturate, min: 0, max: 200 },
                { label: 'Grayscale', value: grayscale, set: setGrayscale, min: 0, max: 100 },
                { label: 'Sepia', value: sepia, set: setSepia, min: 0, max: 100 },
                { label: 'Vignette', value: vignette, set: setVignette, min: 0, max: 100 },
              ].map((ctrl) => (
                <div key={ctrl.label}>
                  <div className="flex justify-between text-xs text-slate-700 dark:text-slate-300">
                    <span>{ctrl.label}</span>
                    <span className="tabular-nums">{ctrl.value}%</span>
                  </div>
                  <input
                    type="range"
                    min={ctrl.min}
                    max={ctrl.max}
                    value={ctrl.value}
                    onChange={(e) => ctrl.set(Number(e.target.value))}
                    className="mt-1 w-full accent-indigo-600"
                  />
                </div>
              ))}

              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={overlayText}
                  onChange={(e) => setOverlayText(e.target.value)}
                  placeholder="Text overlay..."
                  className="col-span-2 rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
                />
                <select
                  value={overlayPosition}
                  onChange={(e) => setOverlayPosition(e.target.value as 'top' | 'center' | 'bottom')}
                  className="rounded-xl border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
                >
                  <option value="top">Top</option>
                  <option value="center">Center</option>
                  <option value="bottom">Bottom</option>
                </select>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                <span>Overlay Text Color</span>
                <input
                  type="color"
                  value={overlayColor}
                  onChange={(e) => setOverlayColor(e.target.value)}
                  className="h-7 w-10 rounded border border-slate-300 bg-transparent cursor-pointer"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setBrightness(100);
                    setContrast(100);
                    setSaturate(100);
                    setGrayscale(0);
                    setSepia(0);
                    setVignette(20);
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  disabled={!uploadedPreview}
                  onClick={downloadCanvasPng}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-40 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export PNG</span>
                </button>
              </div>
            </div>
          )}

          {statusMessage && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-950/30 dark:text-emerald-200">
              {statusMessage}
            </div>
          )}
        </div>

        {/* Live Preview Panel */}
        <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-[#0B1228]">
          {tab === 'graphic' ? (
            <div className="w-full space-y-3 text-center">
              <div
                className="mx-auto overflow-hidden rounded-xl border border-slate-200 shadow-sm dark:border-slate-800"
                style={{ maxWidth: aspect === '9:16' ? '300px' : '100%' }}
                dangerouslySetInnerHTML={{ __html: svgMarkup }}
              />
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {dims.w} × {dims.h}px · {palette.name} ({pattern})
              </p>
            </div>
          ) : uploadedPreview ? (
            <canvas
              ref={canvasRef}
              className="max-h-[480px] max-w-full rounded-xl border border-slate-200 dark:border-slate-800"
            />
          ) : (
            <div className="text-center">
              <ImageIcon className="mx-auto h-10 w-10 text-slate-400" aria-hidden="true" />
              <h3 className="mt-3 font-display text-base font-bold text-slate-900 dark:text-white">
                Canvas Photo Editor
              </h3>
              <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                Upload an image or click &ldquo;Starter Canvas&rdquo; on the left to adjust brightness,
                contrast, filters, and text overlays in real time.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function downloadPngSafe(fn: () => void) {
  return () => fn();
}
