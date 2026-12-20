import { useEffect, useRef } from "react";

export interface AsgardParticlesController {
  setProgress: (p: number) => void;
}

interface SeedParticle {
  seed: number;
  side: -1 | 1;
  u: number;
  v: number;
  size: number;
  speed: number;
  drift: number;
  phase: number;
  bright: boolean;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic, scroll-scrubbed golden dust & Odinforce spark system.
 * Reverses identically on upward scroll and uses zero DOM nodes per particle.
 */
export function AsgardParticlesCanvas({
  controllerRef,
}: {
  controllerRef: React.MutableRefObject<AsgardParticlesController | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced = Boolean(
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    );
    const q = document.documentElement.dataset.quality;
    const qScale = q === "REDUCED_MOTION" ? 0 : q === "LITE" ? 0.35 : q === "BALANCED" ? 0.65 : 1;
    const w0 = window.innerWidth;
    const baseMax = prefersReduced ? 0 : w0 >= 1440 ? 140 : w0 >= 1024 ? 95 : 42;
    const maxParticles = Math.round(baseMax * qScale);

    const rng = mulberry32(20270123);
    const pool: SeedParticle[] = Array.from({ length: maxParticles }, (_, i) => ({
      seed: rng(),
      side: i % 2 === 0 ? -1 : 1,
      u: rng(),
      v: rng(),
      size: 0.7 + rng() * 2.2,
      speed: 0.4 + rng() * 0.9,
      drift: (rng() - 0.5) * 2,
      phase: rng() * Math.PI * 2,
      bright: rng() < 0.28,
    }));

    const dprCap = q === "LITE" ? 1 : q === "BALANCED" ? 1.25 : 1.5;
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    let width = 1;
    let height = 1;
    let progress = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      width = Math.max(1, parent?.clientWidth || window.innerWidth);
      height = Math.max(1, parent?.clientHeight || window.innerHeight);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(progress);
    };

    const drawDot = (x: number, y: number, r: number, a: number, color: string) => {
      if (a <= 0.01) return;
      ctx.globalAlpha = Math.min(1, a);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };

    const draw = (p: number) => {
      ctx.clearRect(0, 0, width, height);
      if (prefersReduced || p <= 0.005) return;

      // Normalized reference points matching 16:9 viewport
      const domeTipX = width * 0.5;
      const domeTipY = height * 0.24; // pulled-back finial area
      const terraceY = height * 0.424;

      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      for (let i = 0; i < pool.length; i++) {
        const pt = pool[i]!;
        const col = pt.bright ? "#FFF9E8" : pt.seed < 0.14 ? "#87E7FF" : "#F4D17A";

        // Phase 01 (0..0.15): Sparks travel along left & right terrace edges
        if (p < 0.22) {
          const lp = Math.min(1, p / 0.15);
          const fadeOut = p > 0.15 ? 1 - (p - 0.15) / 0.07 : 1;
          const startX = pt.side < 0 ? width * 0.03 : width * 0.97;
          const endX = pt.side < 0 ? width * 0.382 : width * 0.618;
          const travel = Math.min(1, Math.max(0, lp * 1.15 - pt.u * 0.45));
          const x = startX + (endX - startX) * travel;
          const y = terraceY + Math.sin(pt.phase + lp * 12) * 8 - pt.v * lp * 22;
          drawDot(x, y, pt.size, travel * 0.78 * fadeOut, col);
          continue;
        }

        // Phase 02 (0.15..0.45): Golden dust gently falling from emerging IT'S / FEST
        if (p < 0.48) {
          const lp = (p - 0.15) / 0.3;
          const fadeOut = p > 0.43 ? 1 - (p - 0.43) / 0.05 : 1;
          const baseX =
            pt.side < 0
              ? width * (0.11 + pt.u * 0.22)
              : width * (0.67 + pt.u * 0.22);
          const riseY = terraceY - lp * height * 0.14;
          const fall = ((lp * pt.speed * 1.4 + pt.v) % 1) * height * 0.16;
          const x = baseX + Math.sin(pt.phase + lp * 8) * 14 * pt.drift;
          const y = riseY + fall;
          const alpha = (1 - fall / (height * 0.16)) * 0.72 * fadeOut;
          drawDot(x, y, pt.size, alpha, col);
          continue;
        }

        // Phase 03 (0.45..0.65): Particles converge toward the dome finial tip
        if (p < 0.66) {
          const lp = Math.min(1, Math.max(0, (p - 0.45) / 0.2));
          const startX =
            pt.side < 0
              ? width * (0.28 + pt.u * 0.14)
              : width * (0.58 + pt.u * 0.14);
          const startY = terraceY - pt.v * height * 0.08;
          const x = startX + (domeTipX - startX) * (lp * lp);
          const y = startY + (domeTipY - startY) * lp;
          drawDot(x, y, pt.size * (0.9 + lp * 0.3), 0.72 * (0.4 + lp * 0.6), col);
          continue;
        }

        // Phase 04 (0.65..0.82): Particles gather tightly into TCE zone above the dome
        if (p < 0.84) {
          const lp = Math.min(1, Math.max(0, (p - 0.65) / 0.17));
          const targetX = domeTipX + (pt.u - 0.5) * width * 0.22;
          const targetY = height * (0.09 + pt.v * 0.09);
          const burstX = domeTipX + Math.cos(pt.phase) * width * 0.08 * (1 - lp);
          const burstY = domeTipY - pt.seed * height * 0.18 * lp;
          const x = burstX + (targetX - burstX) * lp;
          const y = burstY + (targetY - burstY) * lp;
          const alpha = lp < 0.8 ? 0.82 : 0.82 * (1 - (lp - 0.8) / 0.2);
          drawDot(x, y, pt.size, alpha, col);
          continue;
        }

        // Phase 05 (0.82..1.0): Subtle residual golden embers dispersing softly
        const lp = Math.min(1, Math.max(0, (p - 0.82) / 0.18));
        const x = width * (0.12 + pt.u * 0.76) + Math.sin(pt.phase + lp * 5) * 18 * pt.drift;
        const y = height * (0.06 + pt.v * 0.22) - lp * height * 0.05 * pt.speed;
        const alpha = (1 - lp * 0.72) * 0.38;
        drawDot(x, y, pt.size * 0.85, alpha, col);
      }

      ctx.restore();
    };

    controllerRef.current = {
      setProgress: (p: number) => {
        const next = Math.max(0, Math.min(1, p));
        if (Math.abs(next - progress) < 0.0005 && (next === 0 || next === 1 || progress === next)) {
          return;
        }
        progress = next;
        draw(progress);
      },
    };

    resize();
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      controllerRef.current = null;
    };
  }, [controllerRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[18] h-full w-full"
    />
  );
}
