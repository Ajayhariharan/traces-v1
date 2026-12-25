import { mulberry32 } from "./seededNoise";

/**
 * Hand-painted irregular energy shockwave & radial ink impact bursts.
 * Replaces the basic perfect white circle with broken, organic graphic-novel arcs.
 */
export function drawOrganicShockwave(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  alpha: number,
  seed: number
): void {
  if (alpha <= 0.02 || radius <= 4) return;
  const rng = mulberry32(seed);
  ctx.save();

  // Jagged dual-color broken energy ring
  const segments = 32;
  for (let i = 0; i < segments; i++) {
    if (rng() > 0.76) continue; // natural broken gaps for comic energy feel
    const a0 = (i / segments) * Math.PI * 2;
    const a1 = ((i + 0.85) / segments) * Math.PI * 2;
    const r0 = radius * (0.9 + rng() * 0.22);
    const r1 = radius * (0.9 + rng() * 0.22);
    const isLeft = Math.cos(a0) < 0;

    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a0) * r0, cy + Math.sin(a0) * r0);
    ctx.lineTo(cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1);
    ctx.strokeStyle = isLeft
      ? `rgba(76, 224, 255, ${(alpha * (0.55 + rng() * 0.45)).toFixed(3)})`
      : `rgba(255, 200, 64, ${(alpha * (0.55 + rng() * 0.45)).toFixed(3)})`;
    ctx.lineWidth = 2.0 + rng() * 4.5;
    ctx.lineCap = "round";
    ctx.stroke();
  }

  // Hand-painted radial impact speed spikes shooting outward
  const spikes = 18;
  for (let s = 0; s < spikes; s++) {
    const ang = (s / spikes) * Math.PI * 2 + (rng() - 0.5) * 0.14;
    const inner = radius * (0.62 + rng() * 0.2);
    const outer = radius * (1.18 + rng() * 0.42);
    const isLeft = Math.cos(ang) < 0;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * inner, cy + Math.sin(ang) * inner);
    ctx.lineTo(cx + Math.cos(ang) * outer, cy + Math.sin(ang) * outer);
    ctx.strokeStyle = isLeft
      ? `rgba(206, 248, 255, ${(alpha * 0.65).toFixed(3)})`
      : `rgba(255, 240, 184, ${(alpha * 0.65).toFixed(3)})`;
    ctx.lineWidth = 1.2 + rng() * 2.2;
    ctx.stroke();
  }

  // Controlled central contact spark (never whites out the clasped hands!)
  const spark = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(24, radius * 0.28));
  spark.addColorStop(0, `rgba(255, 252, 232, ${(alpha * 0.85).toFixed(3)})`);
  spark.addColorStop(0.5, `rgba(255, 204, 88, ${(alpha * 0.35).toFixed(3)})`);
  spark.addColorStop(1, "rgba(255, 180, 40, 0)");
  ctx.fillStyle = spark;
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(24, radius * 0.28), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
