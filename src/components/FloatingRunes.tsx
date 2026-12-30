import { useEffect, useRef } from "react";

const RUNES = [
  "ᚠ",
  "ᚢ",
  "ᚦ",
  "ᚨ",
  "ᚱ",
  "ᚲ",
  "ᚷ",
  "ᚹ",
  "ᚺ",
  "ᚾ",
  "ᛁ",
  "ᛃ",
  "ᛇ",
  "ᛈ",
  "ᛉ",
  "ᛊ",
  "ᛏ",
  "ᛒ",
  "ᛖ",
  "ᛗ",
  "ᛚ",
  "ᛜ",
  "ᛞ",
  "ᛟ",
];

interface FloatingRune {
  glyph: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  phase: number;
  phaseSpeed: number;
  flutterSpeed: number;
  angle: number;
  spin: number;
  baseAlpha: number;
  isGold: boolean;
}

/**
 * Ambient glowing Norse runes drifting across the entire viewport like gentle butterflies.
 * Matches the carved jade runes from the TRACES'27 runestone tablet.
 */
export function FloatingRunes() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    if (reduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const quality = document.documentElement.dataset.quality;
    const isLite = quality === "LITE";
    const isBalanced = quality === "BALANCED";
    const dprMax = isLite ? 1 : isBalanced ? 1.15 : 1.25;

    let dpr = Math.min(window.devicePixelRatio || 1, dprMax);
    let width = Math.max(1, window.innerWidth);
    let height = Math.max(1, window.innerHeight);

    const resize = () => {
      const q = document.documentElement.dataset.quality;
      dpr = Math.min(window.devicePixelRatio || 1, q === "LITE" ? 1 : q === "BALANCED" ? 1.15 : 1.25);
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const count = isLite ? 16 : isBalanced ? 26 : width < 768 ? 24 : 38;
    const runes: FloatingRune[] = Array.from({ length: count }, (_, i) => ({
      glyph: RUNES[i % RUNES.length]!,
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 28,
      vy: (Math.random() - 0.5) * 20 - 6,
      size: 14 + Math.random() * 14,
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.9 + Math.random() * 1.4,
      flutterSpeed: 2.2 + Math.random() * 3.0,
      angle: (Math.random() - 0.5) * 0.7,
      spin: (Math.random() - 0.5) * 0.28,
      baseAlpha: 0.28 + Math.random() * 0.30,
      isGold: Math.random() < 0.22,
    }));

    let rafId: number | null = null;
    let lastTime = performance.now();

    const draw = (now: number) => {
      if (document.hidden) {
        rafId = window.requestAnimationFrame(draw);
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      ctx.clearRect(0, 0, width, height);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (const r of runes) {
        r.phase += r.phaseSpeed * dt;
        // Organic butterfly-like curved wandering drift
        r.x += (r.vx + Math.sin(r.phase * 1.3) * 18) * dt;
        r.y += (r.vy + Math.cos(r.phase * 0.9) * 14) * dt;
        r.angle += (r.spin + Math.sin(r.phase) * 0.12) * dt;

        // Soft wrap around viewport margins
        const pad = 40;
        if (r.x < -pad) r.x = width + pad;
        else if (r.x > width + pad) r.x = -pad;
        if (r.y < -pad) r.y = height + pad;
        else if (r.y > height + pad) r.y = -pad;

        // Crisp magical blink / twinkle curve per rune
        const blink = 0.12 + 0.88 * Math.pow(0.5 + 0.5 * Math.sin(r.phase * r.flutterSpeed), 2.1);
        const flutterX = 0.78 + Math.sin(r.phase * r.flutterSpeed) * 0.22;
        const alpha = Math.min(0.62, r.baseAlpha * blink);

        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.rotate(r.angle);
        ctx.scale(flutterX, 1);

        ctx.font = `700 ${r.size.toFixed(1)}px "Segoe UI Symbol", "Noto Sans Runic", serif`;

        // Fast GPU-friendly halo without CPU shadowBlur Gaussian pass
        ctx.fillStyle = r.isGold
          ? `rgba(255, 214, 112, ${(alpha * 0.28).toFixed(3)})`
          : `rgba(110, 231, 183, ${(alpha * 0.30).toFixed(3)})`;
        ctx.save();
        ctx.scale(1.24, 1.24);
        ctx.fillText(r.glyph, 0, 0);
        ctx.restore();

        ctx.fillStyle = r.isGold
          ? `rgba(255, 240, 198, ${alpha.toFixed(3)})`
          : `rgba(209, 255, 233, ${alpha.toFixed(3)})`;
        ctx.fillText(r.glyph, 0, 0);
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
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
      className="pointer-events-none fixed inset-0 z-[25] h-full w-full"
    />
  );
}
