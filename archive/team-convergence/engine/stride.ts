import { createForearm } from "./forearm";
import { anticipation } from "./motion";
// The original drawings extend past the nominal 256px columns. Cut at
// transparent gutters so a forward shoe never appears on the next frame.
const walkRows = [
  { edges: [0,300,536,746,1073,1285,1536], hips: [136,399,649,891,1160,1407],
    top: 16, bottom: 484, soles: [[57,239],[423],[648],[816,992],[1176],[1422]] },
  { edges: [0,300,532,730,1057,1295,1536], hips: [163,410,650,910,1165,1410],
    top: 525, bottom: 1004, soles: [[66,246],[383],[638],[814,990],[1152],[1388]] },
];

// The crouch and push-off still need separate joints after the last step.
const parts = [
  {
    hip: [136, 248], shoulder: [637, 143], shoe: [633, 454],
    torso: "M97 249 L100 173 L86 155 L99 107 L123 87 L100 11 L186 9 L188 100 L179 158 L170 160 L167 248 Z",
    arm: "M617 167Q614 111 641 112Q670 120 655 172L651 201Q638 218 624 201L624 172Z",
    sole: "M611 444 L649 448 L665 459 L692 465 L692 486 L606 486 Z",
  },
  {
    hip: [163, 761], shoulder: [658, 655], shoe: [653, 971],
    torso: "M129 760 L131 677 L119 663 L116 631 L142 615 L89 604 L88 515 L190 516 L185 594 L166 603 L184 635 L181 679 L196 761 Z",
    arm: "M640 682Q637 631 662 630Q683 637 677 679L672 714Q658 728 646 714L646 683Z",
    sole: "M632 959 L674 958 L682 1004 L593 1004 L596 983 L614 978 Z",
  },
];

export interface StridePose {
  image: HTMLCanvasElement;
  contacts: { x: number; y: number; weight: number }[];
}

