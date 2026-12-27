import { drawStormLightning } from "./lightningV4";
import { drawSolarFireV4 } from "./solarFireV4";
import { clamp, smoothstep, valueNoise1D } from "./seededNoise";

type Pen = CanvasRenderingContext2D;

function mist(ctx: Pen, x: number, y: number, w: number, h: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w, h);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, color);
  g.addColorStop(1, "transparent");
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

export function skyLayers(ctx: Pen, w: number, h: number, sunY: number, t: number, story: number) {
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < 11; i++) {
    const a = i * 1.431 + 0.035 * Math.sin(t * 0.26);
    const x = w * (0.5 + 0.64 * Math.cos(a));
    const beam = ctx.createLinearGradient(w / 2, sunY, x, h * 0.75);
    beam.addColorStop(0, "#ffdf9e27");
    beam.addColorStop(1, "#ffae4900");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(w / 2, sunY);
    ctx.lineTo(x, h * 0.75);
    ctx.lineTo(x + w * 0.052, h * 0.75);
    ctx.fill();
  }
  for (let i = 0; i < 18; i++) {
    const high = i % 2 === 0;
    const u = (i * 0.618 + t * (high ? 0.006 : 0.014)) % 1.6 - 0.3;
    const y = (high ? sunY : h * 0.54) + h * 0.065 * Math.sin(i * 5 + t * 0.14);
    mist(ctx, u * w, y, w * 0.21, h * (high ? 0.023 : 0.065), high ? "#ffc38a44" : "#ffedce43");
  }
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha *= 1 - smoothstep(0.26, 0.42, story);
  ctx.strokeStyle = "#542d29aa";
  ctx.lineWidth = Math.max(0.55, w / 1620);
  for (let i = 0; i < 7; i++) {
    const x = w * (0.36 + i * 0.019 + 0.035 * Math.sin(t * 0.45) + story * 0.33);
    const y = sunY + h * (0.017 * Math.abs(i - 3) + 0.009 * Math.sin(i * 3 + t));
    const span = w * (0.004 + (i % 3) * 0.001);
    const wing = span * (0.25 + 0.54 * Math.sin(t * 5 + i * 1.8));
    ctx.beginPath();
    ctx.moveTo(x - span, y - wing);
    ctx.quadraticCurveTo(x - span * 0.35, y - span * 0.38, x, y);
    ctx.quadraticCurveTo(x + span * 0.35, y - span * 0.38, x + span, y - wing);
    ctx.stroke();
  }
  ctx.restore();
}

export function groundFx(ctx: Pen, x: number, y: number, size: number, blue: boolean,
  story: number, time: number, step: number, aura: number) {
  if (!aura) return;
  const launch = clamp((story - 0.516) / 0.095);
  if (launch === 1) return;
  const side = blue ? 1 : -1;
  const charge = smoothstep(0.45, 0.51, story);
  const strike = Math.exp(-Math.abs(step - 0.5) * 24) + smoothstep(0.88, 1, step);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(side, 1);
  ctx.globalAlpha = (0.42 + charge * 0.3 + strike * 0.18) * (1 - launch) * aura;
  ctx.globalCompositeOperation = "screen";
  mist(ctx, 0, 0, size * 0.4, size * 0.096, blue ? "#21bbff" : "#ff6712");
  if (blue) {
    const surge = valueNoise1D(time * 5);
    drawStormLightning(ctx, {
      x1: -size * 0.08, y1: -size * 0.21, x2: size * (0.12 + surge * 0.15), y2: 0,
      baseWidth: 1.5, jitter: size * 0.04, seed: 45, time, branches: 2,
      intensity: 0.2 + surge * 0.64 + charge * 0.16,
    });
  }
  ctx.globalCompositeOperation = "source-over";
  for (let i = 0; i < 17; i++) {
    const r = valueNoise1D(i * 18.4);
    const xx = size * ((r - 0.6) * 0.44 - launch * (0.13 + r * 0.63));
    const yy = -size * ((0.02 + charge * 0.1) * Math.sin(time * 2.1 + i) ** 2
      + launch * (1 - launch) * (0.32 + r));
    if (i % 3 === 0 && launch > 0) {
      mist(ctx, xx, yy, size * 0.25 * launch, size * 0.13 * launch, "#ffe7beac");
    }
    ctx.fillStyle = i % 3 === 0 ? "#4f3731" : blue ? "#8efaff" : "#ffbf59";
    ctx.fillRect(xx, yy, size * 0.012, size * (0.009 + r * 0.012));
  }
  ctx.restore();
}

export function wind(ctx: Pen, x: number, y: number, size: number, blue: boolean,
  story: number, t: number, lite: boolean, aura: number) {
  if (!aura) return;
  const flight = smoothstep(0.51, 0.575, story) * (1 - smoothstep(0.737, 0.79, story));
  const charge = smoothstep(0.435, 0.51, story);
  const side = blue ? -1 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(side, 1);
  const tail = size * (0.12 + flight * 0.39);
  if (blue) {
    for (let i = 0; i < 3; i++) {
      const pulse = valueNoise1D(i * 35.7 + t * 6);
      drawStormLightning(ctx, {
        x1: tail * 0.42, y1: -size * (0.4 - i * 0.28),
        x2: tail + size * (0.12 + flight * 0.82), y2: size * (i * 0.19 - 0.17 + flight * 0.16),
        seed: 91 + i, time: t, intensity: (0.16 + charge * 0.22 + flight * 0.45) * pulse * aura,
        baseWidth: lite ? 1.1 : 1.8, maxDepth: 3, branches: 2, jitter: size * 0.094,
      });
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const life = (i / 6 + t * 0.36) % 1;
      ctx.globalAlpha = Math.sin(Math.PI * life) * 0.22 * aura;
      mist(ctx, tail + size * (life * flight + Math.sin(t + i) * 0.08),
        size * (-life * 0.75 + flight * 0.48), size * 0.16, size * 0.23, "#703732");
    }
    ctx.globalAlpha = (0.32 + flight * 0.44) * aura;
    drawSolarFireV4(ctx, { x: tail, y: 0, dirX: 0.15 + flight, dirY: -1 + flight * 1.26,
      length: size * (0.67 + flight * 0.83), radius: size * 0.119,
      time: t, seed: 8, intensity: 0.5 + charge * 0.5, puffs: lite ? 10 : 20 });
  }
  ctx.restore();
}
