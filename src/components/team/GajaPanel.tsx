import { useEffect, useState } from "react";
import type { PageRoute } from "@/types/navigation";
import { getSortedMissions, getEventWindow, eventsOverlap, formatTimeRange } from "@/lib/missionSchedule";
import type { Reaction } from "./gajaReactions";
import { YGGDRASIL_REALMS } from "@/config/realmVisuals";
import { powers } from "./gajaRealms";
import { journeyCard } from "./gajaCard";
import type { EventItem } from "@/data/events";
import { GajaChat } from "./GajaChat";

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
    if (merged.mode === "Hidden") merged.mode = "Playful";
    return merged;
  } catch { return initial; }
}
export function levelFor(memory: Memory) {
  return Math.min(5, 1 + Math.floor((memory.bond + memory.stars) / 10));
}

const stages = ["Baby", "Apprentice", "Warrior", "Guardian", "Divine"];
const games = ["Feed", "Pet", "Tickle", "Trunk toss", "Trick", "Hammer"] as const;
const tabs = ["Ask", "Play", "Progress", "Guide", "Style"] as const;
export function GajaPanel({ companion, memory, save, perform, close, pause, preview, message, status, mood, demo, stats, realm, ceremony }: {
  stats: {missions:number; medals:number; points:number; team?:string};
  realm: string; ceremony: () => void;
  companion: Companion; memory: Memory; save: (patch: Partial<Memory>) => void;
  perform: (name: Reaction) => void; close: () => void; pause: () => void; preview: () => void;
  message: string; status: string; mood: string; demo?: boolean;
}) {
  const [tab, setTab] = useState<typeof tabs[number]>("Ask");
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
        nickname:memory.nick || "Gaja", charm:memory.charm, realm}));
    } catch { setCardError(true); }
    finally { setMaking(false); }
  }
  const missions = getSortedMissions(companion.slugs);
  const upcoming = missions.find(m => (getEventWindow(m)?.end ?? 0) > now);
  const conflict = missions.find(a => missions.some(b => eventsOverlap(a,b)));
  const button = "rounded-lg bg-white/5 px-2 py-2.5 text-cyan-100 hover:bg-cyan-200/15 aria-pressed:bg-cyan-200 aria-pressed:text-slate-950";
  return <section aria-label="Gaja companion" data-lenis-prevent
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
      <strong className="truncate font-display text-base">{memory.nick || "Gaja"}</strong>
      <span className="text-amber-300">{stages[level-1]} · Lv {level}</span>
      <button className="p-2 text-cyan-200" onClick={close}>Done</button>
    </div>
    <p role="status" className="mb-2 text-center">{message || status}</p>
    <div className="flex justify-between border-y border-white/10">
      {tabs.map(t => <button key={t} className="py-2 text-slate-300 aria-pressed:text-cyan-200 aria-pressed:underline underline-offset-4" aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}
    </div>
    <div className="my-3 space-y-2">
      {tab === "Ask" && <GajaChat companion={companion} close={close} />}
      {tab === "Play" && <>
        <p className="text-center text-cyan-200">{mood} · Tap my ears or drag me around</p>
        <div className="grid grid-cols-2 gap-1">
        {games.map(game => <button key={game} className={button} onClick={() => perform(game)}>{game}</button>)}
        <button className={button} onClick={() => perform("Sleeping")}>Rest</button>
        <button className={button} onClick={preview}>Animation</button>
        {powers[realm] && <button className={button} onClick={() => perform(powers[realm][1])}>{powers[realm][0]}</button>}
        {companion.page === "results" && <button className={button + " col-span-2"} onClick={ceremony}>Preview ceremony</button>}
      </div></>}
      {tab === "Progress" && <>
        <p>{demo ? "Preview · " + stats.team : (companion.team || "Solo") + " · " + (companion.collegeName || "Festival visitor")}</p>
        {companion.page === "results" && <p className="text-cyan-200">{stats.missions} missions · {stats.medals} medals · {stats.points} trophy points</p>}
        <p>{memory.visits} {memory.visits === 1 ? "visit" : "visits"} · {memory.medals.length} podium finishes · {memory.best ? "Best college rank #" + memory.best : "Awaiting a rank"}</p>
        <p>{companion.confirmed.length} confirmed · {memory.scored.length} scored</p>
        <progress className="w-full accent-cyan-300" max={40} value={memory.stars + memory.bond} />
        <p>{memory.stars + memory.bond} stars · {level === 5 ? "Fully evolved" : level * 10 + " for " + stages[level]}</p>
        <p>{demo ? "Preview only. This demo won’t affect your stars." : "Earn a star for play, two per confirmed mission, four per result and six more for a medal. Saved on this device."}</p>
        {companion.page === "results" ? <button className={button+" w-full"} disabled={making} onClick={createCard}>
          {making ? "Creating…" : "My journey card"}
        </button> : <button className={button} onClick={() => companion.navigate("results")}>View results for journey card</button>}
        {cardError && <p role="alert">Couldn’t create the card. Try again.</p>}
      </>}
      {tab === "Guide" && <>
        <button className={button+" w-full"} onClick={() => {close();companion.replay();}}>Replay website tour</button>
        {conflict && <p>Time clash involving {conflict.title}. Check your schedule.</p>}
        {!missions.length && <p>Choose missions to see timings and venues here.</p>}
        {missions.map(m => <p key={m.slug}><strong className="text-cyan-200">{m === upcoming && "Next · "}{m.title}</strong> · {companion.confirmed.includes(m.slug) ? "Confirmed" : "Selected"}<br/>Day {m.day} · {formatTimeRange(m)} IST · {m.venue || "Venue TBA"}</p>)}
        <div className="grid grid-cols-2 gap-1">
          {(["events", "schedule", "venues", "results", "cart", "contact"] as const).map(page =>
            <button key={page} className={button + " capitalize"} onClick={() => { close(); companion.navigate(page); }}>{page === "events" ? "Missions" : page}</button>)}
        </div>
      </>}
      {tab === "Style" && <>
        <input aria-label="Pet nickname" placeholder="Gaja" maxLength={16} className="w-full rounded-lg bg-white/10 p-2" value={memory.nick} onChange={e => save({nick:e.target.value})}/>
        <select aria-label="Realm style" className="w-full rounded-lg bg-slate-800 p-2" value={memory.realm}
          onChange={e => save({realm:e.target.value})}>
          <option value="">Classic Gaja</option>
          {YGGDRASIL_REALMS.map(r => <option key={r.id} value={r.id}>{r.realmName} · {powers[r.id][0]}</option>)}
        </select>
        {memory.followSite && !demo && <button className={button+" w-full"} onClick={() => {close();companion.navigate("clubs");}}>Visit Nine Realms</button>}
        <div className="flex gap-1">{["None","🌸","🌙","🦋"].map(charm => <button key={charm} className={button + " flex-1"} aria-pressed={memory.charm === charm} onClick={() => save({charm})}>{charm}</button>)}</div>
        <label className="flex gap-2"><input type="checkbox" checked={memory.followSite} onChange={e => save({followSite:e.target.checked})}/> Follow me across festival pages</label>
        <div className="flex gap-1">{["Playful","Calm"].map(mode => <button key={mode} className={button + " flex-1"} aria-pressed={memory.mode === mode} onClick={() => save({mode})}>{mode}</button>)}</div>
      </>}
    </div>
    <button className="w-full border-t border-white/10 pt-2 font-bold text-cyan-200" onClick={pause}>Pause roaming</button>
    </>}
  </section>;
}
