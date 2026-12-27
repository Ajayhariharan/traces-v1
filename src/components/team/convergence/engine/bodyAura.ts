import { mulberry32, valueNoise1D } from "./seededNoise";

export type PoseImage = HTMLImageElement | HTMLCanvasElement;

interface Edge {
  x: number;
  y: number;
  nx: number;
  ny: number;
}

const outlines = new WeakMap<PoseImage, Edge[]>();

const lastPose = new WeakMap<PoseImage, { story: number; time: number }>();

// Moving rigs reuse their canvas. Limit readbacks when only breathing changes.
export function refreshOutline(img: PoseImage, story: number, time: number) {
  const last = lastPose.get(img);
  if (last && Math.abs(last.story - story) < 0.001 && time - last.time < 0.09) return;
  outlines.delete(img);
  lastPose.set(img, { story, time });
}

// Follow the outside of the opaque pixels once per pose. Ignore holes and
// detached specks so the aura doesn't cross the face or jump to stray pixels.
function outline(img: PoseImage): Edge[] {
  const cached = outlines.get(img);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  const h = 128;
  const w = Math.round(h * img.width / img.height);
  canvas.width = w;
  canvas.height = h;
  const mask = canvas.getContext("2d");
  if (!mask) return [];
  mask.drawImage(img, 0, 0, w, h);
  const pixels = mask.getImageData(0, 0, w, h).data;
  const solid = (x: number, y: number) =>
    x >= 0 && x < w && y >= 0 && y < h && pixels[(y * w + x) * 4 + 3] > 128;
  const stride = w + 1;
  // A diagonal pixel contact has two outgoing edges. Keep both so the
  // trace can continue past fingers and other narrow details.
  const edges = new Map<number, number[]>();
  const add = (from: number, to: number) => {
    const existing = edges.get(from);
    if (existing) existing.push(to);
    else edges.set(from, [to]);
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!solid(x, y)) continue;
      const i = y * stride + x;
      if (!solid(x, y - 1)) add(i, i + 1);
      if (!solid(x + 1, y)) add(i + 1, i + stride + 1);
      if (!solid(x, y + 1)) add(i + stride + 1, i + stride);
      if (!solid(x - 1, y)) add(i + stride, i);
    }
  }
  let boundary: number[] = [];
  for (let start of edges.keys()) {
    const path: number[] = [];
    while (edges.has(start)) {
      path.push(start);
      const outgoing = edges.get(start)!;
      const next = outgoing.pop()!;
      if (!outgoing.length) edges.delete(start);
      start = next;
    }
    if (path.length > boundary.length) boundary = path;
  }

  const result: Edge[] = [];
  const n = boundary.length;
  for (let i = 0; i < n; i += 4) {
    const a = boundary[(i + n - 4) % n];
    const b = boundary[(i + 4) % n];
    const dx = b % stride - a % stride;
    const dy = Math.floor(b / stride) - Math.floor(a / stride);
    const length = Math.hypot(dx, dy) || 1;
    result.push({
      x: (boundary[i] % stride - w / 2) / h,
      y: Math.floor(boundary[i] / stride) / h - 0.5,
      nx: dy / length,
      ny: -dx / length,
    });
  }
  outlines.set(img, result);
  return result;
}

export function drawBodyAura(
  ctx: CanvasRenderingContext2D, img: PoseImage, size: number,
  storm: boolean, time: number, energy: number
) {
  const rim = outline(img);
  const strength = (0.68 + energy * 0.32) * (0.96 + 0.04 * Math.sin(time * 4.2));
  ctx.save();
  ctx.scale(size, size);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.globalAlpha *= strength;
  if (storm) {
    // Two independent, broken paths make electrical arcs crawl along the rim.
    for (let layer = 0; layer < 2; layer++) {
      ctx.beginPath();
      let connected = false;
      rim.forEach(({ x, y, nx, ny }, i) => {
        const phase = i * 0.17 + layer * 19;
        const pulse = valueNoise1D(phase - time * 2.4);
        if (pulse < (layer ? 0.55 : 0.29)) {
          connected = false;
          return;
        }
        const gap = (0.008 + layer * 0.037 + 0.046 * valueNoise1D(i * 17 + time * 13)) * strength;
        const ax = x + nx * gap;
        const ay = y + ny * gap;
        if (connected) ctx.lineTo(ax, ay);
        else ctx.moveTo(ax, ay);
        if (pulse > 0.62 && i % 5 === 0) {
          ctx.lineTo(ax + nx * 0.025 - ny * 0.03, ay + ny * 0.025 + nx * 0.03);
          const tip = 0.04 + 0.055 * valueNoise1D(time * 9 + i);
          ctx.lineTo(ax + nx * tip - ny * 0.02, ay + ny * tip + nx * 0.02);
          ctx.moveTo(ax, ay);
        }
        connected = true;
      });
      const weight = layer ? 0.68 : 1;
      for (const [color, width] of [["#075aff55", 0.032], ["#159affaa", 0.015], ["#78eeff", 0.007], ["#ffffff", 0.003]] as const) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width * weight;
        ctx.stroke();
      }
    }
  } else {
    drawFlames(ctx, rim, time);
  }
  // Small offshoots break away from the outline and fade in open air.
  ctx.globalCompositeOperation = "lighter";
  const opacity = ctx.globalAlpha;
  for (let i = 0; i < rim.length; i += 4) {
    const pt = rim[i];
    const age = (time * (storm ? 1.6 : 0.8) + i * 0.618) % 1;
    const drift = (0.04 + age * 0.14) * strength;
    const x = pt.x + pt.nx * drift + Math.sin(i + time * 3) * 0.018;
    const y = pt.y + pt.ny * drift - (storm ? 0.06 : 0.22) * age;
    ctx.globalAlpha = opacity * Math.sin(age * Math.PI) ** 2;
    ctx.strokeStyle = storm ? "#71dfff" : "#ffac26";
    ctx.lineWidth = 0.003 + (i % 3) * 0.0015;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + pt.nx * 0.006, y - (storm ? 0.006 : 0.018));
    ctx.stroke();
  }
  ctx.restore();
}

