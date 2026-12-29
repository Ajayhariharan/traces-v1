import { mulberry32, valueNoise1D } from "./seededNoise";

export interface BoltOptions {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  segments?: number;
  jitter?: number;
  width?: number;
  alpha?: number;
  seed: number;
  time: number;
  branches?: number;
  colorMode?: "blue" | "gold" | "mixed";
}

/**
 * Procedural branching lightning engine with temporal continuity.
 * Bolts evolve organically over elapsed ambientTime instead of strobing randomly.
 */
export function drawProceduralLightning(
  ctx: CanvasRenderingContext2D,
  opts: BoltOptions
): void {
  const {
    x1,
    y1,
    x2,
    y2,
    segments = 9,
    jitter = 26,
    width = 2.0,
    alpha = 1,
    seed,
    time,
    branches = 2,
    colorMode = "blue",
  } = opts;
  if (alpha <= 0.015) return;

  // Smooth temporal flicker + gentle shape drift
  const flicker = 0.72 + 0.28 * valueNoise1D(time * 9.5 + seed * 3.17);
  const effectiveAlpha = alpha * flicker;
  if (effectiveAlpha <= 0.015) return;

  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  // Slow stepped bucket blended with continuous drift keeps lightning organic
  const stepSeed = Math.floor(time * 11 + seed * 17);
  const rng = mulberry32(stepSeed * 7919 + seed * 104729);

  const pts: { x: number; y: number }[] = [{ x: x1, y: y1 }];
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const envelope = Math.sin(t * Math.PI);
    const drift = (valueNoise1D(time * 7.2 + i * 1.37 + seed) - 0.5) * 1.4;
    const jagged = (rng() - 0.5) * 1.5;
    const offset = (drift * 0.55 + jagged * 0.45) * jitter * envelope;
    pts.push({
      x: x1 + dx * t + nx * offset,
      y: y1 + dy * t + ny * offset,
    });
  }
  pts.push({ x: x2, y: y2 });

  const outerColor =
    colorMode === "gold"
      ? `rgba(215, 91, 0, ${(effectiveAlpha * 0.34).toFixed(3)})`
      : `rgba(0, 102, 235, ${(effectiveAlpha * 0.36).toFixed(3)})`;
  const midColor =
    colorMode === "gold"
      ? `rgba(255, 190, 44, ${(effectiveAlpha * 0.85).toFixed(3)})`
      : `rgba(0, 217, 255, ${(effectiveAlpha * 0.88).toFixed(3)})`;
  const coreColor =
    colorMode === "gold"
      ? `rgba(255, 250, 224, ${(effectiveAlpha * 0.96).toFixed(3)})`
      : `rgba(232, 252, 255, ${(effectiveAlpha * 0.96).toFixed(3)})`;

  const strokePath = (list: { x: number; y: number }[]) => {
    ctx.beginPath();
    ctx.moveTo(list[0]!.x, list[0]!.y);
    for (let i = 1; i < list.length; i++) {
      ctx.lineTo(list[i]!.x, list[i]!.y);
    }
  };

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // 3-pass glow stack: outer bloom -> electric cyan/gold -> white-hot core
  strokePath(pts);
  ctx.strokeStyle = outerColor;
  ctx.lineWidth = width * 5.2;
  ctx.stroke();

  strokePath(pts);
  ctx.strokeStyle = midColor;
  ctx.lineWidth = width * 2.0;
  ctx.stroke();

  strokePath(pts);
  ctx.strokeStyle = coreColor;
  ctx.lineWidth = width * 0.72;
  ctx.stroke();

  // Secondary organic branches splitting outward
  for (let b = 0; b < branches; b++) {
    const anchorIdx = Math.max(
      1,
      Math.min(pts.length - 2, Math.floor(rng() * (pts.length - 2)) + 1)
    );
    const start = pts[anchorIdx]!;
    const angle = Math.atan2(dy, dx) + (rng() > 0.5 ? 1 : -1) * (0.42 + rng() * 0.65);
    const bLen = len * (0.2 + rng() * 0.28);
    const bPts: { x: number; y: number }[] = [start];
    const bSegs = 4;
    for (let s = 1; s <= bSegs; s++) {
      const f = s / bSegs;
      const spread = (rng() - 0.5) * jitter * 0.72 * f;
      bPts.push({
        x: start.x + Math.cos(angle) * bLen * f - Math.sin(angle) * spread,
        y: start.y + Math.sin(angle) * bLen * f + Math.cos(angle) * spread,
      });
    }

    strokePath(bPts);
    ctx.strokeStyle = midColor;
    ctx.lineWidth = width * 1.15;
    ctx.stroke();

    strokePath(bPts);
    ctx.strokeStyle = coreColor;
    ctx.lineWidth = width * 0.42;
    ctx.stroke();
  }

  ctx.restore();
}
