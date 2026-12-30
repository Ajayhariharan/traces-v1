import { useEffect, useRef } from "react";

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  swayPhase: number;
  swayAmp: number;
  swayFreq: number;
  twinklePhase: number;
  twinkleFreq: number;
  color: "pink" | "cyan" | "gold" | "white";
  kind: "ember" | "star";
  isSide: boolean;
}

const COLOR_MAP: Record<Spark["color"], { core: string; glow: string }> = {
  pink: { core: "255, 224, 240", glow: "255, 86, 166" },
  cyan: { core: "224, 249, 255", glow: "96, 205, 255" },
  gold: { core: "255, 244, 214", glow: "255, 166, 102" },
  white: { core: "255, 250, 255", glow: "212, 168, 255" },
};

function pickColor(isSide: boolean): Spark["color"] {
  const r = Math.random();
  if (isSide) {
    if (r < 0.45) return "pink";
    if (r < 0.72) return "gold";
    if (r < 0.9) return "cyan";
    return "white";
  }
  if (r < 0.42) return "pink";
  if (r < 0.70) return "cyan";
  if (r < 0.88) return "gold";
  return "white";
}

function spawnSpark(prewarm = false): Spark {
  // ~70% rise from the flat altar top; ~30% drift around the carved stone flanks
  const isSide = Math.random() < 0.3;
  const kind: Spark["kind"] = !isSide && Math.random() < 0.18 ? "star" : "ember";

  const x = isSide
    ? 0.22 + Math.random() * 0.56
    : 0.35 + Math.random() * 0.31; // altar top slab: nx ~0.344..0.659
  const y = isSide
    ? 0.59 + Math.random() * 0.28
    : 0.51 + Math.random() * 0.08; // altar top rim: ny ~0.53..0.58

  const maxLife = kind === "star" ? 1.4 + Math.random() * 1.4 : 2.1 + Math.random() * 2.3;
  const life = prewarm ? Math.random() * maxLife : 0;

  // Gently curve upward in a subtle swirling plume above the stone
  const centerBias = (0.503 - x) * (isSide ? 0.01 : 0.035);
  return {
    x,
    y,
    vx: centerBias + (Math.random() - 0.5) * 0.025,
    vy: kind === "star"
      ? -(0.025 + Math.random() * 0.05)
      : -(0.055 + Math.random() * 0.085),
    size: kind === "star"
      ? 2.2 + Math.random() * 2.4
      : 1.1 + Math.random() * 2.1,
    life,
    maxLife,
    swayPhase: Math.random() * Math.PI * 2,
    swayAmp: isSide ? 0.015 + Math.random() * 0.02 : 0.022 + Math.random() * 0.032,
    swayFreq: 1.1 + Math.random() * 1.3,
    twinklePhase: Math.random() * Math.PI * 2,
    twinkleFreq: 4.5 + Math.random() * 5.5,
    color: pickColor(isSide),
    kind,
    isSide,
  };
}

/**
 * Realistic rising magical sparkles & embers anchored directly above the stone altar top
 * inside the locked 16:9 hero stage.
 */
