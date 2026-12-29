import { useEffect, useRef } from "react";

export interface ConvergenceFxController {
  setProgress: (p: number) => void;
}

interface SeedPt {
  u: number;
  v: number;
  size: number;
  phase: number;
  side: "blue" | "gold";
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

function drawBolt(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  segs: number,
  jitter: number,
  seed: number,
  color: "blue" | "gold",
  alpha: number,
  width: number
) {
  if (alpha <= 0.02) return;
  const rng = mulberry32(Math.floor(seed * 88811));
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const pts: { x: number; y: number }[] = [{ x: x1, y: y1 }];
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const off = (rng() - 0.5) * 2 * jitter * Math.sin(t * Math.PI);
    pts.push({ x: x1 + dx * t + nx * off, y: y1 + dy * t + ny * off });
  }
  pts.push({ x: x2, y: y2 });

  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0]!.x, pts[0]!.y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i]!.x, pts[i]!.y);
  };
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  trace();
  ctx.strokeStyle =
    color === "blue"
      ? `rgba(0, 93, 218, ${(alpha * 0.42).toFixed(3)})`
      : `rgba(215, 91, 0, ${(alpha * 0.42).toFixed(3)})`;
  ctx.lineWidth = width * 4.4;
  ctx.stroke();

  trace();
  ctx.strokeStyle =
    color === "blue"
      ? `rgba(0, 217, 255, ${(alpha * 0.88).toFixed(3)})`
      : `rgba(255, 185, 37, ${(alpha * 0.88).toFixed(3)})`;
  ctx.lineWidth = width * 1.9;
  ctx.stroke();

  trace();
  ctx.strokeStyle =
    color === "blue"
      ? `rgba(229, 250, 255, ${(alpha * 0.96).toFixed(3)})`
      : `rgba(255, 244, 207, ${(alpha * 0.96).toFixed(3)})`;
  ctx.lineWidth = width * 0.72;
  ctx.stroke();
}

/**
 * Deterministic scroll-scrubbed elemental FX canvas for THE CONVERGENCE (/team).
 * Left = Electric Blue Lightning (Ajay), Right = Golden Solar Fire Embers (Gokul).
 */
export function ConvergenceFxCanvas({
  controllerRef,
}: {
  controllerRef: React.MutableRefObject<ConvergenceFxController | null>;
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
    const isMobile = window.innerWidth < 768;
    const dprCap = q === "LITE" ? 1 : q === "BALANCED" ? 1.25 : 1.5;
    const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
    const maxPts = reduced ? 0 : q === "LITE" ? 20 : isMobile ? 42 : 100;

    const rng = mulberry32(20270314);
    const pool: SeedPt[] = Array.from({ length: maxPts }, (_, i) => ({
      u: rng(),
      v: rng(),
      size: 0.9 + rng() * 2.4,
      phase: rng() * Math.PI * 2,
      side: i % 2 === 0 ? "blue" : "gold",
    }));

    let width = 1;
    let height = 1;
    let lastP = -1;

    const resize = () => {
      const parent = canvas.parentElement;
      width = Math.max(1, parent?.clientWidth || window.innerWidth);
      height = Math.max(1, parent?.clientHeight || window.innerHeight);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    controllerRef.current = {
      setProgress: (p: number) => {
        if (Math.abs(p - lastP) < 0.0005 && (p === 0 || p === 1 || lastP === p)) return;
        lastP = p;
        ctx.clearRect(0, 0, width, height);
        if (reduced) return;

        ctx.save();
        ctx.globalCompositeOperation = "lighter";

        const cx = width * 0.5;
        const cy = height * 0.48;

        // Scene 02–03 (0.10 -> 0.34): Power awakening arcs at opposing cliff edges
        if (p >= 0.1 && p <= 0.35) {
          const intensity = Math.sin(((p - 0.1) / 0.25) * Math.PI);
          drawBolt(ctx, width * 0.14, height * 0.58, width * 0.25, height * 0.44, 6, 20, Math.floor(p * 80) / 80, "blue", intensity * 0.72, 1.8);
          drawBolt(ctx, width * 0.86, height * 0.58, width * 0.75, height * 0.44, 6, 20, Math.floor(p * 80) / 80 + 0.5, "gold", intensity * 0.72, 1.8);
        }

        // Scene 07 (0.68 -> 0.77): Brotherhood hand-clasp radial shockwave + dual bursts
        if (p >= 0.675 && p <= 0.78) {
          const lp = (p - 0.675) / 0.105;
          const r = (0.04 + lp * 0.42) * Math.min(width, height);
          const a = Math.max(0, (1 - lp) * 0.9);
          ctx.strokeStyle = `rgba(255, 241, 196, ${a.toFixed(3)})`;
          ctx.lineWidth = 3 * (1 - lp * 0.6);
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();

          drawBolt(ctx, cx, cy, cx - r * 1.15, cy - height * 0.08, 7, 26, Math.floor(p * 90) / 90, "blue", a * 0.88, 2.3);
          drawBolt(ctx, cx, cy, cx + r * 1.15, cy - height * 0.08, 7, 26, Math.floor(p * 90) / 90 + 0.3, "gold", a * 0.88, 2.3);
        }

        // Scene 09 (0.83 -> 0.93): Crossing energy strands forging the × symbol
        if (p >= 0.83 && p <= 0.93) {
          const lp = (p - 0.83) / 0.1;
          const fade = Math.sin(lp * Math.PI);
          drawBolt(ctx, width * 0.24, height * 0.5, cx, cy, 6, 14, Math.floor(p * 60) / 60, "blue", fade * 0.62, 1.6);
          drawBolt(ctx, width * 0.76, height * 0.5, cx, cy, 6, 14, Math.floor(p * 60) / 60 + 0.4, "gold", fade * 0.62, 1.6);
        }

        // Ambient elemental particles (blue sparks left, golden embers right)
        const fadeOut = p > 0.95 ? Math.max(0, 1 - (p - 0.95) / 0.05) : 1;
        for (let i = 0; i < pool.length; i++) {
          const pt = pool[i]!;
          const x =
            pt.side === "blue"
              ? width * (0.04 + pt.u * 0.42) + Math.sin(pt.phase + p * 12) * 16
              : width * (0.54 + pt.u * 0.42) + Math.cos(pt.phase + p * 12) * 16;
          const y = height * (0.1 + ((pt.v + (1 - p) * 0.4) % 0.8));
          const a = (0.28 + 0.42 * (Math.sin(pt.phase + p * 16) * 0.5 + 0.5)) * fadeOut;
          ctx.globalAlpha = Math.min(0.85, a);
          ctx.fillStyle = pt.side === "blue" ? "#00D9FF" : "#FFB925";
          ctx.beginPath();
          ctx.arc(x, y, pt.size, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      },
    };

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
      className="pointer-events-none absolute inset-0 z-[20] h-full w-full"
    />
  );
}
