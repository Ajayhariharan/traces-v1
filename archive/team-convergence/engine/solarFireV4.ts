import { valueNoise1D } from "./seededNoise";

export interface SolarFlameOpts {
  x: number;
  y: number;
  dirX: number; // flow direction (e.g. 0, -1 for rising fire)
  dirY: number;
  length: number; // plume reach length in px
  radius: number; // plume base radius in px
  time: number;
  seed: number;
  intensity?: number; // 0..1
  puffs?: number; // number of soft organic flame puffs
}

/**
 * V4 Soft-Particle Curl-Noise Solar Fire Engine for Gokul.
 * ZERO sharp triangular polygons. ZERO flat straight edges. ZERO whiteout patches.
 *
 * Uses normal alpha blending (`source-over`) for rich orange/amber body density
 * so flames keep saturated gold/orange/ember tones instead of blowing out to white:
 *   Deep ember / smoke: #6B251A -> #C83208
 *   Outer flame:        #F65B0A
 *   Golden orange:      #FF981A
 *   Solar gold:         #FFC32B
 *   Inner flame:        #FFE98B
 *   Tiny hottest core:  #FFF8DD
 */
export function drawSolarFireV4(
  ctx: CanvasRenderingContext2D,
  opts: SolarFlameOpts
): void {
  const {
    x,
    y,
    dirX,
    dirY,
    length,
    radius,
    time,
    seed,
    intensity = 1,
    puffs = 34,
  } = opts;
  if (intensity <= 0.02 || length <= 6) return;

  const mag = Math.hypot(dirX, dirY) || 1;
  const ux = dirX / mag;
  const uy = dirY / mag;
  const nx = -uy;
  const ny = ux;

  ctx.save();
  // Normal blending preserves rich deep amber/orange/gold saturation — NO white blowout!
  ctx.globalCompositeOperation = "source-over";

  // Soft warm ambient glow anchored gently behind the source
  const bgGlow = ctx.createRadialGradient(x, y, radius * 0.1, x, y, radius * 2.8);
  bgGlow.addColorStop(0, `rgba(255, 162, 34, ${(intensity * 0.28).toFixed(3)})`);
  bgGlow.addColorStop(0.55, `rgba(200, 50, 8, ${(intensity * 0.14).toFixed(3)})`);
  bgGlow.addColorStop(1, "rgba(107, 37, 26, 0)");
  ctx.fillStyle = bgGlow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Overlapping turbulent curl-noise flame puffs traveling from base (life=0) -> tip (life=1)
  for (let i = 0; i < puffs; i++) {
    const id = i + seed * 13.7;
    const speed = 0.72 + (i % 5) * 0.14;
    const life = (time * speed + i / puffs + valueNoise1D(id) * 0.4) % 1;

    // Gentle curl-noise lateral drift that widens & curls organically as flame rises
    const curl1 = Math.sin(life * 5.8 - time * 4.4 + id * 1.9);
    const curl2 = (valueNoise1D(id * 2.3 + time * 1.8) - 0.5) * 2;
    const spread = (curl1 * 0.45 + curl2 * 0.55) * radius * (0.35 + life * 1.15);

    const dist = life * length;
    const px = x + ux * dist + nx * spread;
    const py = y + uy * dist + ny * spread;

    // Soft teardrop-like puff radius tapers near top
    const pr = radius * (0.72 + 0.38 * Math.sin(life * Math.PI)) * (1 - life * 0.46);
    if (pr <= 2) continue;

    // Fade in quickly at base, dissolve softly into smoke at tip
    const env = Math.sin(Math.pow(life, 0.7) * Math.PI);
    const a = intensity * env * (life < 0.3 ? 0.52 : life < 0.72 ? 0.38 : 0.24);
    if (a <= 0.015) continue;

    const grad = ctx.createRadialGradient(px, py, pr * 0.05, px, py, pr);
    if (life < 0.2) {
      // Base: solar gold -> golden orange (NO flat white slab!)
      grad.addColorStop(0, `rgba(255, 240, 172, ${(a * 0.95).toFixed(3)})`);
      grad.addColorStop(0.45, `rgba(255, 195, 43, ${(a * 0.85).toFixed(3)})`);
      grad.addColorStop(0.8, `rgba(246, 91, 10, ${(a * 0.5).toFixed(3)})`);
      grad.addColorStop(1, "rgba(200, 50, 8, 0)");
    } else if (life < 0.55) {
      // Body: golden orange -> deep flame orange
      grad.addColorStop(0, `rgba(255, 200, 56, ${(a * 0.88).toFixed(3)})`);
      grad.addColorStop(0.5, `rgba(255, 136, 18, ${(a * 0.72).toFixed(3)})`);
      grad.addColorStop(0.85, `rgba(200, 50, 8, ${(a * 0.38).toFixed(3)})`);
      grad.addColorStop(1, "rgba(107, 37, 26, 0)");
    } else {
      // Tips: deep ember dissolving into warm atmospheric wisp
      grad.addColorStop(0, `rgba(246, 91, 10, ${(a * 0.72).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(200, 50, 8, ${(a * 0.45).toFixed(3)})`);
      grad.addColorStop(1, "rgba(107, 37, 26, 0)");
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny detached rising embers (warm gold/amber sparks breaking off flame tips)
  const emberCount = Math.min(14, Math.floor(puffs * 0.45));
  for (let e = 0; e < emberCount; e++) {
    const eid = e * 7.3 + seed * 3.1;
    const ep = (time * (0.9 + (e % 3) * 0.28) + e / emberCount) % 1;
    const ex =
      x +
      ux * length * (0.25 + ep * 1.15) +
      nx * Math.sin(eid + time * 4.2 + ep * 5) * radius * 1.25;
    const ey =
      y +
      uy * length * (0.25 + ep * 1.15) +
      ny * Math.cos(eid + time * 3.8 + ep * 5) * radius * 1.25;
    const ea = (1 - ep) * intensity * 0.92;
    ctx.fillStyle =
      ep < 0.35
        ? `rgba(255, 238, 160, ${ea.toFixed(3)})`
        : `rgba(255, 130, 22, ${ea.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(ex, ey, Math.max(0.9, (1 - ep * 0.55) * 2.9), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
