// Source rectangles in the 1774 × 887 transparent atlas. Left/right are
// screen directions. Leg pairs share artwork but have independent pivots.
import { hammerLift, realmAura, realmFor } from "./gajaRealms";

const atlas = {
  left: [22, 42, 386, 395],
  right: [909, 42, 390, 399],
  head: [442, 0, 436, 452],
  trunk: [1316, 80, 448, 359],
  body: [3, 457, 648, 422],
  fore: [653, 467, 218, 411],
  hind: [895, 473, 291, 405],
  tail: [1202, 525, 206, 339],
  lidL: [1445, 602, 145, 98],
  lidR: [1610, 602, 149, 98],
} as const;

export type GajaPose = Partial<Record<
  "head" | "earL" | "earR" | "trunk" | "tail" | "foreL" | "foreR" |
  "hindL" | "hindR" | "blinkL" | "blinkR" | "crystal" | "breath" |
  "stand" | "wave" | "stride" | "flight" | "wingBeat" | "armL" | "armR" |
  "jump" | "elapsed" | "clap" | "level" | "lean" | "clock" | "sit" | "lookX" | "lookY" | "flipX", number>> & {
    charm?: string;
    prop?: string;
    realm?: string;
    hammer?: boolean;
    trophy?: boolean;
    expression?: "happy" | "wink" | "sad" | "star" | "wow" | "love" | "sleep" | "open";
    icon?: string;
  };

function accents(ctx: CanvasRenderingContext2D, pose: GajaPose) {
  const t = pose.elapsed ?? 0;
  const falling = pose.icon === "🎉" || pose.icon === "💧" || pose.icon === "👑";
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < 8; i++) {
    const phase = (t / 2.4 + i * 0.37 + 0.21) % 1;
    const side = i % 2 ? 1 : -1;
    const size = i < 2 ? 158 : 66;
    ctx.globalAlpha = Math.min(1, Math.sin(phase * Math.PI) * 2) * (pose.stand ?? 0);
    ctx.font = size + 'px "Segoe UI Emoji", sans-serif';
    ctx.fillStyle = ["#ffda74", "#67eeff", "#ff95bb"][i % 3];
    const x = 550 + side * (432 + 44 * Math.sin(i + t * 3));
    const y = 125 + (falling ? phase : 1 - phase) * 720;
    const symbol = i < 2 || pose.expression === "love" || pose.expression === "sleep" || pose.icon === "💧"
      ? pose.icon! : falling ? "▰" : "✦";
    ctx.fillText(symbol, x, y);
  }
  ctx.restore();
}

// Each feather fans out from the shoulder, with the long outer feathers
// following the leading edge a little later on the downstroke.
function wings(ctx: CanvasRenderingContext2D, spread: number, beat: number) {
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side < 0 ? 342 : 688, 574);
    ctx.scale(side * spread, spread);
    ctx.globalAlpha = Math.min(1, spread * 2);
    ctx.shadowColor = "#28baff";
    ctx.shadowBlur = 7;
    const plume = ctx.createLinearGradient(0, 0, 635, 0);
    plume.addColorStop(0, "#154492");
    plume.addColorStop(0.48, "#2fbded");
    plume.addColorStop(0.84, "#c9f7ff");
    plume.addColorStop(1, "#fff6c5");
    for (let i = 5; i >= 0; i--) {
      ctx.save();
      ctx.rotate(-0.52 + i * 0.132 + Math.sin(beat - i * 0.13) * 0.36);
      ctx.scale(1 - i * 0.08, 1);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(150, -155, 360, -12, 660, -121);
      ctx.bezierCurveTo(537, 63, 246, 68, 0, 0);
      ctx.fillStyle = plume;
      ctx.fill();
      ctx.strokeStyle = i === 0 ? "#ffcf71" : "#d2fcff";
      ctx.lineWidth = i === 0 ? 13 : 6;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.moveTo(110, -18);
      ctx.quadraticCurveTo(386, 8, 610, -93);
      ctx.strokeStyle = "#fff9cead";
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
}

