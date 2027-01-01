import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { type CollegeStanding, type PublishedEventResult } from "@/lib/scoresStore";
import { eventsData } from "@/data/events";
import { getEventWindow, getSortedMissions } from "@/lib/missionSchedule";
import { GajaPanel, levelFor, readMemory, type Companion, type Memory } from "./GajaPanel";
import { powers, realmFor } from "./gajaRealms";
import { loadGaja, type GajaPose } from "./GajaRig";
import { footing, measurePath } from "./gajaPath";
import { reactionPose, type Reaction } from "./gajaReactions";

const ease = (n: number) => {
  const t = Math.max(0, Math.min(1, n));
  return t * t * (3 - 2 * t);
};

interface PetProps {
  companion: Companion;
  leaderboard: CollegeStanding[];
  results?: PublishedEventResult[];
  demo?: boolean;
  tracked?: string;
}

export function GajaPet(props: PetProps) {
  const { user, page } = props.companion;
  const [memory, setMemory] = useState(() => readMemory(user));
  const enabled = true;
  const save = useCallback((patch: Partial<Memory>) => {
    setMemory(m => ({ ...m, ...patch }));
  }, []);
  useEffect(() => {
    if (props.demo) return;
    try { localStorage.setItem("gaja:v1:" + user, JSON.stringify(memory)); }
    catch { /* Private browsing may only allow in-memory progress. */ }
  }, [memory, user, enabled, props.demo]);
  if (!enabled) return null;
  return <ActivePet {...props} memory={memory} save={save} />;
}

// Preserve Aira's roaming position across page/tab switches and modal toggles
let savedRoam: { x: number; direction: number; altitude: number; hover: { x: number; baseAltitude: number } | null } | null = null;

