import { valueNoise1D } from "./seededNoise";

export interface FireEmitterOpts {
  x: number;
  y: number;
  dirX: number; // direction flames flow/trail (normalized or scaled)
  dirY: number;
  length: number;
  spread: number;
  time: number;
  seed: number;
  alpha?: number;
  tongues?: number;
}

/**
 * V3 Genuine Multi-Layered Solar Fire Renderer for Gokul.
 * Replaces the old single curved neon-tube line with multiple irregular,
 * flickering, noise-displaced tapered flame tongues + hot core + embers.
 *
 * Colour progression:
 *   Core:        #FFF6CE
 *   Inner flame: #FFE16C
 *   Middle:      #FFB11E
 *   Outer:       #FF7614
 *   Dissipation: #D74614
 */
export function drawSolarFireCluster(
  ctx: CanvasRenderingContext2D,
  opts: FireEmitterOpts
): void {
  const {
    x,
    y,
    dirX,
    dirY,
    length,
    spread,
    time,
    seed,
    alpha = 1,
    tongues = 9,
  } = opts;
  if (alpha <= 0.02 || length <= 4) return;

  const mag = Math.hypot(dirX, dirY) || 1;
  const ux = dirX / mag;
  const uy = dirY / mag;
  const nx = -uy;
  const ny = ux;

  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  for (let i = 0; i < tongues; i++) {
    const frac = tongues > 1 ? i / (tongues - 1) - 0.5 : 0;
    const phase = seed * 3.17 + i * 1.93;
    const flicker = 0.68 + 0.32 * valueNoise1D(time * 8.4 + phase);
    const tLen = length * (0.55 + 0.45 * (1 - Math.abs(frac) * 1.25)) * flicker;
    const baseW = (spread * 0.24) * (0.7 + 0.3 * Math.sin(phase));
    const latOffset = frac * spread;

    const sx = x + nx * latOffset;
    const sy = y + ny * latOffset;

    const sway1 = Math.sin(time * 6.2 + phase) * spread * 0.32;
    const sway2 = (valueNoise1D(time * 5.0 + phase * 1.4) - 0.5) * spread * 0.85;

    const c1x = sx + ux * tLen * 0.38 + nx * sway1;
    const c1y = sy + uy * tLen * 0.38 + ny * sway1;
    const tipX = sx + ux * tLen + nx * (sway1 * 0.6 + sway2);
    const tipY = sy + uy * tLen + ny * (sway1 * 0.6 + sway2);

    // Tapered organic flame tongue polygon
    const grad = ctx.createLinearGradient(sx, sy, tipX, tipY);
    grad.addColorStop(0, `rgba(255, 246, 206, ${(alpha * 0.92).toFixed(3)})`);
    grad.addColorStop(0.24, `rgba(255, 225, 108, ${(alpha * 0.82).toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(255, 177, 30, ${(alpha * 0.62).toFixed(3)})`);
    grad.addColorStop(0.82, `rgba(255, 118, 20, ${(alpha * 0.38).toFixed(3)})`);
    grad.addColorStop(1, "rgba(215, 70, 20, 0)");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(sx - nx * baseW, sy - ny * baseW);
    ctx.quadraticCurveTo(c1x - nx * baseW * 0.65, c1y - ny * baseW * 0.65, tipX, tipY);
    ctx.quadraticCurveTo(c1x + nx * baseW * 0.65, c1y + ny * baseW * 0.65, sx + nx * baseW, sy + ny * baseW);
    ctx.closePath();
    ctx.fill();

    // Hot white-yellow inner spear on central tongues
    if (Math.abs(frac) < 0.35) {
      const innerLen = tLen * 0.56;
      const itipX = sx + ux * innerLen + nx * sway1 * 0.5;
      const itipY = sy + uy * innerLen + ny * sway1 * 0.5;
      const ig = ctx.createLinearGradient(sx, sy, itipX, itipY);
      ig.addColorStop(0, `rgba(255, 252, 232, ${(alpha * 0.85).toFixed(3)})`);
      ig.addColorStop(1, "rgba(255, 205, 64, 0)");
      ctx.fillStyle = ig;
      ctx.beginPath();
      ctx.moveTo(sx - nx * baseW * 0.42, sy - ny * baseW * 0.42);
      ctx.quadraticCurveTo(c1x * 0.5 + sx * 0.5, c1y * 0.5 + sy * 0.5, itipX, itipY);
      ctx.quadraticCurveTo(c1x * 0.5 + sx * 0.5, c1y * 0.5 + sy * 0.5, sx + nx * baseW * 0.42, sy + ny * baseW * 0.42);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Hot detached ember flecks whipping along the flame vector
  for (let e = 0; e < 7; e++) {
    const ep = ((time * 1.45 + e * 0.143 + seed * 0.1) % 1);
    const ex = x + ux * length * (0.2 + ep * 1.15) + nx * Math.sin(e * 4.7 + time * 5.2) * spread * 0.72;
    const ey = y + uy * length * (0.2 + ep * 1.15) + ny * Math.cos(e * 3.9 + time * 4.4) * spread * 0.72;
    const ea = (1 - ep) * alpha * 0.9;
    ctx.fillStyle = ep < 0.4 ? `rgba(255, 244, 194, ${ea.toFixed(3)})` : `rgba(255, 138, 28, ${ea.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(ex, ey, (1 - ep * 0.55) * 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
