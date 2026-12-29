import { mulberry32, valueNoise1D } from "./seededNoise";

export interface StormBoltOpts {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  time: number;
  seed: number;
  intensity?: number; // 0..1
  baseWidth?: number; // main bolt body width
  maxDepth?: number; // recursive midpoint displacement depth (4..5)
  branches?: number;
  jitter?: number;
}

interface Pt {
  x: number;
  y: number;
}

function subdivideBolt(
  p1: Pt,
  p2: Pt,
  depth: number,
  jitter: number,
  rng: () => number
): Pt[] {
  if (depth <= 0) return [p1, p2];
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const disp = (rng() - 0.5) * 2 * jitter;
  const mid: Pt = {
    x: (p1.x + p2.x) * 0.5 + nx * disp,
    y: (p1.y + p2.y) * 0.5 + ny * disp,
  };
  const left = subdivideBolt(p1, mid, depth - 1, jitter * 0.54, rng);
  const right = subdivideBolt(mid, p2, depth - 1, jitter * 0.54, rng);
  return left.slice(0, -1).concat(right);
}

function strokeChain(ctx: CanvasRenderingContext2D, pts: Pt[]) {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0]!.x, pts[0]!.y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i]!.x, pts[i]!.y);
  ctx.stroke();
}

/**
 * V4 Divine Thunderstorm Lightning Engine for Ajay.
 * Uses recursive midpoint displacement + 4-layer electric plasma stack:
 *   #071C40 / #2420AB outer indigo bloom
 *   #004BFF / #008CFF saturated electric blue envelope
 *   #61E7FF bright cyan core outline
 *   #F3FCFF thin white-hot plasma filament
 * Plus multi-level tapering secondary branches and crackle sparks.
 */
export function drawStormLightning(
  ctx: CanvasRenderingContext2D,
  opts: StormBoltOpts
): void {
  const {
    x1,
    y1,
    x2,
    y2,
    time,
    seed,
    intensity = 1,
    baseWidth = 3.2,
    maxDepth = 4,
    branches = 4,
    jitter = 36,
  } = opts;
  if (intensity <= 0.02) return;

  // Temporal continuity: smooth organic flicker + slow shape evolution
  const pulse = 0.68 + 0.32 * valueNoise1D(time * 8.6 + seed * 2.13);
  const a = intensity * pulse;
  if (a <= 0.02) return;

  const stepBucket = Math.floor(time * 10.5 + seed * 13);
  const rng = mulberry32(stepBucket * 92821 + seed * 104729);
  const drift = (valueNoise1D(time * 4.2 + seed) - 0.5) * 14;

  const mainPts = subdivideBolt(
    { x: x1, y: y1 },
    { x: x2 + drift * 0.4, y: y2 + drift * 0.25 },
    maxDepth,
    jitter,
    rng
  );

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Layer 1: Wide indigo atmospheric storm glow
  ctx.strokeStyle = `rgba(36, 32, 171, ${(a * 0.24).toFixed(3)})`;
  ctx.lineWidth = baseWidth * 7.8;
  strokeChain(ctx, mainPts);

  // Layer 2: Deep electric blue plasma envelope
  ctx.strokeStyle = `rgba(0, 118, 255, ${(a * 0.44).toFixed(3)})`;
  ctx.lineWidth = baseWidth * 3.8;
  strokeChain(ctx, mainPts);

  // Layer 3: Bright cyan electrical body
  ctx.strokeStyle = `rgba(97, 231, 255, ${(a * 0.85).toFixed(3)})`;
  ctx.lineWidth = baseWidth * 1.65;
  strokeChain(ctx, mainPts);

  // Layer 4: Thin electric white core
  ctx.strokeStyle = `rgba(243, 252, 255, ${(a * 0.96).toFixed(3)})`;
  ctx.lineWidth = Math.max(1.1, baseWidth * 0.62);
  strokeChain(ctx, mainPts);

  // Layer 5: Multi-level irregular secondary branches
  const mainAngle = Math.atan2(y2 - y1, x2 - x1);
  const mainLen = Math.hypot(x2 - x1, y2 - y1) || 1;
  for (let b = 0; b < branches; b++) {
    const idx = Math.max(2, Math.min(mainPts.length - 3, Math.floor(rng() * (mainPts.length - 4)) + 2));
    const start = mainPts[idx]!;
    const side = rng() > 0.5 ? 1 : -1;
    const bAng = mainAngle + side * (0.38 + rng() * 0.78);
    const bLen = mainLen * (0.2 + rng() * 0.34);
    const end: Pt = {
      x: start.x + Math.cos(bAng) * bLen,
      y: start.y + Math.sin(bAng) * bLen,
    };
    const bPts = subdivideBolt(start, end, 3, jitter * 0.42, rng);

    ctx.strokeStyle = `rgba(0, 132, 255, ${(a * 0.38).toFixed(3)})`;
    ctx.lineWidth = baseWidth * 1.9;
    strokeChain(ctx, bPts);

    ctx.strokeStyle = `rgba(97, 231, 255, ${(a * 0.76).toFixed(3)})`;
    ctx.lineWidth = baseWidth * 0.88;
    strokeChain(ctx, bPts);

    ctx.strokeStyle = `rgba(243, 252, 255, ${(a * 0.88).toFixed(3)})`;
    ctx.lineWidth = Math.max(0.7, baseWidth * 0.34);
    strokeChain(ctx, bPts);

    // Tertiary delicate filament off the branch
    if (bPts.length > 3 && rng() > 0.35) {
      const subStart = bPts[Math.floor(bPts.length * 0.5)]!;
      const sAng = bAng + (rng() > 0.5 ? 1 : -1) * (0.45 + rng() * 0.5);
      const sEnd: Pt = {
        x: subStart.x + Math.cos(sAng) * bLen * 0.42,
        y: subStart.y + Math.sin(sAng) * bLen * 0.42,
      };
      const sPts = subdivideBolt(subStart, sEnd, 2, jitter * 0.22, rng);
      ctx.strokeStyle = `rgba(140, 238, 255, ${(a * 0.58).toFixed(3)})`;
      ctx.lineWidth = 0.85;
      strokeChain(ctx, sPts);
    }
  }

  // Layer 6: Short-lived detached crackle sparks along the bolt
  for (let s = 0; s < 6; s++) {
    const pIdx = Math.floor(rng() * mainPts.length);
    const sp = mainPts[pIdx]!;
    const sx = sp.x + (rng() - 0.5) * 28;
    const sy = sp.y + (rng() - 0.5) * 28;
    ctx.fillStyle = `rgba(232, 252, 255, ${(a * (0.5 + rng() * 0.5)).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.0 + rng() * 1.9, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
