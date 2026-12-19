import { useEffect, useRef } from "react";

interface Streak {
  angle: number;
  dist: number;
  speed: number;
  length: number;
  color: string;
  width: number;
}

const BIFROST_COLORS = [
  "#00E5FF",
  "#2563EB",
  "#8B5CF6",
  "#EC4899",
  "#34D399",
  "#FFD166",
  "#F0FDFF",
];

/**
 * Lightweight 60fps perspective Bifrost energy tunnel using a single temporary 2D canvas.
 * Fully cleans up RAF callbacks and listeners on unmount.
 */
export function BifrostTunnel() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const isMobile = window.innerWidth < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let width = Math.max(1, window.innerWidth);
    let height = Math.max(1, window.innerHeight);

    const resize = () => {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const maxR = Math.hypot(width, height) * 0.65;
    const count = isMobile ? 90 : 170;

    const streaks: Streak[] = Array.from({ length: count }, () => ({
      angle: Math.random() * Math.PI * 2,
      dist: Math.random() * maxR * 0.85,
      speed: 220 + Math.random() * 520,
      length: 45 + Math.random() * 110,
      color: BIFROST_COLORS[Math.floor(Math.random() * BIFROST_COLORS.length)]!,
      width: 1.4 + Math.random() * 2.8,
    }));

    let rafId: number | null = null;
    let lastTime = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const cx = width * 0.5;
      const cy = height * 0.5;

      // Subtle trail fade for continuous rushing tunnel feel
      ctx.fillStyle = "rgba(7, 3, 17, 0.28)";
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      for (const s of streaks) {
        const prevDist = s.dist;
        s.dist += s.speed * dt * (1 + s.dist / (maxR * 0.55));
        s.angle += 0.16 * dt;

        if (prevDist > maxR) {
          s.dist = 8 + Math.random() * 28;
          s.angle = Math.random() * Math.PI * 2;
          continue;
        }

        const tail = Math.max(4, prevDist - s.length * (s.dist / maxR));
        const x1 = cx + Math.cos(s.angle) * tail;
        const y1 = cy + Math.sin(s.angle) * tail;
        const x2 = cx + Math.cos(s.angle) * s.dist;
        const y2 = cy + Math.sin(s.angle) * s.dist;

        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.width * (0.4 + s.dist / maxR);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      // Bright expanding Bifrost destination portal core
      const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(width, height) * 0.24);
      core.addColorStop(0, "rgba(240, 253, 255, 0.92)");
      core.addColorStop(0.28, "rgba(255, 209, 102, 0.52)");
      core.addColorStop(0.62, "rgba(0, 229, 255, 0.2)");
      core.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(width, height) * 0.24, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    window.addEventListener("resize", resize);

    return () => {
      window.removeEventListener("resize", resize);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[61] h-full w-full"
    />
  );
}
