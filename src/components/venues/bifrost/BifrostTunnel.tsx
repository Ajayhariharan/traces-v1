import { useEffect, useRef } from "react";

interface Ember {
  angle: number;
  dist: number;
  speed: number;
  size: number;
  alpha: number;
  hue: number;
}

interface PrismBand {
  offset: number;
  width: number;
  hue: number;
  speed: number;
  alpha: number;
}

/**
 * Atmospheric, volumetric Bifrost rainbow portal rendered on a single 2D canvas.
 * Styled to match the moody, cinematic depth of the TRACES’27 welcome scene.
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

    const maxR = Math.hypot(width, height) * 0.62;

    // Soft prismatic Bifrost spectral rays (emerald, jade, cyan, indigo, violet, gold)
    const bandHues = [155, 178, 198, 224, 265, 315, 42];
    const bands: PrismBand[] = Array.from({ length: isMobile ? 16 : 28 }, (_, i) => ({
      offset: (i / (isMobile ? 16 : 28)) * Math.PI * 2,
      width: 0.08 + Math.random() * 0.14,
      hue: bandHues[i % bandHues.length]!,
      speed: (Math.random() < 0.5 ? 1 : -1) * (0.14 + Math.random() * 0.22),
      alpha: 0.08 + Math.random() * 0.12,
    }));

    // Fine drifting cosmic embers & stardust
    const embers: Ember[] = Array.from({ length: isMobile ? 60 : 120 }, () => ({
      angle: Math.random() * Math.PI * 2,
      dist: 24 + Math.random() * maxR,
      speed: 140 + Math.random() * 340,
      size: 0.9 + Math.random() * 2.1,
      alpha: 0.35 + Math.random() * 0.55,
      hue: bandHues[Math.floor(Math.random() * bandHues.length)]!,
    }));

    let rafId: number | null = null;
    let lastTime = performance.now();
    let elapsed = 0;

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const cx = width * 0.5;
      const cy = height * 0.5;
      const minDim = Math.min(width, height);

      // Deep night-sky base matching welcome page
      const bg = ctx.createRadialGradient(cx, cy, minDim * 0.04, cx, cy, maxR);
      bg.addColorStop(0, "rgba(18, 38, 46, 0.92)");
      bg.addColorStop(0.45, "rgba(8, 12, 26, 0.94)");
      bg.addColorStop(1, "rgba(4, 6, 14, 0.98)");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.globalCompositeOperation = "screen";

      // Soft volumetric prismatic Bifrost light wedges
      for (const b of bands) {
        b.offset += b.speed * dt;
        const a0 = b.offset;
        const a1 = b.offset + b.width;
        const grad = ctx.createRadialGradient(cx, cy, minDim * 0.06, cx, cy, maxR * 1.05);
        grad.addColorStop(0, `hsla(${b.hue}, 88%, 74%, ${(b.alpha * 1.8).toFixed(3)})`);
        grad.addColorStop(0.32, `hsla(${b.hue}, 82%, 58%, ${b.alpha.toFixed(3)})`);
        grad.addColorStop(0.7, `hsla(${b.hue}, 70%, 42%, ${(b.alpha * 0.35).toFixed(3)})`);
        grad.addColorStop(1, `hsla(${b.hue}, 60%, 20%, 0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, maxR * 1.05, a0, a1);
        ctx.closePath();
        ctx.fill();
      }

      // Soft pulsing Bifrost concentric atmosphere rings
      for (let r = 0; r < 3; r++) {
        const phase = (elapsed * 0.55 + r * 0.33) % 1;
        const radius = minDim * (0.09 + phase * 0.58);
        const ringAlpha = (1 - phase) * 0.24;
        ctx.strokeStyle =
          r % 2 === 0
            ? `rgba(110, 231, 183, ${ringAlpha.toFixed(3)})`
            : `rgba(125, 211, 252, ${ringAlpha.toFixed(3)})`;
        ctx.lineWidth = 2.5 + (1 - phase) * 8;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Fine rushing stardust & embers
      for (const e of embers) {
        const prev = e.dist;
        e.dist += e.speed * dt * (0.45 + e.dist / (maxR * 0.65));
        e.angle += 0.08 * dt;
        if (prev > maxR) {
          e.dist = 18 + Math.random() * 40;
          e.angle = Math.random() * Math.PI * 2;
          continue;
        }
        const scale = Math.min(1, e.dist / (maxR * 0.3));
        const x1 = cx + Math.cos(e.angle) * (prev - 18 * scale);
        const y1 = cy + Math.sin(e.angle) * (prev - 18 * scale);
        const x2 = cx + Math.cos(e.angle) * e.dist;
        const y2 = cy + Math.sin(e.angle) * e.dist;

        ctx.strokeStyle = `hsla(${e.hue}, 90%, 82%, ${(e.alpha * scale).toFixed(3)})`;
        ctx.lineWidth = e.size * (0.6 + 0.6 * scale);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      // Smooth cinematic portal horizon glow
      const coreR = minDim * (0.28 + Math.sin(elapsed * 2.2) * 0.015);
      const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreR);
      core.addColorStop(0, "rgba(240, 253, 255, 0.88)");
      core.addColorStop(0.24, "rgba(167, 243, 208, 0.45)");
      core.addColorStop(0.52, "rgba(56, 189, 248, 0.22)");
      core.addColorStop(0.78, "rgba(167, 139, 250, 0.09)");
      core.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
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
