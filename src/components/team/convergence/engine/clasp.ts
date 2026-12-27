import { lerp, smoothstep } from "./seededNoise";

// All distances are relative to the character height until the camera moves in.
// The same wrist anchors drive the wide shot and the detailed illustration.
export function gripCamera(story: number, w: number, h: number, closeH: number) {
  const align = smoothstep(0.78, 0.815, story);
  const close = story >= 0.813 ? 1 : 0;
  const zoom = smoothstep(0.836, 0.887, story);
  const wide = Math.min(w * 0.36, h * 0.58);
  const start = lerp(closeH, wide, align);
  const size = start * Math.pow(w * 1.22 / (wide * 0.48), zoom);
  return {
    align, close, zoom, size, span: size * 0.48,
    cx: w / 2, cy: h * (0.45 + 0.05 * zoom),
  };
}

// Feather the ends of the painted forearms into the original sleeves.
export function prepareGrip(img: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext("2d")!;
  // Match the softer reach drawings once, before the camera scales the grip.
  // Keep the engraved bracelet faces crisp and their original colours intact.
  ctx.save();
  ctx.filter = "blur(1.9px) contrast(88%) saturate(94%) brightness(108%)";
  ctx.drawImage(img, 0, 0);
  ctx.restore();
  const cuffs = ctx.createLinearGradient(0, 0, canvas.width, 0);
  cuffs.addColorStop(0.425, "black");
  cuffs.addColorStop(0.463, "transparent");
  cuffs.addColorStop(0.54, "transparent");
  cuffs.addColorStop(0.578, "black");
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = cuffs;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = "destination-over";
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = "destination-in";
  const fade = ctx.createLinearGradient(0, 0, canvas.width, 0);
  for (const stop of [0, 0.085, 0.915, 1]) {
    fade.addColorStop(stop, stop === 0 || stop === 1 ? "transparent" : "black");
  }
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

export function drawClasp(
  ctx: CanvasRenderingContext2D, catchFrame: ReturnType<typeof prepareGrip> | null, lock: ReturnType<typeof prepareGrip>,
  camera: ReturnType<typeof gripCamera>, story: number
) {
  const { cx, cy, span } = camera;
  const grip = catchFrame && story < 0.822 ? catchFrame : lock;
  ctx.save();
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(grip, cx - span / 2, cy - span / 6, span, span / 3);
  ctx.restore();
}
