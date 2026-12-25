import { mulberry32 } from "./seededNoise";

export interface Particle {
  u: number;
  v: number;
  speedX: number;
  speedY: number;
  size: number;
  phase: number;
  side: "blue" | "gold" | "dust";
  alpha: number;
}

/**
 * Lightweight pre-allocated particle pool (zero per-frame GC allocation).
 * Adapts count smoothly to desktop / mid-range / low-power mobile budgets.
 */
export function createParticlePool(count: number, seed = 20270401): Particle[] {
  const rng = mulberry32(seed);
  const pool: Particle[] = new Array(count);
  for (let i = 0; i < count; i++) {
    const r = i % 5;
    const side: Particle["side"] = r < 2 ? "blue" : r < 4 ? "gold" : "dust";
    pool[i] = {
      u: rng(),
      v: rng(),
      speedX: (rng() - 0.5) * 0.045,
      speedY: -(0.03 + rng() * 0.08),
      size: side === "dust" ? 0.8 + rng() * 1.6 : 1.0 + rng() * 2.5,
      phase: rng() * Math.PI * 2,
      side,
      alpha: 0.35 + rng() * 0.65,
    };
  }
  return pool;
}

export function renderParticlePool(
  ctx: CanvasRenderingContext2D,
  pool: Particle[],
  width: number,
  height: number,
  ambientTime: number,
  storyProgress: number,
  energyBoost: number,
  shockwaveRadiusNorm: number
): void {
  if (pool.length === 0) return;

  const cx = width * 0.5;
  const cy = height * 0.48;
  const exitFade = storyProgress > 0.94 ? Math.max(0, 1 - (storyProgress - 0.94) / 0.06) : 1;
  if (exitFade <= 0.01) return;

  ctx.save();
  for (let i = 0; i < pool.length; i++) {
    const pt = pool[i]!;
    let nx = (pt.u + ambientTime * pt.speedX + Math.sin(pt.phase + ambientTime * 0.9) * 0.018) % 1;
    if (nx < 0) nx += 1;
    let ny = (pt.v + ambientTime * pt.speedY * (0.7 + energyBoost * 0.9)) % 1;
    if (ny < 0) ny += 1;

    // Split elemental ownership: blue lightning left, gold embers right
    if (pt.side === "blue") nx = nx * 0.48;
    else if (pt.side === "gold") nx = 0.52 + nx * 0.48;

    let x = nx * width;
    let y = ny * height;

    // Accelerate particles gently away from hand-clasp shockwave
    if (shockwaveRadiusNorm > 0.01) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const push = shockwaveRadiusNorm * 65 * Math.max(0, 1 - dist / (width * 0.55));
      x += (dx / dist) * push;
      y += (dy / dist) * push;
    }

    const twinkle = 0.55 + 0.45 * Math.sin(ambientTime * 3.8 + pt.phase);
    const a = Math.min(0.95, pt.alpha * twinkle * (0.65 + energyBoost * 0.55) * exitFade);
    ctx.globalAlpha = a;

    if (pt.side === "blue") {
      ctx.fillStyle = "#4EE8FF";
    } else if (pt.side === "gold") {
      ctx.fillStyle = "#FFC94D";
    } else {
      ctx.fillStyle = "#FFE7BA";
    }

    ctx.beginPath();
    ctx.arc(x, y, pt.size * (0.85 + energyBoost * 0.35), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
