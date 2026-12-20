import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  twinklePhase: number;
  twinkleSpeed: number;
  color: string;
}

/**
 * Lightweight single-canvas cosmic starfield & drifting Odinforce particles.
 * Respects prefers-reduced-motion and pauses when tab is hidden.
 */
export function CosmicParticles({ accentColor }: { accentColor: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const accentRef = useRef(accentColor);
  accentRef.current = accentColor;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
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

    const starCount = isMobile ? 55 : 110;
    const moteCount = isMobile ? 16 : 34;

    const stars: Particle[] = Array.from({ length: starCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.6 + Math.random() * 1.4,
      vx: 0,
      vy: 0,
      alpha: 0.25 + Math.random() * 0.65,
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.6 + Math.random() * 1.8,
      color: Math.random() < 0.72 ? "#E8FAFF" : Math.random() < 0.5 ? "#FFD166" : "#C084FC",
    }));

    const motes: Particle[] = Array.from({ length: moteCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.1 + Math.random() * 2.1,
      vx: (Math.random() - 0.5) * 0.28,
      vy: -0.18 - Math.random() * 0.42,
      alpha: 0.25 + Math.random() * 0.45,
      twinklePhase: Math.random() * Math.PI * 2,
      twinkleSpeed: 1.2 + Math.random() * 2.2,
      color: Math.random() < 0.55 ? "#FFD166" : "#00CFFF",
    }));

    let rafId: number | null = null;
    let lastTime = performance.now();

    const draw = (now: number) => {
      if (document.hidden) {
        rafId = window.requestAnimationFrame(draw);
        return;
      }

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      // Distant twinkling stars
      for (const s of stars) {
        s.twinklePhase += s.twinkleSpeed * dt;
        const a = reducedMotion ? s.alpha * 0.7 : s.alpha * (0.65 + 0.35 * Math.sin(s.twinklePhase));
        ctx.globalAlpha = a;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Floating glowing energy motes
      for (const m of motes) {
        if (!reducedMotion) {
          m.x += m.vx * (dt * 60);
          m.y += m.vy * (dt * 60);
          if (m.y < -10) {
            m.y = height + 10;
            m.x = Math.random() * width;
          }
          if (m.x < -10) m.x = width + 10;
          if (m.x > width + 10) m.x = -10;
        }
        m.twinklePhase += m.twinkleSpeed * dt;
        const a = reducedMotion ? m.alpha * 0.5 : m.alpha * (0.55 + 0.45 * Math.sin(m.twinklePhase));
        ctx.globalAlpha = a;
        ctx.fillStyle = Math.random() < 0.002 ? accentRef.current : m.color;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    draw(performance.now());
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
      className="pointer-events-none fixed inset-0 z-[1]"
    />
  );
}
