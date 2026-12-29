import { airPose } from "./motion";

type Motion = ReturnType<typeof airPose>;
type Joint = [x: number, y: number, boundary: string, angle: (m: Motion) => number];

// Draw the original cels in joint order. Local pivot coordinates are measured
// on each illustration; the left-facing drawings have their own silhouettes.
const launch: Joint[][] = [
  [
    [418, 229, "M395 236L441 266H530V98H452L450 183Z", (m) => m.elbow * 0.34],
    [242, 322, "M0 340L171 353L213 291L287 339L226 414L95 659H0Z", (m) => -m.kick * 0.54],
    [329, 322, "M312 337L399 250H512V535H295L290 407Z", (m) => -m.knee * 0.6],
  ],
  [
    [99, 219, "M74 257L131 228L82 147L65 82H0V253Z", (m) => -m.elbow * 0.34],
    [275, 324, "M212 344L294 296L363 354L548 544V675H358L213 405Z", (m) => m.kick * 0.54],
    [188, 325, "M0 274L140 262L215 319L206 368L187 405L190 550H0Z", (m) => m.knee * 0.6],
  ],
];
// Both poses keep the cuff on the forward arm. The first two pieces
// form a chain: the forearm inherits the shoulder rotation at the elbow.
const shoulder = (m: Motion) => (1 - m.extension) * (0.91 - m.lead * 0.7) + (0.077 - m.elevation) * 0.36;
const elbow = (m: Motion) => -0.94 * (1 - m.extension) - 0.84 * m.launchBend - (m.bend - 0.457) * 0.5;
const reach: Joint[][] = [
  [
    [
      399,
      151,
      "M365 135Q378 114 441 120L480 101L602 0H690V115L506 159L390 191Q358 184 365 135Z",
      shoulder,
    ],
    [496, 125, "M477 99L502 169L688 116V0H584Z", elbow],
    [
      278,
      159,
      "M289 125L248 118L43 191V295H152L187 230L268 195Z",
      (m) => m.trail * 2.1 + 0.16 * (1 - m.extension),
    ],
    [225, 298, "M163 260L239 281L290 319V500H0V299Z", (m) => -0.19 * (1 - m.extension)],
  ],
  [
    [
      305,
      146,
      "M335 132L289 114L250 99L50 0H0V146L214 158L296 190Q337 181 335 132Z",
      (m) => -shoulder(m),
    ],
    [206, 115, "M222 85L194 158L0 141V0H81Z", (m) => -elbow(m)],
    [
      457,
      109,
      "M441 78L489 53H737V213L558 157L473 145Z",
      (m) => -m.trail * 2.1 - 0.16 * (1 - m.extension),
    ],
    [522, 270, "M442 307L529 232L587 232L760 269V463H399Z", (m) => 0.19 * (1 - m.extension)],
  ],
];

export function makeAirSprite(img: HTMLImageElement, blue: boolean, kind: "Launch" | "Reach") {
  const joints = { Launch: launch, Reach: reach }[kind][blue ? 0 : 1];
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 768 / img.height);
  const margin = 1.32;
  canvas.width = Math.ceil(img.width * scale * margin);
  canvas.height = Math.ceil(img.height * scale * margin);
  const ctx = canvas.getContext("2d")!;
  const pieces = joints.map(([x, y, path, angle]) => ({ x, y, path: new Path2D(path), angle }));
  function bridge(x: number, y: number, r: number) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  }
  // Scroll can pause mid-flight. Only the surrounding aura animates then.
  let previous: Motion | undefined;
  const frame = { image: canvas, margin };
  return (motion: Motion) => {
    if (motion === previous) return frame;
    previous = motion;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(scale, scale);
    ctx.translate(-img.width / 2, -img.height / 2);
    ctx.drawImage(img, 0, 0);
    ctx.globalCompositeOperation = "destination-out";
    for (const j of pieces) ctx.fill(j.path);
    ctx.globalCompositeOperation = "source-over";
    // The moving elbow is bridged in shoulder space below, never at its rest position.
    pieces.forEach((j, i) => {
      if (kind === "Reach" && i === 1) return;
      if (kind === "Reach" && i === 0) {
        // Keep the shirt underneath the entire rotating sleeve.
        bridge(j.x + (blue ? -13 : 13), j.y, 46);
        return;
      }
      bridge(j.x, j.y, kind === "Launch" ? 27 : i === 3 ? 54 : 34);
    });
    for (const [index, j] of pieces.entries()) {
      ctx.save();
      if (kind === "Reach" && index === 1) {
        const upper = pieces[0];
        ctx.translate(upper.x, upper.y);
        ctx.rotate(upper.angle(motion));
        ctx.translate(-upper.x, -upper.y);
      }
      ctx.translate(j.x, j.y);
      ctx.rotate(j.angle(motion));
      ctx.translate(-j.x, -j.y);
      ctx.save();
      ctx.clip(j.path);
      ctx.drawImage(img, 0, 0);
      if (kind === "Reach" && index === 0) {
        const elbow = pieces[1];
        ctx.globalCompositeOperation = "destination-out";
        ctx.fill(elbow.path);
        ctx.globalCompositeOperation = "source-over";
        bridge(elbow.x, elbow.y, 26);
      }
      ctx.restore();
      ctx.restore();
    }
    return frame;
  };
}
