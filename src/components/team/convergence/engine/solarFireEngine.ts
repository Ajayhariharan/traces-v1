import { valueNoise1D } from "./seededNoise";

export interface FireRibbonOptions {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  time: number;
  seed: number;
  thickness?: number;
  alpha?: number;
  turbulence?: number;
  segments?: number;
}

/**
 * Procedural golden solar-fire ribbon renderer for Gokul.
 * Renders tapered brush-shaped flames: orange outer glow -> golden body -> hot white-yellow core.
 */
export function drawSolarFireRibbon(
  ctx: CanvasRenderingContext2D,
  opts: FireRibbonOptions
): void {
  const {
    x1,
    y1,
    x2,
    y2,
    time,
    seed,
    thickness = 18,
    alpha = 1,
    turbulence = 26,
    segments = 14,
  } = opts;
  if (alpha <= 0.015) return;

  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const env = Math.sin(t * Math.PI);
    const wave1 = Math.sin(t * 7.4 - time * 6.8 + seed * 2.1) * 0.65;
    const wave2 = (valueNoise1D(t * 4.5 - time * 4.2 + seed * 5.3) - 0.5) * 1.4;
    const off = (wave1 + wave2) * turbulence * env;
    pts.push({
      x: x1 + dx * t + nx * off,
      y: y1 + dy * t + ny * off,
    });
  }

  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0]!.x, pts[0]!.y);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i]!.x + pts[i + 1]!.x) * 0.5;
      const my = (pts[i]!.y + pts[i + 1]!.y) * 0.5;
      ctx.quadraticCurveTo(pts[i]!.x, pts[i]!.y, mx, my);
    }
    const last = pts[pts.length - 1]!;
    ctx.lineTo(last.x, last.y);
  };

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const pulse = 0.85 + 0.15 * Math.sin(time * 5.2 + seed);
  const a = alpha * pulse;

  // Outer molten orange haze
  trace();
  ctx.strokeStyle = `rgba(220, 82, 0, ${(a * 0.28).toFixed(3)})`;
  ctx.lineWidth = thickness * 1.65;
  ctx.stroke();

  // Mid golden solar body
  trace();
  ctx.strokeStyle = `rgba(255, 174, 34, ${(a * 0.72).toFixed(3)})`;
  ctx.lineWidth = thickness * 0.82;
  ctx.stroke();

  // White-yellow hot core filament
  trace();
  ctx.strokeStyle = `rgba(255, 246, 200, ${(a * 0.9).toFixed(3)})`;
  ctx.lineWidth = thickness * 0.3;
  ctx.stroke();

  ctx.restore();
}
