// The outer arms of the first walk drawings have transparent space all
// around the fingers. Pivot at the elbow and keep the cuff with the wrist.
export function createForearm(sheet: HTMLImageElement, blue: boolean) {
  const x = blue ? 81 : 209;
  const y = blue ? 197 : 707;
  const mask = new Path2D(
    blue
      ? "M68 198Q82 170 96 196L94 213L81 255L81 309H36V198Z"
      : "M195 708Q204 677 223 700L259 813L226 824L211 774L210 754Z",
  );
  return (ctx: CanvasRenderingContext2D, angle: number, size = 1, mirror = false) => {
    ctx.save();
    ctx.rotate(angle);
    ctx.scale(mirror ? -size : size, size);
    ctx.rotate(blue ? -0.25 : 0.26);
    ctx.translate(-x, -y);
    ctx.clip(mask);
    ctx.drawImage(sheet, 0, 0);
    ctx.restore();
  };
}
