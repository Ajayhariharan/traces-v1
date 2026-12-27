import type { GajaPose } from "./GajaRig";

// Caption, emblem, expression, left and right arm angles, head tilt (degrees).
export const reactions = {
  "Home": ["Welcome to TRACES ’27!", "⚡", "open", 25, 137, -7],
  "Missions": ["Which mission catches your eye?", "🔎", "open", 76, 15, 9],
  "Nine Realms": ["Nine realms to explore!", "🪐", "wow", 73, 73, -5],
  "Schedule": ["Let’s check the timings.", "🕒", "open", -42, 50, 7],
  "Venues": ["This way to the venue!", "📍", "wink", 15, 93, -6],
  "Registration": ["Ready to sign up?", "🎟️", "wink", 105, 16, 6],
  "Mission Cart": ["Let’s review your picks.", "📋", "open", -58, 24, -8],
  "Results": ["The results board awaits.", "🏆", "happy", 35, 35, 3],
  "Team": ["Meet the people behind the fest.", "💕", "love", -53, -53, 7],
  "Sponsors": ["Thank you for supporting us!", "💛", "happy", -34, -34, 0],
  "Special guest": ["Look who’s here!", "🌟", "star", 121, 65, -7],
  "Profile": ["Good to see you!", "🪪", "wink", 38, 110, 8],
  "Countdown": ["Almost time!", "⏳", "wow", 60, 128, 4],
  "Odin’s Sight": ["What lies ahead?", "✨", "open", 93, -32, -10],
  "Worthiness": ["Ready for the test?", "⚡", "star", 55, 55, 0],
  "Registered": ["Registration successful!", "🎉", "happy", 136, 136, -5],
  "Confirmed": ["Mission confirmed!", "👏", "happy", -69, -69, 5],
  "Favourite": ["Saved to favourites!", "💗", "love", 87, 87, -9],
  "Added": ["Added to your cart.", "✅", "wink", 124, 27, 5],
  "Removed": ["Removed from your cart.", "💨", "sad", 5, 7, 8],
  "Event full": ["This event is full.", "💧", "sad", 12, 12, -8],
  "Time clash": ["These events overlap.", "❗", "wow", 115, 115, 0],
  "Input error": ["Please check your entry.", "❓", "open", 75, 35, 12],
  "Award": ["You earned an award!", "🏆", "star", 130, 130, 6],
  "Sleeping": ["Taking a little rest…", "💤", "sleep", -24, -24, 13],
  "Back": ["Welcome back!", "☀️", "happy", 123, 110, -6],
  "Points gained": ["More trophy points!", "💎", "wink", 98, 45, -6],
  "Rank up": ["Moving up the leaderboard!", "🚀", "wow", 35, 130, -4],
  "First place": ["Top of the leaderboard!", "👑", "star", 130, 130, 0],
  "Silver": ["Second place!", "🥈", "happy", -40, -40, 5],
  "Bronze": ["Third place!", "🥉", "happy", 90, 90, -6],
  "Comeback": ["Keep going. I’m with you!", "💪", "sad", 12, 12, 10],
  "So close": ["Almost there!", "⚡", "star", 90, 55, -5],
  "First steps": ["Let’s earn our first points!", "🌱", "wink", 25, 110, 6],
  "Finale": ["All missions scored!", "🎉", "star", 122, 122, 0],
  "Feed": ["Banana break!", "🍌", "happy", -35, -35, -7],
  "Pet": ["That feels lovely!", "💗", "love", 10, 10, 8],
  "Tickle": ["Hee hee!", "✨", "happy", 70, 75, 9],
  "Trunk toss": ["Catch!", "🔮", "wow", 60, 98, -5],
  "Trick": ["Watch me fly!", "💫", "wink", 100, 100, 0],
  "Stumble": ["Oops! I’m okay.", "💦", "wink", 85, 34, 12],
  "Hammer": ["Almost got it!", "🔨", "wow", 35, 112, -8],
  "Stretch": ["I’m awake!", "☀️", "happy", 135, 135, 0],
  "Point": ["Look here!", "✨", "open", 15, 90, 4],
  "Ceremony": ["Champions!", "🎉", "star", 85, 85, 0],
} as const;

export type Reaction = keyof typeof reactions;
export const reactionNames = Object.keys(reactions) as Reaction[];

export function reactionPose(name: Reaction, t: number, stand = 1): GajaPose {
  if (name === "Hammer") {
    const rise = Math.max(0, Math.min(1,(t-1.45)*2));
    const strain = Math.sin(t*30)*(1-rise);
    return {...reactionPose(rise === 1 ? "First place" : "Worthiness",t,stand),
      hammer:true, icon:rise === 1 ? "🎉" : "⚡", expression:rise === 1 ? "happy" : "wow",
      trunk:-2.5+rise*4.1+strain*.22, lean:-.09+rise*.17+strain*.035,
      head:1.2-rise*2, crystal:Math.min(1,t*.8), armL:0.7+rise*1.4};
  }
  if (name === "Ceremony") {
    const dance = Math.max(0, Math.min(1,t-1.2));
    return {...reactionPose("First place",t,stand), trophy:true, icon:t<1 ? "✦" : "🎉",
      jump:stand*dance*Math.abs(Math.sin(t*6)), lean:dance*.13*Math.sin(t*6),
      armL:1.5+Math.sin(t*6)*.85,armR:1.5-Math.sin(t*6)*.85};
  }
  const [, icon, expression, left, right, tilt] = reactions[name === "Comeback" && t > 1 ? "So close" : name];
  const sleepy = expression === "sleep";
  const beat = Math.sin(t * (sleepy ? 2 : 5));
  const bounce = Math.abs(Math.sin(t * 4));
  const jump = ["Countdown", "Registered", "Award", "Rank up", "First place", "Finale", "Bronze", "Tickle", "Trick"].includes(name);
  const wave = ["Home", "Profile", "Back"].includes(name);
  const clap = ["Confirmed", "Silver", "Feed"].includes(name) ? (1 + Math.cos(t * 11)) / 2 : 0;
  const blink = Math.max(0, Math.sin(t * 2.7)) ** 80;
  const closed = sleepy || expression === "happy";
  const arm = (angle: number) => (angle + beat * 5) * Math.PI / 180;
  return {
    stand, expression, icon, elapsed: t, clap,
    flight: name === "Trick" ? stand : 0, wingBeat: t * 15,
    lean: name === "Stumble" ? Math.sin(t * 7) * Math.exp(-t) * 0.45 : name === "First place" ? beat * 0.09 : 0,
    prop: name === "Award" || name === "Feed" || name === "Trunk toss" ? icon : undefined,
    armL: arm(name === "Points gained" ? 80 + 38 * beat : left),
    armR: arm(wave ? 118 + 20 * Math.sin(t * 8) : right),
    jump: jump ? bounce * stand : 0,
    breath: beat * (sleepy ? 0.7 : 1.3),
    head: stand * (tilt * 0.14 + beat * (name === "First place" ? 0.95 : 0.28)),
    blinkL: closed ? stand : blink,
    blinkR: closed || expression === "wink" ? stand : blink,
    earL: 0.38 + 0.36 * beat, earR: name === "Tickle" ? Math.sin(t * 18) : 0.38 + 0.36 * beat,
    trunk: sleepy || expression === "sad" ? -0.85 : 0.34 + 0.55 * Math.sin(t * 4),
    tail: Math.sin(t * (sleepy ? 1 : 5)),
    crystal: sleepy ? 0.1 : 0.55 + 0.4 * beat,
  };
}
