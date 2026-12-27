import { flameRoots, letterPath, letterWidth, tracking } from "./titleLetters";
import { drawFlames } from "./bodyAura";
import { clipInk, drawNib } from "./titlePen";
import { drawStormLightning } from "./lightningV4";
import { clamp, lerp, smoothstep, valueNoise1D } from "./seededNoise";

// End the pin on the completed title so the roster scrolls in directly.
const titleLength = 4.2;
const storyLength = (width: number) => width < 768 ? 8.6 : 10.8;
const gripEnd = 0.895;
export const titleScroll = (width: number) => storyLength(width) * gripEnd + titleLength;

export function titleTimeline(progress: number, width: number) {
  const distance = progress * titleScroll(width);
  const length = storyLength(width);
  return {
    story: Math.min(distance / length, gripEnd),
    title: clamp((distance - gripEnd * length) / titleLength),
  };
}

type Pen = CanvasRenderingContext2D;

function elements(ctx: Pen, blue: boolean, x: number, y: number, width: number, em: number, time: number) {
  ctx.save();
  ctx.translate(x, y);
  if (blue) {
    for (let i = 0; i < 3; i++) {
      const start = width * (i * 0.28 - 0.05);
      const level = (i === 1 ? 0.24 : -0.23) * em;
      drawStormLightning(ctx, {
        x1: start, y1: level, x2: start + width * 0.5, y2: level * 0.42,
        time, seed: 72 + i, intensity: 0.55 + 0.38 * valueNoise1D(time * 6 + i),
        jitter: em * 0.31, baseWidth: Math.max(0.6, em * 0.011), maxDepth: 5, branches: 3,
      });
    }
  } else {
    ctx.save();
    // The fire spreads with the pen, anchored to the finished glyphs.
    ctx.beginPath();
    ctx.rect(-em * 0.2, -2 * em, width + em * 0.23, 3 * em);
    ctx.clip();
    ctx.translate(0, -em * 0.36);
    ctx.scale(em * 0.825, em * 1.425);
    ctx.globalAlpha *= 0.88;
    drawFlames(ctx, flameRoots(), time);
    ctx.restore();
  }
  ctx.globalCompositeOperation = "lighter";
  const opacity = ctx.globalAlpha;
  for (let i = 0; i < 64; i++) {
    const age = (i * 0.618 + time * (0.26 + 0.23 * valueNoise1D(i))) % 1;
    const dx = width * valueNoise1D(i * 73) + em * Math.sin(i + age * 4) * 0.16;
    const dy = (0.26 + age * (0.4 + valueNoise1D(i * 41))) * em * (blue && i % 2 ? 1 : -1);
    ctx.globalAlpha = opacity * Math.sin(age * Math.PI) ** 2;
    ctx.fillStyle = blue ? "#80ceff" : i % 3 ? "#ff7516" : "#ffdb79";
    ctx.beginPath();
    ctx.ellipse(dx, dy, Math.max(0.55, em * 0.005), em * (blue ? 0.006 : 0.015), Math.sin(i + time) * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTitleBackdrop(ctx: Pen, w: number, h: number, reveal: number) {
  // Subtle storm-blue aura behind AJAY (left) and ember-gold aura behind GOKUL (right)
  // with zero full-screen dark fill so the pillar background matches The Valkyries seamlessly.
  const glowMix = 0.45 + 0.55 * reveal;
  const leftGlow = ctx.createRadialGradient(w * 0.27, h * 0.76, 0, w * 0.27, h * 0.76, Math.max(w, h) * 0.42);
  leftGlow.addColorStop(0, `rgba(23, 122, 255, ${(0.18 * glowMix).toFixed(3)})`);
  leftGlow.addColorStop(0.55, `rgba(14, 58, 122, ${(0.07 * glowMix).toFixed(3)})`);
  leftGlow.addColorStop(1, "rgba(5, 9, 18, 0)");
  ctx.fillStyle = leftGlow;
  ctx.fillRect(0, 0, w, h);

  const rightGlow = ctx.createRadialGradient(w * 0.73, h * 0.76, 0, w * 0.73, h * 0.76, Math.max(w, h) * 0.42);
  rightGlow.addColorStop(0, `rgba(255, 96, 24, ${(0.17 * glowMix).toFixed(3)})`);
  rightGlow.addColorStop(0.55, `rgba(130, 42, 10, ${(0.07 * glowMix).toFixed(3)})`);
  rightGlow.addColorStop(1, "rgba(5, 9, 18, 0)");
  ctx.fillStyle = rightGlow;
  ctx.fillRect(0, 0, w, h);
}

export function drawTitle(ctx: Pen, w: number, h: number, phase: number, time: number, writing: number) {
  const dark = smoothstep(0, 0.18, phase);
  const split = smoothstep(0.22, 0.42, phase);
  const expand = smoothstep(0.42, 0.6, phase);
  const reveal = smoothstep(0, 0.14, writing);
  ctx.save();
  ctx.globalAlpha = dark;
  drawTitleBackdrop(ctx, w, h, reveal);
  const words = ["AJAY", "GOKUL"];
  const widths = words.map(word => Array.from(word, c => (letterWidth(c) + tracking) * 0.0075));
  const spans = widths.map(row => row.reduce((a, b) => a + b, 0));
  const em = Math.min(w * 0.88 / (spans[0] + spans[1] + 1.02), h * 0.25);
  const center = (w + (spans[0] - spans[1]) * em) / 2;
  const startY = h / 2;
  const y = lerp(startY, h * 0.76, expand);
  for (let side = 0; side < 2; side++) {
    const blue = side === 0;
    const word = words[side];
    const width = spans[side] * em;
    const finalLeft = blue ? center - em * 0.51 - width : center + em * 0.51;
    const first = widths[side][0] * em;
    const wing = w / 2 + (blue ? -1 : 1) * Math.min(w * 0.225, em * 2);
    const left = lerp(wing - first / 2, finalLeft, expand);
    const glow = blue ? "#177aff" : "#ff4804";
    if (reveal) {
      ctx.globalAlpha = reveal;
      elements(ctx, blue, left, y, lerp(first, width, writing), em, time);
    }
    let cursor = left;
    for (let i = 0; i < word.length; i++) {
      const advance = widths[side][i] * em;
      const ink = i === 0 ? 1 : clamp(writing * (word.length - 1) - (i - 1));
      // Measured centres of the engraved A (top) and G (bottom) in the 2172px grip cel.
      const fromX = w * (blue ? 0.503 : 0.501);
      const fromY = startY + w * (blue ? -0.059 : 0.071);
      const x = lerp(fromX, cursor + advance / 2, i ? 1 : split);
      cursor += advance;
      if (!ink) break;
      const cy = i ? y : lerp(fromY, y, split);
      const size = i ? em : lerp(w * 0.057, em, split);
      const unit = size * 0.0075;
      const glyph = letterPath(word[i]);
      const glyphWidth = letterWidth(word[i]);
      const origin = x - glyphWidth * unit / 2;
      const top = cy - 50 * unit;
      ctx.save();
      ctx.translate(origin, top);
      ctx.scale(unit, unit);
      const tip = ink < 1 ? clipInk(ctx, word[i], ink, glyphWidth) : null;
      const metal = ctx.createLinearGradient(0, 0, 14, 100);
      metal.addColorStop(0, "#ffffff");
      metal.addColorStop(0.35, blue ? "#d7faff" : "#fff2bc");
      metal.addColorStop(0.53, blue ? "#8adaff" : "#ffce61");
      metal.addColorStop(0.78, blue ? "#398cf6" : "#f07216");
      metal.addColorStop(1, blue ? "#c3f6ff" : "#ffda80");
      ctx.globalAlpha = dark;
      ctx.lineJoin = "round";
      ctx.shadowColor = glow;
      ctx.shadowBlur = size * 0.16;
      ctx.strokeStyle = blue ? "#092e65" : "#601702";
      ctx.lineWidth = 3;
      ctx.stroke(glyph);
      ctx.shadowBlur = 0;
      ctx.fillStyle = metal;
      ctx.fill(glyph, "evenodd");
      ctx.strokeStyle = blue ? "#d6fbff" : "#fff0ad";
      ctx.lineWidth = 0.9;
      ctx.stroke(glyph);
      ctx.restore();
      if (tip) drawNib(ctx, { x: origin + tip.x * unit, y: top + tip.y * unit }, blue, em, time);
    }
  }
  ctx.globalAlpha = smoothstep(0.85, 1, writing);
  ctx.fillStyle = "#fff5dc";
  ctx.shadowColor = "#ffc879";
  ctx.shadowBlur = em * 0.12;
  ctx.translate(center, y);
  ctx.scale(em * 0.0036, em * 0.0036);
  ctx.translate(-48, -50);
  ctx.fill(letterPath("X"));
  ctx.restore();
}