export async function loadGaja() {
  const sheet = new Image();
  sheet.src = "/assets/gaja/guardian-celestial.png";
  await sheet.decode();
  // Blend the near legs into the belly while keeping the far legs opaque.
  const nearLegs = document.createElement("canvas");
  nearLegs.width = sheet.width;
  nearLegs.height = sheet.height;
  const blend = nearLegs.getContext("2d")!;
  blend.drawImage(sheet, 0, 0);
  blend.globalCompositeOperation = "destination-in";
  const fade = blend.createLinearGradient(0, 510, 0, 655);
  fade.addColorStop(0, "transparent");
  fade.addColorStop(1, "black");
  blend.fillStyle = fade;
  blend.fillRect(0, 0, sheet.width, sheet.height);
  return (ctx: CanvasRenderingContext2D, pose: GajaPose = {}) => {
    const { width, height } = ctx.canvas;
    const scale = Math.min(width, height) / 1140;
    const flipX = pose.flipX ?? 1;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.shadowBlur = 0;
    ctx.clearRect(0, 0, width, height);
    ctx.setTransform(scale * flipX, 0, 0, scale, width / 2, height / 2);
    ctx.translate(-550, -565);
    ctx.imageSmoothingQuality = "high";
    function part(name: keyof typeof atlas, x: number, y: number, px: number, py: number,
      angle = 0, sx = 1, sy = sx, source: CanvasImageSource = sheet) {
      const [u, v, w, h] = atlas[name];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(sx, sy);
      ctx.drawImage(source, u, v, w, h, -px, -py, w, h);
      ctx.restore();
    }
    const flight = pose.flight ?? 0;
    const lift = 10 * (pose.breath ?? 0);
    const ground = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    ground.addColorStop(0, "#000c");
    ground.addColorStop(1, "#0000");
    ctx.save();
    ctx.globalAlpha = 1 - flight;
    ctx.translate(552, 1032);
    ctx.scale(480, 57);
    ctx.fillStyle = ground;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
    const up = pose.stand ?? 0;
    const level = pose.level ?? 1;
    const clock = pose.clock ?? 0;
    const realm = realmFor(pose.realm ?? "");
    if (realm) realmAura(ctx, realm.id, clock, up * Math.abs(Math.sin(clock*4)));
    const sit = pose.sit ?? 0;
    ctx.translate(550, 1060);
    ctx.rotate(pose.lean ?? 0);
    ctx.scale(1, 1 - sit * 0.18);
    ctx.translate(-550, -1060);
    if (level >= 2) {
      const halo = ctx.createRadialGradient(540, 530, 130, 540, 530, 470);
      halo.addColorStop(0, level === 5 ? "#ffcd58b8" : "#35cfff70");
      halo.addColorStop(0.55, level === 5 ? "#ffcd5838" : "#35cfff24");
      halo.addColorStop(1, "#009dff00");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, 1100, 1100);
    }
    if (pose.icon) {
      ctx.translate(550, 1060 - 93 * (pose.jump ?? 0));
      const size = 1 - up * 0.11;
      ctx.scale(size, size);
      ctx.translate(-550, -1060);
    }
    const stride = (pose.stride ?? 0) * (1 - up);
    const wave = (pose.wave ?? 0) * up;
    const winged = level >= 4 || realm?.id === "alfheim";
    if (flight > 0 || winged) wings(ctx, winged ? Math.max(0.73, flight) : flight,
      flight > 0 ? pose.wingBeat ?? 0 : clock * 2);
    part("tail", 838 - up * 50, 638 - lift, 25, 22, (pose.tail ?? 0) * -0.38, 0.89);
    function leg(front: boolean, x: number, y: number, size: number, turn: number, step = 0, near = false) {
      part(front ? "fore" : "hind", x, y - step * 34 - flight * 36, front ? 101 : 106, 70,
        turn + step * 0.17 - flight * (front ? 0.22 : 0.38), size, size, near ? nearLegs : sheet);
    }
    // Transfer weight to the hind legs before lifting the front pair.
    leg(false, 580 - 102 * up, 729, 0.86, 0.14 - stride, pose.hindL);
    const gestures = pose.armL !== undefined && up > 0.45;
    if (!gestures) leg(true, 361 + up * 30, 735 - 140 * up, 0.94 - 0.18 * up,
      0.09 + stride + up * ((pose.armL ?? 1.38) - 0.09), pose.foreL);
    const torsoY = 625 - lift - 46 * up;
    const torsoScale = 1 - 0.21 * up;
    part("body", 554, torsoY, 325, 192, 0, torsoScale, 1 + up * 0.13);
    leg(false, 735 - 80 * up, 748, 0.94, -0.06 + stride, pose.hindR, true);
    if (!gestures) leg(true, 515 + 168 * up, 736 - 122 * up, 1 - 0.2 * up,
      -0.02 - stride - up * ((pose.armR ?? 1.66) - 0.02) - wave * 0.32, pose.foreR, true);
    // The mantle hangs in front of the upper legs.
    ctx.save();
    ctx.translate(554, torsoY);
    ctx.scale(torsoScale, 1 + up * 0.13);
    ctx.translate(-325, -192);
    ctx.clip(new Path2D("M0 0 H650 V254 Q525 461 398 321 L379 294 L308 242 L241 254 L208 238 L0 241 Z"));
    part("body", 0, 0, 0, 0);
    ctx.restore();
    if (level >= 3 || realm) {
      ctx.save();
      ctx.translate(510, torsoY + 38);
      ctx.fillStyle = realm?.secondaryColor ?? "#126586";
      ctx.strokeStyle = realm?.primaryColor ?? "#ffda75";
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(-98,-60);
      ctx.lineTo(0,-24);
      ctx.lineTo(98,-60);
      ctx.quadraticCurveTo(98,48,0,86);
      ctx.quadraticCurveTo(-98,48,-98,-60);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff1a5";
      ctx.font = "bold 92px serif";
      ctx.fillText(realm?.runeGlyph ?? "✦",-37,46);
      ctx.restore();
    }
    if (gestures) {
      for (const side of [-1, 1]) {
        const angle = side < 0 ? pose.armL! : pose.armR!;
        const reach = angle < 0 ? -(0.16 + (pose.clap ?? 0) * 0.48) : angle;
        leg(true, side < 0 ? 361 + up * 30 : 515 + 168 * up,
          735 - 130 * up - lift, 1 - up * 0.22, -side * reach * up);
      }
    }
    ctx.save();
    ctx.translate(492 + 45 * up, 476 - lift - 32 * up);
    ctx.rotate(0.035 + (pose.head ?? 0) * 0.1);
    ctx.scale(1.08, 1.08);
    ctx.translate(-218, -374);
    for (const left of [true, false]) {
      const flap = (left ? pose.earL : pose.earR) ?? 0;
      part(left ? "left" : "right", left ? 69 : 367, 251, left ? 330 : 52, 188,
        (left ? 1 : -1) * flap * 0.21, 0.91 - flap * 0.18, 0.91);
    }
    part("head", 0, 0, 0, 0);
    if (pose.lookX || pose.lookY) {
      for (const x of [108,330]) {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(x,259,53,48,0,0,Math.PI*2);
        ctx.clip();
        part("head", (pose.lookX ?? 0)*8, (pose.lookY ?? 0)*6, 0,0);
        ctx.restore();
      }
    }
    if (level === 5 || pose.charm && pose.charm !== "None") {
      ctx.font = '124px "Segoe UI Emoji", sans-serif';
      if (level === 5) ctx.fillText("👑", 140, 112);
      if (pose.charm && pose.charm !== "None") ctx.fillText(pose.charm, 356, 202);
    }
    for (const left of [true, false]) {
      const blink = (left ? pose.blinkL : pose.blinkR) ?? 0;
      if (blink <= 0) continue;
      const x = left ? 103 : 334;
      const y = left ? 255 : 260;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - 94, y - 68, 188, 136 * blink);
      ctx.clip();
      part(left ? "lidL" : "lidR", x, y, 73, 43, left ? 0.08 : -0.07, 1.23, 1.56);
      ctx.restore();
    }
    if (pose.expression && up > 0) {
      ctx.save();
      ctx.globalAlpha = up;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const x of [108, 330]) {
        if (pose.expression === "love" || pose.expression === "star") {
          ctx.font = '95px "Segoe UI Emoji", sans-serif';
          ctx.fillText(pose.expression === "love" ? "💗" : "⭐", x, 259);
        } else if (pose.expression === "sad") {
          ctx.font = '55px "Segoe UI Emoji", sans-serif';
          ctx.fillText("💧", x, 305 + ((pose.elapsed ?? 0) % 1) * 50);
        } else if (pose.expression === "wow") {
          ctx.fillStyle = "#fff";
          ctx.beginPath();
          ctx.arc(x - 11, 261, 11 + 4 * Math.sin((pose.elapsed ?? 0) * 6), 0, Math.PI * 2);
          ctx.fill();
        } else if (pose.expression === "happy") {
          ctx.strokeStyle = "#251844";
          ctx.lineWidth = 11;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(x - 40, 260);
          ctx.quadraticCurveTo(x, 205, x + 40, 260);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    const angle = 0.36 + (pose.trunk ?? 0) * 0.21;
    part("trunk", 218, 323, 331, 109, angle, 0.82, 0.61);
    if (pose.hammer) hammerLift(ctx,pose.elapsed ?? 0,angle);
    if (realm?.id === "niflheim") {
      ctx.save();
      for(let i=0;i<6;i++) {
        const p = (clock*.9+i/6)%1;
        ctx.fillStyle="#d0fbff";
        ctx.globalAlpha=.48*(1-p);
        ctx.beginPath();ctx.arc(-16-p*120,218-p*70,12+p*36,0,7);ctx.fill();
      }
      ctx.restore();
    }
    if (pose.prop) {
      const t = pose.elapsed ?? 0;
      const lift = pose.prop === "🔮" ? Math.abs(Math.sin(t * 4)) : Math.min(1,t);
      ctx.save();
      ctx.globalAlpha = up;
      ctx.font = '158px "Segoe UI Emoji", sans-serif';
      ctx.fillText(pose.prop, -160 + 45 * Math.sin(t * 3), 350 - 190 * lift);
      ctx.restore();
    }
    if (pose.crystal) {
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = pose.crystal;
      const light = ctx.createRadialGradient(225, 73, 0, 225, 73, 90);
      light.addColorStop(0, "#eaffff");
      light.addColorStop(0.35, "#009dffae");
      light.addColorStop(1, "#006aff00");
      ctx.fillStyle = light;
      ctx.fillRect(110, 2, 210, 210);
    }
    ctx.restore();
    if (pose.icon) accents(ctx, pose);
    if (pose.trophy) {
      const grow = Math.max(0, Math.min(1, ((pose.elapsed ?? 0) - 1.1)*2));
      ctx.save();
      ctx.translate(545, 771 - grow*95);
      ctx.scale(grow*up,grow*up);
      ctx.font='320px "Segoe UI Emoji", sans-serif';
      ctx.shadowColor="#ffb632";
      ctx.shadowBlur=14;
      ctx.textAlign="center";
      ctx.fillText("🏆",0,155);
      ctx.restore();
    }
    ctx.restore();
  };
}
