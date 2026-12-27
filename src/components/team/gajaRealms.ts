import { YGGDRASIL_REALMS } from "@/config/realmVisuals";
import type { Reaction } from "./gajaReactions";

export const powers: Record<string, [string, Reaction]> = {
  asgard: ["Royal salute", "First place"],
  alfheim: ["Fairy flight", "Trick"],
  muspelheim: ["Flame toss", "Trunk toss"],
  vanaheim: ["Bloom", "Favourite"],
  midgard: ["Rhythm dance", "Tickle"],
  niflheim: ["Frost breath", "Stretch"],
  jotunheim: ["Giant stomp", "Bronze"],
  svartalfheim: ["Forge strike", "Hammer"],
  helheim: ["Spirit leap", "Rank up"],
};

export function realmFor(id: string) {
  return YGGDRASIL_REALMS.find(r => r.id === id);
}

export function realmAura(ctx: CanvasRenderingContext2D, id: string, time: number, burst: number) {
  const realm = realmFor(id);
  if (!realm) return;
  const tint = realm.primaryColor;
  ctx.save();
  const halo = ctx.createRadialGradient(530,500,180,530,500,560);
  halo.addColorStop(0,tint+"aa");
  halo.addColorStop(1,tint+"00");
  ctx.fillStyle = halo;
  ctx.fillRect(-40,-60,1140,1140);
  ctx.fillStyle = tint;
  ctx.strokeStyle = tint;
  ctx.shadowColor = tint;
  ctx.shadowBlur = 6;
  ctx.lineWidth = 12;
  if (id === "asgard") {
    ctx.beginPath();
    ctx.arc(530,345,300,0,2*Math.PI);
    ctx.stroke();
  }
  for (let i=0; i<16; i++) {
    const p = (i * .375 + time * .48) % 1;
    const side = i%2 ? -1 : 1;
    const x = 540 + side * (365 + 70*Math.sin(i*3+time*2) + 110*burst);
    ctx.save();
    ctx.translate(x, 990 - 880*p);
    ctx.globalAlpha = Math.sin(Math.PI*p);
    ctx.scale(1+burst,1+burst);
    ctx.rotate(0.24*Math.sin(i+time*4));
    if (id === "muspelheim") {
      ctx.beginPath();
      ctx.moveTo(0,22);
      ctx.quadraticCurveTo(-68,0,14,-120);
      ctx.bezierCurveTo(-10,-55,72,-16,0,22);
      ctx.fill();
      ctx.fillStyle="#ffdb63";
      ctx.beginPath();ctx.ellipse(0,0,12,26,0,0,7);ctx.fill();
    } else if (id === "vanaheim") {
      ctx.rotate(i+time);
      ctx.beginPath();ctx.ellipse(0,0,16,38,.7,0,7);ctx.fill();
    } else if (id === "svartalfheim") {
      ctx.fillRect(-6,-38,12,64);
    } else {
      ctx.font = "bold 72px Georgia, serif";
      ctx.fillText(({niflheim:"❄",midgard:"♪",helheim:"☾",jotunheim:"◆"} as Record<string,string>)[id] ?? "✦",-24,20);
    }
    ctx.restore();
  }
  ctx.restore();
}

// Local coordinates follow the head and the moving tip of the trunk.
export function hammerLift(ctx: CanvasRenderingContext2D, t: number, angle: number) {
  const shake = t < 1.65 ? Math.sin(t*38)*5 : 0;
  ctx.save();
  ctx.translate(218,323);
  ctx.rotate(angle);
  ctx.translate(-238,-32);
  ctx.rotate(-angle + shake*.02 - .42);
  ctx.fillStyle="#814124";
  ctx.strokeStyle="#201630";
  ctx.lineWidth=8;
  ctx.beginPath();ctx.roundRect(-14,-105,28,136,9);ctx.fill();ctx.stroke();
  ctx.fillStyle="#ffd571";
  for (let i=0;i<5;i++) ctx.fillRect(-13,-85+i*24,26,6);
  const steel=ctx.createLinearGradient(0,-195,0,-85);
  steel.addColorStop(0,"#fcffff");steel.addColorStop(.5,"#89a3bf");steel.addColorStop(1,"#25365a");
  ctx.fillStyle=steel;
  ctx.beginPath();ctx.roundRect(-94,-191,188,102,18);ctx.fill();ctx.stroke();
  ctx.strokeStyle="#304663";
  for (const x of [-65,65]) {ctx.beginPath();ctx.moveTo(x,-187);ctx.lineTo(x,-94);ctx.stroke();}
  ctx.fillStyle="#efffff";
  ctx.font="bold 78px Georgia";
  ctx.fillText("ᛏ",-24,-113);
  if(t>1.25){
    ctx.strokeStyle="#b1faff";ctx.shadowColor="#30aaff";ctx.shadowBlur=8;ctx.lineWidth=6;
    for(const sign of [-1,1]){
      ctx.beginPath();ctx.moveTo(70*sign,-187);
      ctx.lineTo(120*sign,-130+30*Math.sin(t*18));ctx.lineTo(98*sign,-132);
      ctx.lineTo(155*sign,-65);ctx.stroke();
    }
  }
  ctx.restore();
}
