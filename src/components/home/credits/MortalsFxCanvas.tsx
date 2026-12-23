import { useEffect, useRef } from "react";

export interface MortalsFxController {
  setProgress: (
    p: number,
    anchors?: {
      hammerX: number;
      hammerY: number;
      axeX: number;
      axeY: number;
      ajayX: number;
      ajayY: number;
      gokulX: number;
      gokulY: number;
    }
  ) => void;
}

interface SeedParticle {
  u: number;
  v: number;
  size: number;
  phase: number;
  isBlue: boolean;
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

function drawFractalBolt(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  segments: number,
  jitter: number,
  seed: number,
  color: "blue" | "gold",
  alpha: number,
  width: number
) {
  if (alpha <= 0.02) return;
  const rng = mulberry32(Math.floor(seed * 99991));
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  const pts: { x: number; y: number }[] = [{ x: x1, y: y1 }];
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const env = Math.sin(t * Math.PI);
    const off = (rng() - 0.5) * 2 * jitter * env;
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
      ? `rgba(21, 155, 255, ${(alpha * 0.36).toFixed(3)})`
      : `rgba(245, 190, 84, ${(alpha * 0.36).toFixed(3)})`;
  ctx.lineWidth = width * 4.5;
  ctx.stroke();

  trace();
  ctx.strokeStyle =
    color === "blue"
      ? `rgba(72, 200, 255, ${(alpha * 0.85).toFixed(3)})`
      : `rgba(255, 217, 120, ${(alpha * 0.85).toFixed(3)})`;
  ctx.lineWidth = width * 1.9;
  ctx.stroke();

  trace();
  ctx.strokeStyle =
    color === "blue"
      ? `rgba(241, 252, 255, ${(alpha * 0.96).toFixed(3)})`
      : `rgba(255, 247, 221, ${(alpha * 0.96).toFixed(3)})`;
  ctx.lineWidth = width * 0.75;
  ctx.stroke();
}

/**
 * Dual-identity procedural lightning & particle canvas for THE MORTALS BEHIND THE MYTH.
 * - Left:  Electric-blue bolts from the animated Hammer head -> Ajay's portrait
 * - Right: Odinforce golden bolts from the animated Battle Axe blade -> Gokul's portrait
 * 100% deterministic from scroll progress so reverse scrolling is pixel-consistent.
 */
export function MortalsFxCanvas({
  controllerRef,
}: {
  controllerRef: React.MutableRefObject<MortalsFxController | null>;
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
    const maxPts = reduced ? 0 : q === "LITE" ? 24 : isMobile ? 48 : 110;

    const rng = mulberry32(20270999);
    const pool: SeedParticle[] = Array.from({ length: maxPts }, (_, i) => ({
      u: rng(),
      v: rng(),
      size: 0.8 + rng() * 2.1,
      phase: rng() * Math.PI * 2,
      isBlue: i % 2 === 0,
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
      setProgress: (p, anchors) => {
        if (Math.abs(p - lastP) < 0.0005 && (p === 0 || p === 1 || lastP === p)) return;
        lastP = p;
        ctx.clearRect(0, 0, width, height);
        if (reduced || p <= 0.18) return;

        const hx = anchors?.hammerX ?? width * 0.42;
        const hy = anchors?.hammerY ?? height * 0.48;
        const ax = anchors?.axeX ?? width * 0.58;
        const ay = anchors?.axeY ?? height * 0.48;
        const ajayX = anchors?.ajayX ?? width * 0.2;
        const ajayY = anchors?.ajayY ?? height * 0.5;
        const gokulX = anchors?.gokulX ?? width * 0.8;
        const gokulY = anchors?.gokulY ?? height * 0.5;

        ctx.save();
        ctx.globalCompositeOperation = "lighter";

        // Phase 03 (0.25 -> 0.29): Intersecting blue & gold sparks behind "AJAY x GOKUL"
        if (p >= 0.24 && p <= 0.305) {
          const lp = (p - 0.24) / 0.065;
          const fade = Math.sin(lp * Math.PI);
          drawFractalBolt(ctx, width * 0.34, height * 0.42, width * 0.5, height * 0.5, 6, 16, p * 41, "blue", fade * 0.8, 1.8);
          drawFractalBolt(ctx, width * 0.66, height * 0.42, width * 0.5, height * 0.5, 6, 16, p * 53, "gold", fade * 0.8, 1.8);
        }

        // Phase 05 (0.42 -> 0.49): Impact shockwave ring at guardian landing spot
        if (p >= 0.42 && p <= 0.495) {
          const lp = (p - 0.42) / 0.075;
          const rX = (0.04 + lp * 0.34) * width;
          const rY = rX * 0.16;
          const a = (1 - lp) * 0.85;
          ctx.strokeStyle = `rgba(138, 231, 255, ${(a * 0.7).toFixed(3)})`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(width * 0.5, height * 0.82, rX, rY, 0, Math.PI * 0.5, Math.PI * 1.5);
          ctx.stroke();

          ctx.strokeStyle = `rgba(255, 217, 120, ${(a * 0.7).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(width * 0.5, height * 0.82, rX, rY, 0, -Math.PI * 0.5, Math.PI * 0.5);
          ctx.stroke();
        }

        // Phase 06 (0.55 -> 0.67): Blue lightning bolt from HAMMER -> AJAY silhouette
        if (p >= 0.54 && p <= 0.68) {
          const lp = (p - 0.54) / 0.14;
          const alpha = lp < 0.25 ? lp / 0.25 : lp > 0.75 ? (1 - lp) / 0.25 : 1;
          drawFractalBolt(ctx, hx, hy, ajayX, ajayY, 8, 28, Math.floor(p * 120) / 120, "blue", alpha * 0.92, 2.4);
          drawFractalBolt(ctx, hx, hy, ajayX + width * 0.03, ajayY - height * 0.08, 6, 20, Math.floor(p * 95) / 95, "blue", alpha * 0.58, 1.3);
        }

        // Phase 07 (0.73 -> 0.85): Golden lightning bolt from BATTLE AXE -> GOKUL silhouette
        if (p >= 0.72 && p <= 0.86) {
          const lp = (p - 0.72) / 0.14;
          const alpha = lp < 0.25 ? lp / 0.25 : lp > 0.75 ? (1 - lp) / 0.25 : 1;
          drawFractalBolt(ctx, ax, ay, gokulX, gokulY, 8, 28, Math.floor(p * 120) / 120 + 0.3, "gold", alpha * 0.92, 2.4);
          drawFractalBolt(ctx, ax, ay, gokulX - width * 0.03, gokulY - height * 0.08, 6, 20, Math.floor(p * 95) / 95 + 0.7, "gold", alpha * 0.58, 1.3);
        }

        // Ambient & reveal dual-identity particles (blue left, gold right)
        const envAlpha = p > 0.35 ? Math.min(1, (p - 0.35) / 0.15) : 0;
        if (envAlpha > 0.01) {
          for (let i = 0; i < pool.length; i++) {
            const pt = pool[i]!;
            const x = pt.isBlue
              ? width * (0.04 + pt.u * 0.42) + Math.sin(pt.phase + p * 12) * 14
              : width * (0.54 + pt.u * 0.42) + Math.cos(pt.phase + p * 12) * 14;
            const y = height * (0.14 + ((pt.v + (1 - p) * 0.35) % 0.76));
            const a = envAlpha * (0.28 + 0.42 * (Math.sin(pt.phase + p * 16) * 0.5 + 0.5));
            ctx.globalAlpha = Math.min(0.85, a);
            ctx.fillStyle = pt.isBlue ? "#65D8FF" : "#FFCC62";
            ctx.beginPath();
            ctx.arc(x, y, pt.size, 0, Math.PI * 2);
            ctx.fill();
          }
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
      className="pointer-events-none absolute inset-0 z-[18] h-full w-full"
    />
  );
}