// Work in a right-facing local space. Mirror the coordinate system for
// Gokul, then restore his original artwork orientation when sampling.
export function createStride(sheet: HTMLImageElement, right: boolean) {
  const forearm = createForearm(sheet, right);
  const part = parts[right ? 0 : 1];
  const sign = right ? 1 : -1;
  const row = walkRows[right ? 0 : 1];
  const scale = 500 / (row.bottom - row.top);
  const frames = row.hips.map((hip,i): StridePose => {
    const image = document.createElement("canvas");
    image.width = image.height = 512;
    const ctx = image.getContext("2d")!;
    const x = row.edges[i];
    const width = row.edges[i+1] - x;
    const height = row.bottom - row.top;
    ctx.drawImage(sheet, x, row.top, width, height,
      256 + (x-hip)*scale, 506-height*scale, width*scale, height*scale);
    return {
      image,
      contacts: row.soles[i].map(sole => ({
        x: (sole-hip)*scale/512, y: -6/512, weight: 1
      }))
    };
  });
  const cache = new Map<number, StridePose>();
  let lastSlope = 0;
  let lastLeading = 0;
  return (walk: number, squat: number, release: number, travel: number, slope: number) => {
    if (squat === 0 && release === 0) {
      return frames[Math.min(frames.length-1, Math.floor(walk*frames.length))];
    }
    const leading = Math.round(travel * 512) > 230 ? 1 : -1;
    if (slope !== lastSlope || leading !== lastLeading) {
      lastLeading = leading;
      cache.clear();
      lastSlope = slope;
    }
    const bend = Math.round(squat * 12);
    const extension = Math.round(release * 8);
    const key = bend + extension * 16;
    const found = cache.get(key);
    if (found) return found;
    const crouch = bend / 12;
    const drive = extension / 8;
    const { load, lean, near: nearArm, far: farArm, lift } = anticipation(crouch, drive);
    const image = document.createElement("canvas");
    image.width = image.height = 384;
    const ctx = image.getContext("2d")!;
    ctx.scale(0.75, 0.75);
    ctx.translate(256, 506);
    ctx.scale(sign, 1);

    const piece = (name: "torso" | "arm" | "sole", origin: number[]) => {
      ctx.save();
      ctx.scale(sign, 1);
      ctx.translate(-origin[0], -origin[1]);
      ctx.clip(new Path2D(part[name]));
      ctx.drawImage(sheet, 0, 0);
      ctx.restore();
    };

    const contacts: StridePose["contacts"] = [];
    const hipY = -219 + 74 * load;
    const hipX = -33 * load + 22 * drive;
    const armSwing = -leading * 0.42 * (1 - load);
    const arm = (near: boolean) => {
      ctx.save();
      ctx.translate(near ? -12 : 9, -109);
      ctx.rotate((near ? -1 : 1) * armSwing + load * (0.59 - (near ? nearArm : farArm)) + lift * (near ? 1.1 : -0.72));
      piece("arm", part.shoulder);
      ctx.translate(right ? 1 : -1, right ? 55 : 54);
      // Flex toward the chest during the load and drive the lead fist forward.
      forearm(ctx, -0.14 - load * 0.36 - (near ? lift * 0.72 : 0), 1, !right);
      ctx.restore();
    };
    const leg = (near: boolean) => {
      const x = (near ? 37 : -37) * leading;
      const y = slope * x - (near ? 0 : 6);
      const ankleY = y - 27;
      const dx = x - hipX;
      const dy = ankleY - hipY;
      const length = Math.hypot(dx, dy);
      // Analytic two-link knee, flexing forward as weight comes down.
      const flex = Math.sqrt(Math.max(0, 103 ** 2 - length ** 2 / 4));
      const kx = hipX + dx / 2 + flex * dy / length;
      const ky = hipY + dy / 2 - flex * dx / length;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      const seam = (offset: number, thickness: number, color: string) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = thickness;
        ctx.beginPath();
        ctx.moveTo(hipX + offset, hipY);
        ctx.lineTo(kx + offset, ky);
        ctx.lineTo(x + offset, ankleY - 7);
        ctx.stroke();
      };
      seam(0, 43, "#16151a");
      seam(0, 37, near ? "#343136" : "#242329");
      seam(-10, 8, "#15161b70");
      seam(14, 2, "#ffc27955");
      // Align the drawn fabric folds with each bone, tapering at the ankle.
      const trouser = (ax: number, ay: number, bx: number, by: number, thigh: boolean) => {
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(-Math.atan2(bx - ax, by - ay));
        const len = Math.hypot(bx - ax, by - ay);
        ctx.beginPath();
        ctx.moveTo(-22, 0);
        ctx.lineTo(22, 0);
        ctx.lineTo(16, len);
        ctx.lineTo(-16, len);
        ctx.clip();
        ctx.globalAlpha = near ? 0.98 : 0.72;
        ctx.drawImage(sheet, 624, thigh ? 314 : 362, 28, thigh ? 45 : 80, -22, 0, 44, len);
        ctx.restore();
      };
      trouser(hipX, hipY, kx, ky, true);
      trouser(kx, ky, x, ankleY, false);
      ctx.fillStyle = "#17171d99";
      for (const fold of [-9, 4, 12]) {
        ctx.beginPath();
        ctx.moveTo(kx - 18, ky + fold);
        ctx.lineTo(kx + 11, ky + fold - 6);
        ctx.lineTo(kx - 12, ky + fold + 4);
        ctx.fill();
      }
      ctx.save();
      ctx.translate(x, ankleY);
      piece("sole", part.shoe);
      ctx.restore();
      contacts.push({ x: sign * x / 512, y: (y - 6) / 512, weight: 1 });
    };
    ctx.fillStyle = "#272429";
    ctx.beginPath();
    ctx.ellipse(hipX + 4, hipY + 5, 26, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    leg(false);
    leg(true);
    ctx.translate(hipX, hipY);
    ctx.rotate(lean);
    arm(false);
    piece("torso", part.hip);
    arm(true);
    const pose = { image, contacts };
    cache.set(key, pose);
    return pose;
  };
}
