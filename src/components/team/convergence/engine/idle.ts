import { createForearm } from "./forearm";
import { clamp, lerp } from "./seededNoise";
import { chargePose, sample } from "./motion";
import { Idle, LookAround, PowerUp } from "./motion.json";

// Local shoulder and elbow pivots on the original illustrations. The body
// overlaps the sleeve at the shoulder and keeps both shoes fixed.
const portraits = [
  {
    torso: "M0 0H370V214L278 235L274 371L271 438L290 541L276 575H84L73 530L90 419L84 370L61 239L0 203Z",
    legs: "M78 536H282L297 657L370 780V1100H0V708L70 689L110 665L103 598L78 563Z",
    arms: [
      {
        x: 65,
        y: 273,
        ex: 41,
        ey: 426,
        path: "M68 225Q115 263 82 382L65 423L79 550L111 671L21 676L0 400L8 250Z",
      },
      {
        x: 268,
        y: 274,
        ex: 293,
        ey: 420,
        path: "M259 222L278 227L360 273V654H291L298 527L271 440L264 367Z",
      },
    ],
  },
  {
    torso: "M0 0H380V210L327 235L304 355L295 425L311 547L293 571H104L122 432L123 366L108 235L0 199Z",
    legs: "M112 541H300L289 652L302 687L370 777V1100H0V689L99 639Z",
    arms: [
      {
        x: 121,
        y: 273,
        ex: 107,
        ey: 418,
        path: "M111 233L132 285L126 373L122 453L94 529L96 652L40 645L38 405L77 247Z",
      },
      {
        x: 318,
        y: 272,
        ex: 332,
        ey: 418,
        path: "M314 227Q275 252 299 367L312 427L310 563L285 659L369 657L375 242Z",
      },
    ],
  },
];

export function createIdle(img: HTMLImageElement, blue: boolean, sheet?: HTMLImageElement) {
  const forearm = sheet && createForearm(sheet, blue);
  const pose = portraits[blue ? 0 : 1];
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 768;
  const ctx = canvas.getContext("2d")!;
  const pivot = img.width / 2;
  const neck = blue ? 164 : 174;
  const sign = blue ? 1 : -1;
  const torso = new Path2D(pose.torso),
    legs = new Path2D(pose.legs);
  const arms = pose.arms.map((a) => ({ ...a, outline: new Path2D(a.path) }));
  function rotate(x: number, y: number, angle: number) {
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.translate(-x, -y);
  }
  function piece(path: Path2D, top: number, bottom: number) {
    ctx.save();
    ctx.clip(path);
    ctx.drawImage(img, 0, top, img.width, bottom - top, 0, top, img.width, bottom - top);
    ctx.restore();
  }
  return (story: number, time: number) => {
    const idle = ((time * 30) / (Idle.pitch.length - 1) + (blue ? 0 : 0.42)) % 1;
    const { phase, gather, release, grip } = chargePose(story, blue);
    const look = clamp((story - (blue ? 0.241 : 0.257)) / 0.061);
    const scan = Math.sin(look * Math.PI);
    const weight = gather + release;
    const lean =
      sign *
      (sample(Idle.shift, idle) * 0.47 +
        gather * 0.065 -
        release * 0.035 +
        scan * sample(LookAround.shift, look) * 0.23);
    const tilt =
      lerp((sample(Idle.pitch, idle) - 0.16) * 0.44, sample(PowerUp.pitch, phase) * 0.36, weight) +
      scan * (sample(LookAround.turn, look) * 0.64 + sample(LookAround.pitch, look) - 0.13);
    const drop =
      gather * 18 +
      weight * (0.89 - sample(PowerUp.hip, phase)) * 135 +
      (1.58 - sample(Idle.rise, idle)) * 245;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, 768, 768);
    ctx.scale(768 / img.height, 768 / img.height);
    ctx.translate((img.height - img.width) / 2, 0);
    // Restore the trouser silhouette hidden under the resting hands.
    ctx.fillStyle = "#242225";
    ctx.fill(
      new Path2D(
        blue ? "M77 546H132V691L69 697Q69 620 77 546Z" : "M111 549H130V690H88Q92 600 111 549Z M267 549H296L302 690H267Z",
      ),
    );
    piece(legs, 530, img.height);
    ctx.translate(0, drop);
    rotate(pivot, 547, lean);
    // Overlap the inner half of each sleeve under the rotating upper arm.
    for (const a of arms) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(a.x, a.y, 41, 53, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(img, 0, 0);
      ctx.restore();
    }
    piece(torso, neck, 582);
    for (const [i, a] of arms.entries()) {
      const side = i === 0 ? 1 : -1;
      const near = blue === (i === 0);
      const lift = sample(near ? PowerUp.rLift : PowerUp.lLift, phase);
      const flex = sample(near ? PowerUp.rBend : PowerUp.lBend, phase);
      const rest = sample(near ? Idle.rArm : Idle.lArm, idle) - 0.29;
      const glance = sample(near ? LookAround.rBend : LookAround.lBend, look);
      // Open the elbows before bringing the fists together so their arcs clear.
      const swing =
        gather * (0.54 + 0.12 * lift) +
        release * (0.42 + 0.16 * lift) +
        (blue ? 0.41 : 0.55) * Math.sin(Math.PI * gather);
      const bend = gather * (2.56 + 0.13 * flex) + release * 0.05;
      ctx.save();
      rotate(a.x, a.y, side * (0.038 + rest * 0.37 + swing + scan * 0.12));
      piece(a.outline, 206, a.ey + 12);
      const angle = -side * bend + side * scan * glance * 0.16;
      if (!forearm || !grip) {
        ctx.save();
        rotate(a.ex, a.ey, angle);
        piece(a.outline, a.ey - 15, 695);
        ctx.restore();
      } else {
        ctx.translate(a.ex, a.ey);
        forearm(ctx, angle, near ? 2.05 : 1.76, !near);
      }
      ctx.restore();
    }
    rotate(pivot, neck, sign * tilt);
    piece(torso, 0, neck + 8);
    const blink = (time + (blue ? 0.4 : 1.91)) % 4.7;
    if (blink < 0.145) {
      const closed = Math.sin((blink * Math.PI) / 0.145);
      for (const [x, y, r] of blue
        ? [[221, 96, 11]]
        : [
            [157, 111, 7],
            [187, 111, 10],
          ]) {
        ctx.fillStyle = "#bd805a";
        ctx.beginPath();
        ctx.ellipse(x, y, r, closed * 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#482416";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - r, y);
        ctx.quadraticCurveTo(x, y + 6 * closed, x + r, y);
        ctx.stroke();
      }
    }
    return canvas;
  };
}