function ActivePet({ companion, leaderboard, results = [], demo, tracked, memory, save }:
  PetProps & {memory: Memory; save: (patch: Partial<Memory>) => void}) {
  const dragged = useRef(false);
  const target = useRef<HTMLElement | null>(null);
  const style = useRef(memory);
  const [liveRealm, setLiveRealm] = useState("");
  useEffect(() => {
    if (companion.page !== "clubs") return;
    const globe = document.querySelector<HTMLElement>("[data-gaja-realm]");
    if (!globe) return;
    const update = () => setLiveRealm(globe.dataset.gajaRealm ?? "");
    update();
    const observer = new MutationObserver(update);
    observer.observe(globe, {attributes:true, attributeFilter:["data-gaja-realm"]});
    return () => observer.disconnect();
  }, [companion.page]);
  const realm = memory.realm || liveRealm;
  const activeRealmConfig = realmFor(realm);
  const activeRealm = useRef(realm);
  useEffect(() => { activeRealm.current = realm; }, [realm]);
  useEffect(() => { style.current = memory; }, [memory]);
  const collegeName = tracked ?? companion.collegeName;
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [message, setMessage] = useState("");
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  useEffect(() => { pausedRef.current = paused; }, [paused]);
  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: PointerEvent) => {
      if (host.current && !host.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", handleOutside, true);
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("pointerdown", handleOutside, true);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [open]);
  const last = useRef<{college: string; rank: number; points: number} | null>(null);
  const greet = useRef<(text: string, reaction?: Reaction) => void>(() => {});
  const college = collegeName?.trim().toLowerCase();
  const index = leaderboard.findIndex(row => row.collegeName.trim().toLowerCase() === college);
  const row = leaderboard[index];
  const points = row?.trophyPoints;
  const rank = index + 1;
  const gap = leaderboard[0]?.trophyPoints - (points ?? 0);
  const status = row ? row.collegeName + " · #" + rank + " · " + points + " pts"
    : companion.team || (companion.page === "results" ? "Waiting for results." : "Explore the Nine Realms");
  const welcome = useRef<Reaction>(memory.visits ? "Back" : "Home");
  const visited = useRef(false);
  const seen = useRef(new Set<string>());
  const published = useRef<Set<string> | null>(null);
  const notified = useRef(new Set<string>());
  const team = companion.team?.trim().toLowerCase();
  const ownResults = results.flatMap(({event, sortedEntries}) => {
    const entry = sortedEntries.find(e => !demo && companion.user !== "guest" && e.collegeName.trim().toLowerCase() === college &&
      (e.teamName.trim().toLowerCase() === team || e.id === companion.user || e.teamName.endsWith("(" + companion.user + ")")));
    return entry ? [{slug:event.slug, rank:entry.rank, title:event.title}] : [];
  });
  function ceremony() {
    const winner = leaderboard[0]?.collegeName;
    target.current = document.querySelector('[data-gaja-rank="1"]');
    greet.current("Champions · " + (winner || "Victory dance"), "Ceremony");
  }
  useEffect(() => {
    if (!ready || visited.current || demo) return;
    visited.current = true;
    save({ visits: memory.visits + 1 });
    if (memory.mode === "Playful") {
      greet.current("Vanakkam! I’m Aira.", "Home");
    }
  }, [ready]);

  useEffect(() => {
    if (demo || companion.user === "guest") return;
    const missions = [...new Set([...memory.missions, ...companion.confirmed])];
    const medals = [...new Set([...memory.medals, ...ownResults.filter(r => r.rank).map(r => r.slug)])];
    const scored = [...new Set([...memory.scored, ...ownResults.map(r => r.slug)])];
    const best = row ? Math.min(rank, memory.best || rank) : memory.best;
    const stars = missions.length * 2 + scored.length * 4 + medals.length * 6;
    if (stars !== memory.stars || best !== memory.best) save({missions, medals, scored, stars, best});
  }, [companion.confirmed, results, rank, team, memory]);

  useEffect(() => {
    if (!ready) return;
    const added = results.find(r => published.current && !published.current.has(r.event.slug));
    published.current = new Set(results.map(r => r.event.slug));
    const pointToResult = () => {
      if (!added || demo) return;
      target.current = document.getElementById("mission-result-" + added.event.slug);
      greet.current(added.event.title + " results are in!", "Point");
    };
    if (!college || points === undefined) {
      last.current = null;
      pointToResult();
      return;
    }
    const prev = last.current;
    last.current = {college, rank, points};
    const newWin = ownResults.find(r => r.rank === 1 && !seen.current.has(r.slug));
    const completed = companion.confirmed.length > 0 && companion.confirmed.every(slug => ownResults.some(r => r.slug === slug));
    for (const entry of ownResults) if (entry.rank === 1) seen.current.add(entry.slug);
    if (!prev || prev.college !== college) {
      if (added && !demo) {
        target.current = document.querySelector('[data-gaja-rank="' + rank + '"]');
        greet.current(status, points === 0 ? "First steps" : newWin ? "Award" : rank === 1 ? "First place" : rank === 2 ? "Silver" : rank === 3 ? "Bronze" : "Results");
      }
      return;
    }
    if (prev.rank === rank && prev.points === points && !newWin && !(completed && added)) return pointToResult();
    target.current = document.querySelector('[data-gaja-rank="' + rank + '"]');
    if (rank < prev.rank) greet.current("Your college climbed to #" + rank + "!", rank === 1 ? "First place" : rank === 2 ? "Silver" : rank === 3 ? "Bronze" : "Rank up");
    else if (rank > prev.rank) greet.current("Now #" + rank + ". We can bounce back!", "Comeback");
    else if (points > prev.points) greet.current("+" + (points - prev.points) + " trophy points!", "Points gained");
    if (demo) return;
    const timer = window.setTimeout(() => {
      if (completed && !notified.current.has("finale")) {
        notified.current.add("finale");
        greet.current("All your missions scored!", "Finale");
      } else if (newWin) greet.current("You won " + newWin.title + "!", "Award");
      else if (gap > 0 && gap <= 30) greet.current(Number(gap.toFixed(2)) + " points to tie the leader!", "So close");
      else pointToResult();
    }, 4300);
    return () => clearTimeout(timer);
  }, [college, points, rank, ready, results, team]);

  // There is no separate championship publication flag in the score store.
  useEffect(() => {
    if (!ready || demo || !leaderboard[0]?.trophyPoints || results.length !== eventsData.length) return;
    const key = "gaja:ceremony:27:" + companion.user;
    if (notified.current.has(key)) return;
    try { if (localStorage.getItem(key)) return; } catch { /* Session only */ }
    const timer = window.setTimeout(() => {
      notified.current.add(key);
      try { localStorage.setItem(key, "seen"); } catch { /* Session only */ }
      ceremony();
    }, 8400);
    return () => clearTimeout(timer);
  }, [ready, demo, leaderboard, results.length]);

  useEffect(() => {
    if (!ready || demo || !companion.confirmed.length) return;
    const check = () => {
      const missions = getSortedMissions(companion.confirmed);
      for (const mission of missions) {
        const start = getEventWindow(mission)?.start;
        if (!start || notified.current.has(mission.slug) || document.hidden) continue;
        const minutes = Math.ceil((start - Date.now()) / 60000);
        if (minutes > 0 && minutes <= 30) {
          notified.current.add(mission.slug);
          greet.current(mission.title + " in " + minutes + " min · " + (mission.venue || "Check schedule"), "Countdown");
          break;
        }
      }
    };
    check();
    const timer = window.setInterval(check, 30000);
    return () => clearInterval(timer);
  }, [ready, companion.confirmed, demo]);

  useEffect(() => {
    const el = host.current!;
    const ctx = canvas.current!.getContext("2d");
    if (!ctx) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let cancelled = false;
    let frame = 0;
    let dismiss = 0;
    let time = 0, distance = 0, rest = 0, greeting = -10;
    let previous = performance.now();
    let path = measurePath(el.offsetWidth);
    let x = savedRoam ? savedRoam.x : 0;
    let direction = savedRoam ? savedRoam.direction : 1;
    let nextMeasure = 0;
    let altitude = savedRoam ? savedRoam.altitude : path.low;
    let active: Reaction = "Home";
    let turn = 1;
    let hovered = false;
    let staticPose = -1;
    let showing = false;
    let lastInput = performance.now(), nextPlay = 10, sleeping = false;
    let drag: {id: number; x: number; y: number; left: number; bottom: number} | null = null;
    let perch: {x:number; y:number; start:number; fromX:number; fromY:number; peek:boolean; glideDur?: number; isRoamingFlight?: boolean} | null = null;
    let hover: {x: number; baseAltitude: number} | null = savedRoam?.hover ?? null;
    let cursorX = -1000, cursorY = -1000, curiosity = 0;
    let act = 0;
    const mascot = canvas.current!.parentElement!;
    function activity(e: Event) {
      lastInput = performance.now();
      if (e instanceof PointerEvent && e.pointerType === "mouse") {
        cursorX = e.clientX;
        cursorY = e.clientY;
      }
    }
    function down(e: PointerEvent) {
      if (e.button !== 0 || !e.isPrimary) return;
      dragged.current = false;
      drag = {id:e.pointerId, x:e.clientX, y:e.clientY, left:x, bottom:altitude};
      mascot.setPointerCapture(e.pointerId);
    }
    function move(e: PointerEvent) {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!dragged.current && Math.hypot(dx,dy) < 6) return;
      dragged.current = true;
      perch = null;
      hover = null;
      x = Math.max(0, Math.min(path.end, drag.left + dx));
      altitude = Math.max(footing(path,x).height, Math.min(innerHeight - path.size, drag.bottom - dy));
      position();
    }
    function release() {
      if (drag && dragged.current) {
        if (altitude > footing(path, x).height + 12) {
          hover = { x, baseAltitude: altitude };
          rest = time + 1.2;
        } else {
          hover = null;
        }
        perch = null;
      }
      drag = null;
    }
    function visit(node: HTMLElement, peek = false, victory = false) {
      const rect = node.getBoundingClientRect();
      const isRow = node.hasAttribute("data-gaja-rank");
      const top = victory ? Math.min(innerHeight - 130, Math.max(path.size + 110, rect.top)) : rect.top;
      const y = innerHeight - top - (peek ? path.size * 0.54 : 0);
      if (!victory && (rect.top < path.size + 65 || rect.top > innerHeight - 85)) return;
      const dest = Math.max(0, Math.min(path.end, isRow ? rect.left - path.size : rect.right - path.size * 1.2));
      if (y <= footing(path,dest).height) return;
      perch = {x:dest, y, fromX:x, fromY:altitude, start:time, peek};
      direction = isRow ? 1 : -1;
      rest = time + 3.4;
    }
    function scroll() {
      lastInput = performance.now();
      perch = null;
    }
    mascot.addEventListener("pointerdown", down);
    mascot.addEventListener("pointermove", move);
    mascot.addEventListener("lostpointercapture", release);
    window.addEventListener("pointermove", activity);
    window.addEventListener("pointerdown", activity);
    window.addEventListener("keydown", activity);
    window.addEventListener("scroll", scroll, {passive:true});
    function paint(pose: GajaPose) {
      const level = levelFor(style.current);
      const dx = cursorX - x - path.size / 2;
      const dy = cursorY - innerHeight + altitude + path.size * 0.68;
      const looking = !reduced.matches && Math.hypot(dx,dy) < 320;
      const current = activeRealm.current;
      if (pose.stand && !pose.hammer && !pose.trophy && pose.expression !== "sleep") {
        const beat = Math.sin((pose.elapsed ?? 0)*7);
        if (current === "muspelheim" && pose.prop === "🔮") pose.prop = "🔥";
        if (current === "midgard") pose.lean = beat*.12*pose.stand;
        if (current === "jotunheim") pose.sit = Math.max(0,beat)*pose.stand;
        if (current === "vanaheim" && pose.expression === "love") pose.icon = "🌸";
        if (current === "helheim") pose.breath = beat*4;
      }
      return {...pose, level, realm:current, charm:style.current.charm, clock:time,
        flipX: (turn > 0 ? -1 : 1) * (0.8 + 0.2 * Math.abs(turn)),
        lookX: looking ? Math.tanh(dx/75) * (turn > 0 ? -1 : 1) : 0,
        lookY: looking ? Math.tanh(dy/75) : 0 };
    }
    function position() {
      // The lowest toe in the atlas sits about 7% above the canvas edge.
      const clampedAlt = Math.max(0, Math.min(innerHeight - path.size, altitude));
      const y = path.size * 0.07 - clampedAlt;
      const room = innerHeight + y - path.size - 8;
      const below = room < 240 && clampedAlt > room + 22;
      el.style.setProperty("--menu-height", (below ? clampedAlt - 22 : room) + "px");
      el.style.setProperty("--panel-top", below ? "100%" : "auto");
      el.style.setProperty("--panel-bottom", below ? "auto" : "100%");
      el.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      const center = x + path.size / 2;
      const edge = Math.min(150, innerWidth / 2);
      el.style.setProperty("--picker", Math.max(edge - center, Math.min(0, innerWidth - edge - center)) + "px");
      el.style.setProperty("--bubble", Math.max(100 - center, Math.min(0, innerWidth - 100 - center)) + "px");
    }
    function place() {
      perch = null;
      path = measurePath(el.offsetWidth);
      x = Math.min(x, path.end);
      if (hover) {
        hover.x = Math.min(hover.x, path.end);
        hover.baseAltitude = Math.min(innerHeight - path.size, hover.baseAltitude);
        x = hover.x;
        altitude = hover.baseAltitude;
      } else {
        altitude = footing(path, x).height;
      }
      position();
    }
    function enter(event: PointerEvent) { hovered = event.pointerType === "mouse"; }
    function leave() { hovered = false; }
    function resetClock() { previous = performance.now(); }
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    window.addEventListener("resize", place);
    document.addEventListener("visibilitychange", resetClock);
    place();
    greet.current = (text, reaction = "Home") => {
      if (target.current && !reduced.matches && style.current.mode === "Playful") {
        visit(target.current, false, reaction === "Ceremony");
        target.current.animate([{backgroundColor:"#50dfc335"}, {backgroundColor:"transparent"}], {duration:2400});
      }
      target.current = null;
      if (perch) perch.peek = false;
      active = reaction;
      greeting = time;
      showing = true;
      setMessage(text);
      clearTimeout(dismiss);
      dismiss = window.setTimeout(() => {
        showing = false;
        setMessage("");
      }, reaction === "Ceremony" ? 6100 : reaction === "Hammer" ? 4500 : 3200);
    };
    loadGaja().then(draw => {
      if (cancelled) return;
      setReady(true);
      function tick(now: number) {
        frame = requestAnimationFrame(tick);
        const delta = now - previous;
        if (delta < 32 || document.hidden) return;
        previous = now;
        // The navigation can collapse without triggering a window resize.
        if (now >= nextMeasure) {
          path = measurePath(el.offsetWidth);
          nextMeasure = now + 160;
          x = Math.min(x, path.end);
        }
        const dt = Math.min(delta / 1000, 0.08);
        time += dt;
        const calm = style.current.mode === "Calm";
        if (!perch?.peek) ctx!.canvas.style.clipPath = "";
        if (drag && dragged.current) {
          draw(ctx!, paint({flight:1, wingBeat:time * 15}));
          return;
        }
        if (reduced.matches) {
          if (!perch && !hover) altitude = footing(path, x).height;
          position();
        if (showing) savedRoam = { x, direction, altitude, hover };
          const stand = Number(showing);
          if (staticPose !== stand || showing) draw(ctx!, paint(stand ? reactionPose(active, 0.5) : {}));
          staticPose = stand;
          return;
        }
        staticPose = -1;
        const playful = !calm && !pausedRef.current && !showing && !perch && !drag && !hover;
        const onFloor = footing(path, x).flight < 0.02;
        const sleepy = (playful && now - lastInput > 45000 && onFloor);
        if (sleepy) {
          sleeping = true;
          position();
        if (showing) savedRoam = { x, direction, altitude, hover };
          draw(ctx!, paint({...reactionPose("Sleeping",time), sit:1}));
          return;
        }
        if (sleeping) {
          sleeping = false;
          if (!showing) greet.current("Good to see you!", "Stretch");
        }
        if (playful && time >= nextPlay && onFloor && !hovered && !sleeping) {
          nextPlay = time + 10 + Math.random() * 6;
          if (Math.random() < 0.45 && innerHeight > path.size * 2.5) {
            const destX = Math.random() * Math.max(0, path.end);
            const minAlt = footing(path, destX).height + 55;
            const maxAlt = Math.max(minAlt + 20, innerHeight - path.size - 90);
            const destY = minAlt + Math.random() * (maxAlt - minAlt);
            const dist = Math.hypot(destX - x, destY - altitude);
            const glideDur = Math.max(2.8, Math.min(5.2, dist / 150));
            direction = destX >= x ? 1 : -1;
            perch = {
              x: destX,
              y: destY,
              fromX: x,
              fromY: altitude,
              start: time,
              peek: false,
              glideDur,
              isRoamingFlight: true,
            };
            rest = time + glideDur + 0.6;
          } else {
            const randomPool: Reaction[] = [
              "Feed",
              "Pet",
              "Tickle",
              "Trunk toss",
              "Trick",
              "Hammer",
              "Sleeping",
            ];
            const realmPower = powers[activeRealm.current];
            if (realmPower) randomPool.push(realmPower[1]);
            const choice = randomPool[Math.floor(Math.random() * randomPool.length)];
            greet.current("", choice);
          }
        }
        const near = Math.hypot(cursorX - x - path.size / 2, cursorY - innerHeight + altitude + path.size / 2);
        const age = time - greeting;
        const duration = active === "Ceremony" ? 6 : active === "Hammer" ? 4.4 : 3.15;
        const up = ease(age / 0.48) * ease((duration - age) / 0.54);
        if (perch) {
          if (perch.isRoamingFlight) {
            const flightDur = perch.glideDur ?? 3.2;
            if (time - perch.start >= flightDur + 1.2) {
              // Smoothly glide down to the floor or onward to another random spot
              const targetX = Math.random() < 0.45 ? Math.random() * Math.max(0, path.end) : x;
              const landY = footing(path, targetX).height;
              const dist = Math.hypot(targetX - x, landY - altitude);
              const landDur = Math.max(2.4, Math.min(4.2, dist / 145));
              if (Math.abs(altitude - landY) > 12) {
                direction = targetX >= x ? 1 : -1;
                perch = {
                  x: targetX,
                  y: landY,
                  fromX: x,
                  fromY: altitude,
                  start: time,
                  peek: false,
                  glideDur: landDur,
                  isRoamingFlight: false,
                };
              } else {
                perch = null;
              }
            }
          } else if (perch.glideDur) {
            if (time - perch.start >= perch.glideDur) {
              x = perch.x;
              altitude = perch.y;
              perch = null;
              nextPlay = time + 8 + Math.random() * 5;
            }
          } else if (time - perch.start > Math.max(3.4, duration)) {
            perch = null;
          }
        }
        const airborne = !onFloor || !!hover || (!!drag && altitude > footing(path, x).height + 6);
        const idle = (calm && !airborne) || pausedRef.current || perch || drag || hover || age < duration + 0.1 ||
          (!airborne && (hovered || el.querySelector(":focus-visible") || time < rest));
        let speed = 0;
        if (!idle) {
          const destination = direction > 0 ? path.end : 0;
          const remaining = Math.abs(destination - x);
          if (remaining < 1) {
            x = destination;
            rest = time + 1.35;
            direction *= -1;
          } else {
            speed = Math.min(1, 0.25 + remaining / 44, ease((time - rest) / 0.36));
            const travel = Math.min(remaining, speed * path.size * (airborne ? 1.18 : 0.81) * dt);
            x += direction * travel;
            distance += travel / path.size;
          }
        }
        if (active === "Hammer" && age < 1.35 && !perch && !drag && near < path.size * 2.5) {
          const deltaX = cursorX - x - path.size / 2;
          if (Math.abs(deltaX) > path.size * 0.35) {
            direction = Math.sign(deltaX);
            x = Math.min(path.end, Math.max(0, x + direction * dt * path.size * .62));
          }
        }
        const surface = footing(path, x);
        let flight = 0;
        if (hover) {
          x = hover.x;
          altitude = hover.baseAltitude + Math.sin(time * 2.6) * 7;
          flight = 1;
        } else if (drag) {
          flight = altitude > surface.height + 6 ? 1 : 0;
        } else if (perch) {
          const glideDur = perch.glideDur ?? 0.75;
          const rawT = (time - perch.start - (active === "Ceremony" ? 0.35 : 0)) / glideDur;
          const t = ease(rawT);
          const smoothT = t * t * (3 - 2 * t);
          x = perch.fromX + smoothT * (perch.x - perch.fromX);
          const arc = perch.glideDur ? 48 : 35;
          const bob = perch.isRoamingFlight && rawT >= 1 ? Math.sin(time * 2.8) * 8 : 0;
          altitude =
            perch.fromY +
            smoothT * (perch.y - perch.fromY) +
            Math.sin(smoothT * Math.PI) * arc +
            bob;
          flight = perch.glideDur ? 1 : Math.sin(smoothT * Math.PI);
        } else {
          const correction = surface.height - altitude;
          altitude += Math.sign(correction) * Math.min(Math.abs(correction), dt * 150);
          flight = Math.max(surface.flight, ease(Math.abs(surface.height - altitude) / 26));
        }
        ctx!.canvas.style.clipPath = perch?.peek && time - perch.start > 0.75 ? "inset(0 0 60% 0)" : "";
        speed *= 1 - flight;
        turn += (direction - turn) * Math.min(1, dt * 7);
        position();
        if (showing) savedRoam = { x, direction, altitude, hover };
        const step = distance * 12;
        const lift = Math.sin(step) * speed;
        const blink = Math.max(0, Math.sin(time * 1.67)) ** 200;
        const flap = 0.21 + 0.16 * Math.sin(time * 3);
        const seated = !airborne && !perch && !pausedRef.current && (x < 1 || x > path.end - 1) && time < rest;
        draw(ctx!, paint(up > 0 ? {...reactionPose(active, age, up), ...(flight > 0 ? {flight, wingBeat:time*15} : {})} : {
          flight, wingBeat: time * 15,
          crystal: 0.13 + flight * 0.72,
          foreL: Math.max(0, lift), hindR: Math.max(0, lift),
          foreR: Math.max(0, -lift), hindL: Math.max(0, -lift),
          stride: Math.cos(step) * speed * 0.14,
          breath: Math.sin(time * 2.7) + Math.abs(lift) * 1.5,
          head: Math.sin(time * 2) * 0.31,
          trunk: 0.23 * Math.sin(time * 3) + flight * 0.38,
          earL: flap, earR: flap + 0.12 * Math.sin(time * 3.7),
          sit: seated ? ease((rest-time)*2) * ease((1.35-rest+time)*2) : 0,
          blinkL: blink, blinkR: blink,
          tail: Math.sin(time * 3.5) * 0.65,
        }));
      }
      frame = requestAnimationFrame(tick);
    }).catch(() => setReady(false));
    return () => {
      cancelled = true;
      mascot.removeEventListener("pointerdown", down);
      mascot.removeEventListener("pointermove", move);
      mascot.removeEventListener("lostpointercapture", release);
      window.removeEventListener("pointermove", activity);
      window.removeEventListener("pointerdown", activity);
      window.removeEventListener("keydown", activity);
      window.removeEventListener("scroll", scroll);
      cancelAnimationFrame(frame);
      clearTimeout(dismiss);
      window.removeEventListener("resize", place);
      document.removeEventListener("visibilitychange", resetClock);
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);

  return createPortal(
    <div ref={host} className="fixed left-0 z-[70] hidden w-20 sm:w-28 md:block lg:w-32"
      style={{ bottom: 0, visibility: ready ? "visible" : "hidden" }}>
      <div
        role="button"
        tabIndex={0}
        aria-label={open ? "Close Aira options" : "Open Aira options"}
        aria-expanded={open}
        onClick={() => {
          if (dragged.current) {
            dragged.current = false;
            return;
          }
          setOpen((prev) => !prev);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpen((prev) => !prev);
          }
        }}
        className="relative block cursor-pointer touch-none aspect-square w-full rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
      >
        <canvas
          ref={canvas}
          width="576"
          height="288"
          style={
            activeRealmConfig
              ? {
                  filter: `drop-shadow(0 0 14px ${activeRealmConfig.primaryColor}) drop-shadow(0 0 28px ${activeRealmConfig.secondaryColor}80)`,
                }
              : undefined
          }
          className="pointer-events-none absolute top-0 -left-1/2 h-full w-[200%] max-w-none"
        />
      </div>
      {open ? (
        <GajaPanel
          companion={companion}
          memory={memory}
          save={save}
          perform={(reaction) => {
            save({ bond: memory.bond + 1 });
            greet.current("", reaction);
          }}
          onSelectRealm={(id) => {
            save({ realm: id });
            const p = powers[id];
            if (p) {
              const info = realmFor(id);
              greet.current(`${info?.realmName ?? id.toUpperCase()} · ${p[0]}!`, p[1]);
            } else {
              greet.current("Classic Aira!", "Home");
            }
          }}
          close={() => setOpen(false)}
          paused={paused}
          pause={() => {
            setPaused((prev) => {
              const next = !prev;
              pausedRef.current = next;
              return next;
            });
          }}
          preview={() => greet.current("Ta-da!", "Trick")}
          message={message}
          status={status}
          mood={memory.mode}
          demo={demo}
          stats={{
            missions: companion.confirmed.length,
            medals: ownResults.filter((r) => r.rank).length,
            points: points ?? 0,
            team: companion.team,
          }}
          realm={realm}
          ceremony={ceremony}
        />
      ) : (
        message && (
          <div role="status" className="pointer-events-none absolute bottom-full left-1/2 w-48 rounded-2xl border border-amber-200/40 bg-slate-950/95 px-3 py-2 text-center text-xs text-amber-100"
            style={{ transform: "translateX(calc(-50% + var(--bubble)))" }}>{message}</div>
        )
      )}
    </div>, document.body);
}
