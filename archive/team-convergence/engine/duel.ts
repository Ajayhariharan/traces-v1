import { clamp, lerp, smoothstep } from "./seededNoise";

// World coordinates stay shared by the cliffs, contact shadows and actors.
export function frameDuel(ctx: CanvasRenderingContext2D, w: number, h: number,
  story: number, pull: number, sunY: number, left: number, feet: number, size: number) {
  const findAjay = smoothstep(0.045, 0.119, story);
  const cross = smoothstep(0.157, 0.211, story);
  const wide = smoothstep(0.249, 0.303, story);
  const close = Math.min(3.2, h * 0.7 / size, w * 0.88 / size);
  const reveal = lerp(5.6, 2.45, 1 - (1 - pull) ** 3);
  const portrait = close - Math.min(0.32, close * 0.09) * Math.sin(Math.PI * cross);
  const charge = smoothstep(0.45, 0.5, story) * (1 - smoothstep(0.50, 0.57, story));
  const zoom = lerp(lerp(reveal, portrait, findAjay), 1, wide) + charge * 0.085;
  const focusX = lerp(w / 2, lerp(left, w - left, cross), findAjay * (1 - wide));
  const focusY = lerp(lerp(sunY + h * 0.045 * pull, feet - size * 0.52, findAjay),
    h / 2, wide) - h * 0.055 * Math.sin(cross * Math.PI) + h * 0.03 * charge;
  ctx.translate(clamp(w / 2 - focusX * zoom, w * (1 - zoom), 0),
    clamp(h / 2 - focusY * zoom, h * (1 - zoom), 0));
  ctx.scale(zoom, zoom);
}

export function drawDawn(ctx: CanvasRenderingContext2D, x: number, y: number,
  w: number, h: number, sunY: number, time: number, portrait: boolean) {
  const radius = Math.min(h * 0.057, w * 0.069);
  ctx.save();
  ctx.translate(x, y);
  const cy = sunY - y;
  const glow = ctx.createRadialGradient(0, cy, radius * 0.25, 0, cy, radius * 4.5);
  glow.addColorStop(0, "#fff8baed");
  glow.addColorStop(0.3, "#ffbf4488");
  glow.addColorStop(1, "#ff842000");
  ctx.globalCompositeOperation = "screen";
  ctx.fillStyle = glow;
  ctx.fillRect(-radius * 5, cy - radius * 5, radius * 10, radius * 10);
  // Trace the painted horizon so the disk emerges from behind the ridge.
  ctx.beginPath();
  ctx.moveTo(-w * 0.1, 0);
  const ridge = portrait
    ? [[0.4,0.43],[0.44,0.436],[0.47,0.433],[0.52,0.443],[0.57,0.436],[0.6,0.44]]
    : [[0.4,0.378],[0.437,0.36],[0.47,0.39],[0.48,0.397],
    [0.505,0.387],[0.534,0.401],[0.557,0.414],[0.6,0.399]];
  for (const [u,v] of ridge) {
    ctx.lineTo((u - 0.5) * w, v * h);
  }
  ctx.lineTo(w * 0.1, 0);
  ctx.clip();
  const disk = ctx.createRadialGradient(0, cy, 0, 0, cy, radius * 1.14);
  disk.addColorStop(0, "#fffde8");
  disk.addColorStop(0.8, "#fff4c9");
  disk.addColorStop(0.86, "#ffdf9c");
  disk.addColorStop(0.89, "#ffc35155");
  disk.addColorStop(1, "#ffb63500");
  ctx.fillStyle = disk;
  ctx.fillRect(-radius * 1.2, cy - radius * 1.2, radius * 2.4, radius * 2.4);
  ctx.globalCompositeOperation = "source-over";
  for (let i = 0; i < 5; i++) {
    const hazeX = Math.sin(time * 0.16 + i * 2.4) * radius;
    const hazeY = cy + radius * (0.57 - i * 0.29);
    const haze = ctx.createLinearGradient(hazeX - radius, 0, hazeX + radius, 0);
    haze.addColorStop(0, "#ffae5300");
    haze.addColorStop(0.48, "#ffb96742");
    haze.addColorStop(1, "#ffae5300");
    ctx.fillStyle = haze;
    ctx.beginPath();
    ctx.ellipse(hazeX, hazeY, radius, radius * 0.034, -0.035, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
