import { useEffect, useState } from "react";
import type { PageRoute } from "@/types/navigation";
import { getSortedMissions, getEventWindow, eventsOverlap, formatTimeRange } from "@/lib/missionSchedule";
import type { Reaction } from "./gajaReactions";
import { YGGDRASIL_REALMS } from "@/config/realmVisuals";
import { powers } from "./gajaRealms";
import { journeyCard } from "./gajaCard";
import type { EventItem } from "@/data/events";

export type Companion = {
  showEvent: (event: EventItem) => void;
  login: () => void;
  replay: () => void;
  user: string; name?: string; collegeName?: string; team?: string;
  page: PageRoute; navigate: (page: PageRoute) => void; slugs: string[]; confirmed: string[];
};

const initial = {
  visits: 0, bond: 0, stars: 0, followSite: true, charm: "None", nick: "", realm: "",
  mode: "Playful", best: 0, medals: [] as string[], missions: [] as string[], scored: [] as string[],
};
export type Memory = typeof initial;
export function readMemory(user: string): Memory {
  try {
    const parsed = JSON.parse(localStorage.getItem("gaja:v1:" + user) || "{}");
    const merged = { ...initial, ...parsed };
    merged.mode = "Playful";
    return merged;
  } catch { return initial; }
}
export function levelFor(memory: Memory) {
  return Math.min(5, 1 + Math.floor((memory.bond + memory.stars) / 10));
}

const stages = ["Baby", "Apprentice", "Warrior", "Guardian", "Divine"];
const games = ["Feed", "Pet", "Tickle", "Trunk toss", "Hammer"] as const;
const tabs = ["Play", "Guide", "Style"] as const;
export function GajaPanel({ companion, memory, save, perform, onSelectRealm, close, pause, paused, preview, message, status, mood, demo, stats, realm, ceremony }: {
  stats: {missions:number; medals:number; points:number; team?:string};
  realm: string; ceremony: () => void;
  companion: Companion; memory: Memory; save: (patch: Partial<Memory>) => void;
  perform: (name: Reaction) => void; onSelectRealm?: (id: string) => void; close: () => void; pause: () => void; paused: boolean; preview: () => void;
  message: string; status: string; mood: string; demo?: boolean;
}) {
  const [tab, setTab] = useState<typeof tabs[number]>("Play");
  const [card, setCard] = useState("");
  const [cardError, setCardError] = useState(false);
  const [making, setMaking] = useState(false);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const level = levelFor(memory);
  async function createCard() {
    setMaking(true);
    setCardError(false);
    try {
      setCard(await journeyCard({...stats, sample:!!demo, level, stage:stages[level-1],
        name:demo ? "Sample journey" : companion.name || "Festival visitor",
        team:stats.team || companion.team || companion.collegeName || "TRACES ’27",
        nickname:memory.nick || "Aira", charm:memory.charm, realm}));
    } catch { setCardError(true); }
    finally { setMaking(false); }
  }
  const missions = getSortedMissions(companion.slugs);
  const upcoming = missions.find(m => (getEventWindow(m)?.end ?? 0) > now);
  const conflict = missions.find(a => missions.some(b => eventsOverlap(a,b)));
  const button = "rounded-lg bg-white/5 px-2 py-2.5 text-cyan-100 hover:bg-cyan-200/15 aria-pressed:bg-cyan-200 aria-pressed:text-slate-950";
  return <section aria-label="Aira companion" data-lenis-prevent
    className="absolute bottom-full left-1/2 w-72 max-w-[96vw] overflow-y-auto rounded-2xl border border-amber-200/40 bg-slate-950/95 p-3 text-xs leading-relaxed text-amber-100 shadow-2xl"
    style={{ top:"var(--panel-top)", bottom:"var(--panel-bottom)", transform: "translateX(calc(-50% + var(--picker)))", maxHeight: "var(--menu-height)" }}>
    {card ? <>
      <img src={card} alt="My Realm Journey card preview" className="w-full rounded-xl"/>
      <div className="mt-2 flex justify-between">
        <button className={button} onClick={() => setCard("")}>Back</button>
        <a className={button} download="TRACES-27-Journey.png" href={card}>Download PNG</a>
      </div>
    </> : <>
    <div className="flex items-center justify-between">
      <strong className="truncate font-display text-base">{memory.nick || "Aira"}</strong>
      <button
        type="button"
        aria-label="Close Aira menu"
        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-sm font-bold text-cyan-200 transition hover:bg-white/10 hover:text-white"
        onClick={close}
      >
        ×
      </button>
    </div>
    <div className="grid grid-cols-3 border-y border-white/10">
      {tabs.map(t => <button key={t} className="py-2 text-center text-slate-300 aria-pressed:text-cyan-200 aria-pressed:underline underline-offset-4" aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}
    </div>
    <div className="my-3 space-y-2">
      {tab === "Play" && <>
        <div className="grid grid-cols-2 gap-1">
        {games.map(game => <button key={game} className={button} onClick={() => perform(game)}>{game}</button>)}
        <button className={button} onClick={() => perform("Sleeping")}>Rest</button>
        <button className={button} onClick={preview}>Animation</button>
        {powers[realm] && <button className={button} onClick={() => perform(powers[realm][1])}>{powers[realm][0]}</button>}
        {companion.page === "results" && <button className={button + " col-span-2"} onClick={ceremony}>Preview ceremony</button>}
      </div></>}
      {tab === "Guide" && <>
        <button className={button+" w-full"} onClick={() => {close();companion.replay();}}>Replay website tour</button>
        {conflict && <p>Time clash involving {conflict.title}. Check your schedule.</p>}
        {missions.map(m => <p key={m.slug}><strong className="text-cyan-200">{m === upcoming && "Next · "}{m.title}</strong> · {companion.confirmed.includes(m.slug) ? "Confirmed" : "Selected"}<br/>Day {m.day} · {formatTimeRange(m)} IST · {m.venue || "Venue TBA"}</p>)}
        <div className="grid grid-cols-2 gap-1">
          {(["events", "schedule", "venues", "results", "cart", "contact"] as const).map(page =>
            <button key={page} className={button + " capitalize"} onClick={() => { close(); companion.navigate(page); }}>{page === "events" ? "Missions" : page}</button>)}
        </div>
      </>}
      {tab === "Style" && <>
        <select aria-label="Realm style" className="w-full rounded-lg bg-slate-800 p-2" value={memory.realm}
          onChange={e => onSelectRealm ? onSelectRealm(e.target.value) : save({realm:e.target.value})}>
          <option value="">Classic Aira</option>
          {YGGDRASIL_REALMS.map(r => <option key={r.id} value={r.id}>{r.realmName} · {powers[r.id][0]}</option>)}
        </select>
        {memory.followSite && !demo && <button className={button+" w-full"} onClick={() => {close();companion.navigate("clubs");}}>Visit Nine Realms</button>}
        <div className="flex gap-1">{["None","🌸","🌙","🦋"].map(charm => <button key={charm} className={button + " flex-1"} aria-pressed={memory.charm === charm} onClick={() => save({charm})}>{charm}</button>)}</div>
      </>}
    </div>
    <button className="w-full cursor-pointer border-t border-white/10 pt-2 font-bold text-cyan-200 transition hover:text-white" onClick={pause}>
      {paused ? "Resume roaming" : "Pause roaming"}
    </button>
    </>}
  </section>;
}
