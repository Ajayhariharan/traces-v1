import { mulberry32 } from "./seededNoise";

interface FloatingRock {
  u: number;
  v: number;
  radius: number;
  depth: number; // 0.5 (midground) -> 2.3 (near-camera fast parallax!)
  rot: number;
  rotSpeed: number;
  driftX: number;
  driftY: number;
  sides: number;
  verts: { ang: number; r: number }[];
  side: "blue" | "gold" | "neutral";
}

export function createFloatingRocks(count: number, seed = 20270815): FloatingRock[] {
  const rng = mulberry32(seed);
  const rocks: FloatingRock[] = [];
  for (let i = 0; i < count; i++) {
    const isForeground = i < Math.ceil(count * 0.32);
    const depth = isForeground ? 1.55 + rng() * 0.75 : 0.65 + rng() * 0.65;
    const radius = isForeground ? 9 + rng() * 20 : 3 + rng() * 9;
    const sides = 6 + Math.floor(rng() * 3);
    const verts = Array.from({ length: sides }, (_, s) => ({
      ang: (s / sides) * Math.PI * 2 + (rng() - 0.5) * 0.25,
      r: 0.72 + rng() * 0.42,
    }));
    const side: FloatingRock["side"] =
      i % 3 === 0 ? "blue" : i % 3 === 1 ? "gold" : "neutral";
    rocks.push({
      u: rng(),
      v: 0.14 + rng() * 0.76,
      radius,
      depth,
      rot: rng() * Math.PI * 2,
      rotSpeed: (rng() - 0.5) * (isForeground ? 0.28 : 0.45),
      driftX: (rng() - 0.5) * 0.012,
      driftY: (rng() - 0.5) * 0.025,
      sides,
      verts,
      side,
    });
  }
  return rocks;
}

/**
 * Lusion-inspired 2.5D floating rock debris layer.
 * Continuously rotates & drifts via ambientTime even when scrolling stops.
 * Foreground rocks move fastest (parallax 1.6× - 2.3×) for convincing depth!
 */
export function renderFloatingRocks(
  ctx: CanvasRenderingContext2D,
  rocks: FloatingRock[],
  w: number,
  h: number,
  ambientTime: number,
  scrollProgress: number,
  pointerX: number, // -1..1
  pointerY: number, // -1..1
  alpha: number
): void {
  if (alpha <= 0.02 || rocks.length === 0) return;

  ctx.save();
  for (let i = 0; i < rocks.length; i++) {
    const rk = rocks[i]!;
    const px =
      ((rk.u + ambientTime * rk.driftX + 2) % 1.2 - 0.1) * w -
      pointerX * 18 * rk.depth;
    const py =
      rk.v * h +
      Math.sin(ambientTime * (0.65 + rk.depth * 0.25) + i * 2.1) * (10 + rk.depth * 8) -
      (scrollProgress - 0.35) * h * 0.14 * rk.depth -
      pointerY * 12 * rk.depth;

    // Keep clear of exact center hand-contact area
    if (Math.abs(px - w * 0.5) < w * 0.16 && Math.abs(py - h * 0.5) < h * 0.22) continue;

    ctx.save();
    ctx.globalAlpha = alpha * (rk.depth > 1.4 ? 0.88 : 0.72);
    ctx.translate(px, py);
    ctx.rotate(rk.rot + ambientTime * rk.rotSpeed + scrollProgress * rk.depth * 2);
    const size = Math.min(1, w / 820);
    ctx.scale(size, size * 0.76);

    ctx.beginPath();
    for (let s = 0; s < rk.verts.length; s++) {
      const v = rk.verts[s]!;
      const vx = Math.cos(v.ang) * rk.radius * v.r;
      const vy = Math.sin(v.ang) * rk.radius * v.r;
      if (s === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();

    const grad = ctx.createLinearGradient(-rk.radius, -rk.radius, rk.radius, rk.radius);
    if (rk.side === "blue") {
      grad.addColorStop(0, "#1c334a");
      grad.addColorStop(0.55, "#0d1620");
      grad.addColorStop(1, "#060b10");
    } else if (rk.side === "gold") {
      grad.addColorStop(0, "#4a2c12");
      grad.addColorStop(0.55, "#1b1410");
      grad.addColorStop(1, "#090706");
    } else {
      grad.addColorStop(0, "#2d2825");
      grad.addColorStop(1, "#0b0d10");
    }
    ctx.fillStyle = grad;
    ctx.fill();

    // Faceted planes catch the warm sky and the cooler valley bounce.
    rk.verts.forEach((a, j) => {
      const b = rk.verts[(j + 1) % rk.sides];
      ctx.fillStyle = ["#f9ae755c", "#d9945645", "#331e2391", "#90b3ce44"][j % 4];
      ctx.beginPath();
      ctx.moveTo(-rk.radius * 0.25, rk.radius * 0.19);
      ctx.lineTo(Math.cos(a.ang) * a.r * rk.radius, Math.sin(a.ang) * a.r * rk.radius);
      ctx.lineTo(Math.cos(b.ang) * b.r * rk.radius, Math.sin(b.ang) * b.r * rk.radius);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
  }
  ctx.restore();
}
