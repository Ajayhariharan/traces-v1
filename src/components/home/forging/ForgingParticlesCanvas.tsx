import { useEffect, useRef } from "react";

export interface ForgingParticlesController {
  setProgress: (p: number) => void;
}

interface SeedPt {
  u: number;
  v: number;
  size: number;
  drift: number;
  phase: number;
  blue: boolean;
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
 * Deterministic, scroll-scrubbed golden dust & transformation frontier sparks
 * for THE FORGING OF TCE. Reverses identically on upward scroll.
 */
export function ForgingParticlesCanvas({
  controllerRef,
}: {
  controllerRef: React.MutableRefObject<ForgingParticlesController | null>;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const q = document.documentElement.dataset.quality;
    const reduced =
      q === "REDUCED_MOTION" ||
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    const w0 = window.innerWidth;
    const isMobile = w0 < 768;
    const maxPts = reduced ? 0 : isMobile ? 16 : q === "LITE" ? 20 : q === "BALANCED" ? 45 : w0 >= 1440 ? 95 : 65;

    const rng = mulberry32(20270519);
    const pool: SeedPt[] = Array.from({ length: maxPts }, () => ({
      u: rng(),
      v: rng(),
      size: 0.8 + rng() * 2.1,
      drift: (rng() - 0.5) * 2,
      phase: rng() * Math.PI * 2,
      blue: rng() < 0.14,
    }));

    const dprCap = q === "LITE" ? 1 : q === "BALANCED" ? 1.25 : 1.5;
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    let width = 1;
    let height = 1;
    let progress = -1;

    const resize = () => {
      const parent = canvas.parentElement;
      width = Math.max(1, parent?.clientWidth || window.innerWidth);
      height = Math.max(1, parent?.clientHeight || window.innerHeight);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (progress >= 0) draw(progress);
    };

    const draw = (p: number) => {
      ctx.clearRect(0, 0, width, height);
      if (reduced || p <= 0.01 || p >= 0.99) return;

      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      for (let i = 0; i < pool.length; i++) {
        const pt = pool[i]!;
        const col = pt.blue ? "#82DEFF" : pt.u < 0.35 ? "#FFF2C8" : "#FFD978";

        if (p < 0.65) {
          // Subtle golden sparks rising from foundation & drawing zone
          const lp = p / 0.65;
          const x = width * (0.06 + pt.u * 0.88) + Math.sin(pt.phase + lp * 6) * 12 * pt.drift;
          const baseY = height * (0.78 - lp * 0.52 * pt.v);
          const alpha = 0.28 + 0.42 * Math.sin(pt.phase + lp * 10) * 0.5 + 0.2;
          ctx.globalAlpha = Math.max(0.08, Math.min(0.75, alpha * (p < 0.1 ? p / 0.1 : 1)));
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(x, baseY, pt.size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Concentrated golden energy sparks trailing the right->left transformation frontier
          const tp = Math.min(1, Math.max(0, (p - 0.65) / 0.25));
          const fadeOut = p > 0.9 ? Math.max(0, 1 - (p - 0.9) / 0.09) : 1;
          const frontierX = width * (1 - tp);
          const spread = (pt.u - 0.35) * width * 0.11;
          const x = frontierX + spread + Math.sin(pt.phase + tp * 14) * 10 * pt.drift;
          const y = height * (0.12 + pt.v * 0.72);
          const distFade = Math.max(0.15, 1 - Math.abs(spread) / (width * 0.08));
          ctx.globalAlpha = Math.min(0.92, distFade * 0.85 * fadeOut);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(x, y, pt.size * 1.15, 0, Math.PI * 2);
          ctx.fill();
        }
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
      className="pointer-events-none absolute inset-0 z-[19] h-full w-full"
    />
  );
}