export function StoneSparkles() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 1;
    let height = 1;
    let dpr = 1;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const q = document.documentElement.dataset.quality;
      dpr = Math.min(window.devicePixelRatio || 1, q === "LITE" ? 1 : 1.25);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const q = document.documentElement.dataset.quality;
    const sparkCount = q === "LITE" ? 22 : q === "BALANCED" ? 36 : 52;
    const sparks: Spark[] = Array.from({ length: sparkCount }, () => spawnSpark(true));
    const startTime = performance.now();
    let prevTime = startTime;
    let rafId = 0;

    const drawFourPointStar = (cx: number, cy: number, r: number) => {
      const inner = r * 0.22;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? r : inner;
        const px = cx + Math.cos(ang) * rad;
        const py = cy + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    };

    const tick = (now: number) => {
      if (document.hidden) {
        prevTime = now;
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) * 0.001));
      prevTime = now;
      const elapsedSec = (now - startTime) * 0.001;

      // Fade in smoothly right as the stone altar finishes rising (0.75s -> 1.45s)
      const masterFade = Math.max(0, Math.min(1, (elapsedSec - 0.75) / 0.7));

      ctx.clearRect(0, 0, width, height);

      if (masterFade > 0.005) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";

        // Soft pulsing energy bloom right over the flat altar surface
        const pulse = 0.86 + Math.sin(elapsedSec * 2.1) * 0.14;
        const bloomX = width * 0.503;
        const bloomY = height * 0.49;
        const bloomR = width * 0.26;
        const bloom = ctx.createRadialGradient(bloomX, bloomY, 0, bloomX, bloomY, bloomR);
        bloom.addColorStop(0, `rgba(255, 118, 184, ${(0.18 * pulse * masterFade).toFixed(3)})`);
        bloom.addColorStop(0.45, `rgba(116, 178, 255, ${(0.10 * pulse * masterFade).toFixed(3)})`);
        bloom.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = bloom;
        ctx.beginPath();
        ctx.arc(bloomX, bloomY, bloomR, 0, Math.PI * 2);
        ctx.fill();

        const scaleUnit = width / 430; // normalize particle size across viewport sizes

        for (let i = 0; i < sparks.length; i++) {
          let s = sparks[i]!;
          s.life += dt;
          if (s.life >= s.maxLife || s.y < 0.04) {
            sparks[i] = spawnSpark(false);
            s = sparks[i]!;
          }

          const progress = s.life / s.maxLife;
          const swayVel = Math.cos(elapsedSec * s.swayFreq + s.swayPhase) * s.swayAmp;
          const vxTotal = s.vx + swayVel;
          s.x += vxTotal * dt;
          s.y += s.vy * dt;

          // Fade in quickly, glide bright, dissolve gently upward
          const fadeIn = Math.min(1, progress / 0.14);
          const fadeOut = Math.pow(Math.max(0, 1 - progress), 1.35);
          const twinkle = 0.55 + 0.45 * Math.sin(elapsedSec * s.twinkleFreq + s.twinklePhase);
          const alpha = fadeIn * fadeOut * twinkle * masterFade;
          if (alpha < 0.01) continue;

          const px = s.x * width;
          const py = s.y * height;
          const r = Math.max(0.7, s.size * scaleUnit);
          const pal = COLOR_MAP[s.color];

          // Soft halo
          const haloR = s.kind === "star" ? r * 3.8 : r * 3.2;
          const halo = ctx.createRadialGradient(px, py, 0, px, py, haloR);
          halo.addColorStop(0, `rgba(${pal.glow}, ${(alpha * 0.65).toFixed(3)})`);
          halo.addColorStop(0.5, `rgba(${pal.glow}, ${(alpha * 0.18).toFixed(3)})`);
          halo.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(px, py, haloR, 0, Math.PI * 2);
          ctx.fill();

          if (s.kind === "star") {
            ctx.fillStyle = `rgba(${pal.core}, ${(alpha * 0.95).toFixed(3)})`;
            drawFourPointStar(px, py, r * 1.45 * (0.75 + 0.25 * twinkle));
          } else {
            // Velocity-aligned glowing ember streak
            const angle = Math.atan2(s.vy * height, vxTotal * width);
            const stretch = Math.min(2.6, Math.max(1.25, Math.hypot(vxTotal * width, s.vy * height) * 0.04));
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(angle);
            ctx.fillStyle = `rgba(${pal.core}, ${(alpha * 0.95).toFixed(3)})`;
            ctx.beginPath();
            ctx.ellipse(0, 0, r * stretch * 0.72, r * 0.56, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        left: "34%",
        top: "28%",
        width: "32%",
        height: "62%",
      }}
      className="pointer-events-none absolute z-[27] select-none"
    />
  );
}
