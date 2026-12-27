import { drawStormLightning } from "./lightningV4";
import { lerp } from "./seededNoise";

// Each stroke follows the centre of the ink, in percentages of the
// glyph's actual bounds. Separate paths lift the pen between strokes.
const strokes: Record<string, string[]> = {
  J: ["M14 3 H88", "M54 2 V68 Q54 92 5 98"],
  A: ["M5 97 L49 5 L89 97", "M23 70 H74"],
  Y: ["M7 3 L50 56", "M95 3 L50 56 V98"],
  O: ["M53 5 C-6 1 -6 95 50 95 C106 95 106 4 50 5"],
  K: ["M13 2 V98", "M87 3 L15 59", "M38 41 Q72 90 94 97"],
  U: ["M12 2 V63 C12 107 92 107 92 63 V2"],
  L: ["M15 2 V95 H91 L97 80"],
};

type Point = { x: number; y: number };
const samples = new Map<string, Point[]>();

function trace(letter: string) {
  const cached = samples.get(letter);
  if (cached) return cached;
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  const points: Point[] = [];
  for (const stroke of strokes[letter]) {
    path.setAttribute("d", stroke);
    const length = path.getTotalLength();
    const count = Math.ceil(length / 2);
    for (let i = 0; i <= count; i++) {
      points.push(path.getPointAtLength(length * i / count));
    }
  }
  samples.set(letter, points);
  return points;
}

// Clip the actual typeface so the last stroke matches the finished title.
export function clipInk(ctx: CanvasRenderingContext2D, letter: string, fraction: number,
  width: number): Point {
  const height = letter === "J" ? 125 : 100;
  const path = trace(letter);
  const end = (path.length - 1) * fraction;
  const radius = 18;
  const mask = new Path2D();
  let px = 0, py = 0;
  for (let i = 0; i <= Math.ceil(end); i++) {
    const a = path[Math.max(0, i - 1)], b = path[i];
    const t = Math.min(1, end - i + 1);
    px = width * lerp(a.x, b.x, t) / 100;
    py = height * lerp(a.y, b.y, t) / 100;
    mask.moveTo(px + radius, py);
    mask.arc(px, py, radius, 0, Math.PI * 2);
  }
  ctx.clip(mask);
  return { x: px, y: py };
}

export function drawNib(ctx: CanvasRenderingContext2D, tip: Point, blue: boolean, em: number, time: number) {
  ctx.save();
  ctx.translate(tip.x, tip.y);
  ctx.globalCompositeOperation = "lighter";
  if (blue) {
    drawStormLightning(ctx, {
      x1: 0, y1: 0, x2: -em * 0.34, y2: Math.sin(time * 14) * em * 0.24,
      time, seed: 93, baseWidth: em * 0.012, jitter: em * 0.13, maxDepth: 4, branches: 2,
    });
  } else {
    for (let i = 0; i < 18; i++) {
      const age = (time * 2.3 + i / 18) % 1;
      ctx.globalAlpha = (1 - age) ** 2;
      ctx.fillStyle = i % 2 ? "#ff4a03" : "#ffad0b";
      ctx.beginPath();
      ctx.ellipse(em * age * Math.sin(i * 4 + time * 7) * 0.14, -em * age * 0.38,
        em * 0.04 * (1 - age), em * 0.09 * (1 - age), Math.sin(i) * 0.5, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, em * 0.23);
  light.addColorStop(0, "#ffffff");
  light.addColorStop(0.26, blue ? "#66deff" : "#fff68c");
  light.addColorStop(1, blue ? "#005aff00" : "#ff410000");
  ctx.fillStyle = light;
  ctx.fillRect(-em * 0.23, -em * 0.23, em * 0.46, em * 0.46);
  ctx.restore();
}
