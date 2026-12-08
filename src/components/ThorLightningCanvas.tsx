import { useEffect, useRef } from 'react';

export function ThorLightningCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = canvas.offsetWidth);
    let height = (canvas.height = canvas.offsetHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.offsetWidth;
      height = canvas.height = canvas.offsetHeight;
    };

    window.addEventListener('resize', handleResize);

    interface Bolt {
      x: number;
      y: number;
      points: { x: number; y: number }[];
      alpha: number;
      color: string;
      life: number;
    }

    let bolts: Bolt[] = [];

    const createBolt = (startX?: number, startY?: number) => {
      const x = startX ?? Math.random() * width;
      const y = startY ?? 0;
      const targetY = height * (0.5 + Math.random() * 0.5);
      const points: { x: number; y: number }[] = [{ x, y }];

      let currX = x;
      let currY = y;

      while (currY < targetY) {
        currX += (Math.random() - 0.5) * 70;
        currY += Math.random() * 35 + 10;
        points.push({ x: currX, y: currY });
      }

      bolts.push({
        x,
        y,
        points,
        alpha: 1,
        color: Math.random() > 0.15 ? '#FFE600' : '#FF073A', // Vibrant yellow lightning with occasional laser crimson flash
        life: 1.0,
      });
    };

    // Strike frequently (every second / multiple times)
    let frameCount = 0;

    const render = () => {
      frameCount++;
      ctx.clearRect(0, 0, width, height);

      // Strike lightning every ~30-45 frames (approx. every second co-firing strongly)
      if (frameCount % 35 === 0) {
        createBolt();
        if (Math.random() > 0.5) {
          createBolt();
        }
      }

      // Draw and update bolts
      bolts.forEach((bolt) => {
        bolt.life -= 0.035;
        bolt.alpha = Math.max(0, bolt.life);

        if (bolt.points.length > 1) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(bolt.points[0].x, bolt.points[0].y);
          for (let i = 1; i < bolt.points.length; i++) {
            ctx.lineTo(bolt.points[i].x, bolt.points[i].y);
          }
          ctx.strokeStyle = bolt.color;
          ctx.lineWidth = 3.8;
          ctx.shadowBlur = 28;
          ctx.shadowColor = bolt.color;
          ctx.globalAlpha = bolt.alpha;
          ctx.stroke();
          ctx.restore();
        }
      });

      bolts = bolts.filter((b) => b.life > 0);

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    const handleClick = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;
      createBolt(clickX, clickY);
      createBolt(clickX + (Math.random() - 0.5) * 40, clickY);
    };

    canvas.addEventListener('click', handleClick);

    return () => {
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('click', handleClick);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
      {/* Thor cinematic epic background image */}
      <div
        className="absolute inset-0 bg-cover bg-center opacity-35 mix-blend-luminosity filter contrast-125"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1920&q=80')`,
        }}
      />
      {/* Obsidian black overlay with laser crimson red & chrome silver split lighting */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#020204]/90 via-[#020204]/70 to-[#020204]" />
      <div className="absolute top-0 left-1/4 h-96 w-96 rounded-full bg-[#FF073A]/20 blur-[120px]" />
      <div className="absolute bottom-0 right-1/4 h-96 w-96 rounded-full bg-[#0088FF]/15 blur-[120px]" />

      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full pointer-events-auto cursor-crosshair z-10"
        title="Click anywhere to summon Thor's yellow lightning thunder strike!"
      />
    </div>
  );
}