// A looping turbulence map lets neighbouring flames share eddies. Build it
// once, then scroll the fine and coarse detail at different speeds.
function createFireTexture() {
  const random = mulberry32(721);
  const noise = new Float32Array(256 * 256);
  for (const cells of [8, 16, 32, 64]) {
    const grid = Float32Array.from({ length: cells * cells }, () => random() - 0.5);
    const step = 256 / cells;
    for (let y = 0; y < 256; y++) {
      const row = Math.floor(y / step) * cells;
      const next = (row + cells) % grid.length;
      const v = (y % step) / step;
      const fy = v * v * (3 - 2 * v);
      for (let x = 0; x < 256; x++) {
        const left = Math.floor(x / step);
        const right = (left + 1) % cells;
        const u = (x % step) / step;
        const fx = u * u * (3 - 2 * u);
        const top = grid[row + left] * (1 - fx) + grid[row + right] * fx;
        const bottom = grid[next + left] * (1 - fx) + grid[next + right] * fx;
        noise[y * 256 + x] += (top * (1 - fy) + bottom * fy) * (8 / cells);
      }
    }
  }
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d")!;
  canvas.width = 256;
  const gradient = pen.createLinearGradient(0, 0, 256, 0);
  gradient.addColorStop(0, "#ec310000");
  gradient.addColorStop(0.23, "#ed27004a");
  gradient.addColorStop(0.42, "#fc3900cf");
  gradient.addColorStop(0.61, "#ff8206");
  gradient.addColorStop(0.79, "#ffcf29");
  gradient.addColorStop(1, "#fffbd2");
  pen.fillStyle = gradient;
  pen.fillRect(0, 0, 256, 1);
  const colors = new Uint32Array(pen.getImageData(0, 0, 256, 1).data.buffer);
  return { noise, colors, canvas, pen };
}

let texture: ReturnType<typeof createFireTexture> | undefined;
const resolution = 220;

// Deposit heat along the current silhouette. Longer falloff above each
// point gives buoyancy and keeps the feet anchored on the ledge.
function heatField(rim: Edge[]) {
  const xs = rim.map(pt => pt.x * resolution);
  const ys = rim.map(pt => pt.y * resolution);
  const left = Math.floor(Math.min(...xs)) - 40;
  const top = Math.floor(Math.min(...ys)) - 78;
  const width = Math.ceil(Math.max(...xs)) + 40 - left;
  const height = Math.ceil(Math.max(...ys)) + 18 - top;
  const heat = new Float32Array(width * height);
  for (let i = 0; i < rim.length; i++) {
    const cx = Math.round(xs[i]) - left;
    const cy = Math.round(ys[i]) - top;
    for (let y = -77; y <= 16; y++) {
      const row = (cy + y) * width + cx;
      const rise = y / (y < 0 ? 78 : 17);
      for (let x = -39; x <= 39; x++) {
        const d = x * x / 1600 + rise * rise;
        if (d < 1) heat[row + x] = Math.max(heat[row + x], 1 - Math.sqrt(d));
      }
    }
  }
  const frame = new ImageData(width, height);
  return { heat, left, top, frame, pixels: new Uint32Array(frame.data.buffer) };
}

const fields = new WeakMap<Edge[], ReturnType<typeof heatField>>();

export function drawFlames(ctx: CanvasRenderingContext2D, rim: Edge[], time: number) {
  if (!rim.length) return;
  const { canvas, pen, noise, colors } = texture ??= createFireTexture();
  let field = fields.get(rim);
  if (!field) {
    field = heatField(rim);
    fields.set(rim, field);
  }
  const { heat, left, top, frame, pixels } = field;
  const { width, height } = frame;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  for (let y = 0; y < height; y++) {
    const coarse = (Math.floor((y + top) * 0.72 + time * 94) & 255) * 256;
    const fine = (Math.floor((y + top) * 1.55 + time * 156) & 255) * 256;
    const curl = Math.round(9 * Math.sin((y + top) * 0.075 + time * 6));
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const energy = heat[i];
      if (!energy) continue;
      const u = x + left;
      const eddy = noise[coarse + ((2 * u + curl) & 255)];
      const detail = noise[fine + ((4 * u + Math.round(eddy * 32)) & 255)];
      const flame = energy * 1.3 - 0.33 + (eddy + detail * 0.45) * (1 - energy * 0.65);
      pixels[i] = colors[Math.max(0, Math.min(255, Math.floor(flame * 255)))];
    }
  }
  pen.putImageData(frame, 0, 0);
  ctx.drawImage(canvas, left / resolution, top / resolution, width / resolution, height / resolution);
}
