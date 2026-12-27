import { loadGaja } from "./GajaRig";
import { realmFor } from "./gajaRealms";

export async function journeyCard(info: {
  name: string; team: string; nickname: string; level: number; stage: string;
  missions: number; medals: number; points: number; realm: string; charm: string; sample: boolean;
}) {
  const draw = await loadGaja();
  const card = document.createElement("canvas");
  card.width = 1080;
  card.height = 1350;
  const ctx = card.getContext("2d")!;
  const realm = realmFor(info.realm);
  const color = realm?.primaryColor ?? "#53eed8";
  const sky = ctx.createRadialGradient(540,490,30,540,510,850);
  sky.addColorStop(0,color+"77");
  sky.addColorStop(.58,"#0a2031");
  sky.addColorStop(1,"#060b19");
  ctx.fillStyle="#060b19";ctx.fillRect(0,0,1080,1350);
  ctx.fillStyle=sky;ctx.fillRect(0,0,1080,1350);
  for(let i=1;i<210;i++) {
    ctx.fillStyle=i%3 ? color+"65" : "#ffe6ab99";
    ctx.beginPath();ctx.arc(60+i*199%960,60+i*i*43%1220,i%4*.72,0,Math.PI*2);ctx.fill();
  }
  const gold = "#efcd8a";
  ctx.strokeStyle=gold;
  ctx.lineWidth=2;
  ctx.strokeRect(36,36,1008,1278);
  ctx.strokeStyle=gold+"66";ctx.strokeRect(46,46,988,1258);
  ctx.textAlign="center";
  function title(value:string,y:number,size:number,ink:string,x=540,width=905) {
    ctx.fillStyle=ink;
    ctx.font="bold "+size+"px "+(size>40 ? "Cinzel, Georgia, serif" : '"Plus Jakarta Sans", sans-serif');
    ctx.fillText(value,x,y,width);
  }
  title("T R A C E S   ’ 2 7",117,33,gold);
  title("My Realm Journey",205,72,"#fff3da");
  ctx.strokeStyle=color+"85";
  for (const radius of [231,243]) {
    ctx.beginPath();ctx.arc(540,509,radius,0,Math.PI*2);ctx.stroke();
  }
  for (let i=0;i<9;i++) {
    const a = i*2*Math.PI/9-Math.PI/2;
    title("✦",520+243*Math.sin(a),34,gold,540+243*Math.cos(a));
  }
  const mascot=document.createElement("canvas");
  mascot.width=1200;mascot.height=600;
  draw(mascot.getContext("2d")!,{realm:info.realm,level:info.level,charm:info.charm,stand:1,wave:1,crystal:.75,clock:1,head:-.6});
  ctx.drawImage(mascot,62,263,956,478);
  title(info.nickname+"   ·   "+info.stage+"   ·   Level "+info.level,804,30,color);
  title(info.name,894,68,"#fff7df");
  title(info.team,947,32,gold);
  ctx.fillStyle="#040b18ba";ctx.beginPath();ctx.roundRect(85,1002,910,161,28);ctx.fill();
  ["Missions scored","Medals","Trophy points"].forEach((label,i)=>{
    title(String([info.missions,info.medals,info.points][i]),1088,62,"#fff2cf",236+304*i);
    title(label,1135,26,color,236+304*i,280);
  });
  title(info.sample ? "SAMPLE SCORES   /   PREVIEW ONLY" : "✦   Guardian of the Nine Realms   ✦",1256,31,gold);
  return card.toDataURL("image/png");
}
