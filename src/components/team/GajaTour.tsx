import { lessons, type Lesson } from "./gajaLessons";
import { useCallback, useLayoutEffect, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { PageRoute } from "@/types/navigation";
import { loadGaja } from "./GajaRig";
import { reactionPose, type Reaction } from "./gajaReactions";

type Stop = [PageRoute, string, string, Reaction];
const stops: Stop[] = [
  ["home", "Vanakkam, I’m Gaja!", "Scroll down for the opening story. I’ll meet you at the bottom.", "Home"],
  ["about", "About & highlights", "Find festival highlights and campus news here.", "Back"],
  ["clubs", "Nine Realms", "Each realm is a club with its own competitions.", "Nine Realms"],
  ["events", "Missions", "Choose competitions here. Once locked in Cart, they can’t be changed.", "Missions"],
  ["schedule", "Schedule", "Plan both days and check for clashes.", "Schedule"],
  ["venues", "Venues", "Explore the campus and locate each event.", "Venues"],
  ["register", "Registration", "Use the link or QR code to sign up. Keep your participant ID.", "Registration"],
  ["cart", "Mission Cart", "Review your solo and team entries here before locking them.", "Mission Cart"],
  ["results", "Results", "Follow your college’s rank. I’ll celebrate your wins!", "Results"],
  ["special", "Special appearance", "Look here for guest announcements.", "Special guest"],
  ["sponsors", "Sponsors", "Meet the partners behind TRACES.", "Sponsors"],
  ["contact", "Stay, FAQs & contact", "Find accommodation, FAQs and festival contacts.", "Point"],
  ["team", "Meet our team", "Let’s watch Ajay and Gokul’s story, then meet the crew.", "Team"],
  ["dashboard", "Participant login", "Log in to see the competitions you registered for.", "Profile"],
];
const teamStops: Stop[] = [
  stops[stops.length - 2],
  ["team", "The Valkyries", "Meet the testers who helped catch website bugs.", "Team"],
  ["team", "Student coordinators", "These students organise the festival.", "Confirmed"],
  ["team", "Faculty coordinators", "Meet the faculty who guide the festival.", "Sponsors"],
  ["team", "Mission coordinators", "These coordinators run your competitions.", "Back"],
];

const key = "traces:gaja:tour:27";
function firstVisit() {
  try { return !localStorage.getItem(key); } catch { return true; }
}
function remember() {
  try { localStorage.setItem(key, "seen"); } catch { /* Storage may be disabled. */ }
}

export function useGajaTour(page: PageRoute, intro: boolean, navigate: (page: PageRoute) => void) {
  const [step, setStep] = useState(-1);
  const [scene, setScene] = useState<"top"|"playing"|"end">("top");
  const [chapter, setChapter] = useState(0);
  const active = step >= 0 && stops[step]?.[0] === page;
  useEffect(() => {
    if (intro) return;
    if (step >= 0 && !active) setStep(-1);
    if (active && step === 0) remember();
  }, [active, intro, step]);

  useEffect(() => {
    if (intro || (page !== "home" && page !== "team")) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const end = document.documentElement.scrollHeight - innerHeight;
      const y = window.scrollY;
      if (page === "home") {
        setScene(end <= 2 || y >= end - 2 ? "end" : y > 5 ? "playing" : "top");
      } else {
        const qa = ScrollTrigger.getById("gaja-qa");
        const crew = ScrollTrigger.getById("gaja-crew");
        const roster = document.getElementById("team-roster");
        const reached = qa ? y >= qa.start - 4 : roster && roster.getBoundingClientRect().top < innerHeight * .35;
        let part = reached ? 1 : 0;
        if (crew && y >= crew.start - 3) {
          const progress = (y - crew.start) / (crew.end - crew.start);
          part = progress >= .87 ? 4 : progress >= .42 ? 3 : 2;
        } else if (!crew) {
          document.querySelectorAll<HTMLElement>("[data-tour-chapter]").forEach(layer => {
            if (layer.getBoundingClientRect().top < innerHeight * .35) part = Number(layer.dataset.tourChapter);
          });
        }
        setChapter(end > 0 && y >= end - 3 ? 4 : part);
        setScene(reached || (end > 0 && y >= end - 3) ? "end" : y > 5 ? "playing" : "top");
      }
    };
    const update = () => { if (!frame) frame = requestAnimationFrame(measure); };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    window.addEventListener("scroll",update,{passive:true,capture:true});
    window.addEventListener("resize",update);
    ScrollTrigger.addEventListener("refresh",update);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll",update,true);
      window.removeEventListener("resize",update);
      ScrollTrigger.removeEventListener("refresh",update);
      cancelAnimationFrame(frame);
    };
  }, [page, intro]);

  function go(index: number) {
    if (!stops[index]) { setStep(-1); return; }
    setStep(index);
    setChapter(0);
    setScene("top");
    navigate(stops[index][0]);
    window.scrollTo({top:0,behavior:"instant"});
  }
  return {
    active, step, scene, chapter, go,
    follow: (route: PageRoute) => {
      if (stops[step+1]?.[0] === route) go(step+1);
    },
    hidden: false,
    replay: () => go(0),
    finish: () => { remember(); setStep(-1); },
  };
}

function GuideArt({ reaction }: {reaction: Reaction}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    let alive = true, frame = 0;
    const start = performance.now();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    loadGaja().then(draw => {
      if (!alive) return;
      let last = 0;
      function paint(now: number) {
        if (!reduced) frame = requestAnimationFrame(paint);
        if (!reduced && now - last < 40) return;
        last = now;
        const time = reduced ? .65 : (now-start)/1000;
        const realm = document.querySelector<HTMLElement>("[data-gaja-realm]")?.dataset.gajaRealm;
        draw(ctx!, {...reactionPose(reaction,time),clock:time,realm});
      }
      paint(performance.now());
    }).catch(() => { /* The guide text remains usable if the sprite fails. */ });
    return () => { alive=false;cancelAnimationFrame(frame); };
  },[reaction]);
  return <canvas ref={canvas} width="320" height="320" aria-hidden="true" className="h-20 w-20 shrink-0 sm:h-24 sm:w-24"/>;
}

// Keep the real control clickable, including for keyboard and touch users.
function useSpotlight(selector: string, allowScroll: boolean, exit: () => void, lesson: Lesson | undefined, advance: () => void) {
  const speech = useRef<HTMLElement>(null);
  const [missing,setMissing] = useState(false);
  const ring = useRef<HTMLDivElement>(null);
  const exitRef = useRef(exit);
  exitRef.current = exit;
  useLayoutEffect(() => {
    const target = selector ? document.querySelector<HTMLElement>(selector) : null;
    const reading = lesson?.read ? document.querySelector<HTMLElement>(lesson.read) : null;
    const unavailable = !!selector && (!target || !target.getClientRects().length);
    setMissing(unavailable);
    if (unavailable && lesson?.optional) {
      const frame = requestAnimationFrame(advance);
      return () => cancelAnimationFrame(frame);
    }
    const root = document.getElementById("root");
    const disabled: HTMLElement[] = [];
    const disable = (el: HTMLElement) => {
      if (!el.inert) { el.inert = true; disabled.push(el); }
    };
    const dialog = target?.closest<HTMLElement>('[role="dialog"]');
    const area = dialog ?? reading ?? target;
    if (lesson?.viewer) {
      if (root) disable(root);
    } else if (area) {
      let node = area;
      while (node.parentElement && node !== root && node.parentElement !== document.body) {
        for (const sibling of Array.from(node.parentElement.children)) {
          if (sibling !== node && sibling instanceof HTMLElement) disable(sibling);
        }
        node = node.parentElement;
      }
      if (reading || dialog) {
        area.querySelectorAll<HTMLElement>("button,a,input,select").forEach(el=>{
          if (el !== target) disable(el);
        });
      }
      target?.focus({preventScroll:true});
      target?.setAttribute("aria-describedby","gaja-speech");
      const menu = target?.closest("#traces-navigation-sidebar");
      if (menu && target) menu.scrollTop = target.offsetTop - menu.clientHeight / 2;
    } else if (root) disable(root);

    const center = () => {
      if (!lesson || lesson.viewer || dialog || !area || area.tagName==="MAIN") return;
      area.scrollIntoView({block:area.offsetHeight > innerHeight * .7 ? "start" : "center",inline:"nearest",behavior:"instant"});
    };
    center();
    const frame = requestAnimationFrame(center);
    // Let React commit the destination dialog before measuring its controls.
    let pending = 0;
    // Backdrop dismissal and browser navigation can remove the expected button.
    const dismissed = new MutationObserver(()=>{
      if (target && !target.isConnected && !pending) pending = requestAnimationFrame(advance);
    });
    if (target && (dialog || lesson?.viewer)) {
      dismissed.observe(document.body,{childList:true,subtree:true});
    }
    const click = (event:MouseEvent) => {
      if (!pending && event.target instanceof Element && event.target.closest("button")) pending = requestAnimationFrame(advance);
    };
    if (lesson?.target) target?.addEventListener("click",click,true);
    const position = () => {
      if (!target || !ring.current) return;
      const r = target.getBoundingClientRect();
      if (speech.current && lesson) {
        const high = r.top > innerHeight * .52 || (r.height > innerHeight*.4 && r.top > 140);
        speech.current.style.top = high ? "4.5rem" : "";
        speech.current.style.bottom = high ? "auto" : "";
        speech.current.style.left = r.left < innerWidth*.4 && innerWidth > 740 ? "auto" : "";
        speech.current.style.right = r.left < innerWidth*.4 && innerWidth > 740 ? "1rem" : "";
      }
      Object.assign(ring.current.style,{
        top:r.top-4+"px",left:r.left-4+"px",width:r.width+8+"px",height:r.height+8+"px",
      });
    };
    position();
    const observer = new ResizeObserver(position);
    if (target) observer.observe(target);
    window.addEventListener("resize",position);
    window.addEventListener("scroll",position,true);
    document.addEventListener("animationend",position,true);
    const block = (e:Event) => {
      if (e instanceof WheelEvent && e.ctrlKey) return;
      if (e.cancelable) e.preventDefault();
      e.stopImmediatePropagation();
    };
    const keydown = (e:KeyboardEvent) => {
      if (e.key === "Escape") { block(e); exitRef.current(); }
      if (!allowScroll && ["ArrowUp","ArrowDown","PageUp","PageDown","Home","End"].includes(e.key)) block(e);
    };
    window.addEventListener("keydown",keydown,true);
    if (!allowScroll) {
      window.addEventListener("wheel",block,{capture:true,passive:false});
      window.addEventListener("touchmove",block,{capture:true,passive:false});
    }
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(pending);
      dismissed.disconnect();
      target?.removeEventListener("click",click,true);
      speech.current?.removeAttribute("style");
      disabled.forEach(el => { el.inert=false; });
      target?.removeAttribute("aria-describedby");
      observer.disconnect();
      window.removeEventListener("resize",position);
      window.removeEventListener("scroll",position,true);
      document.removeEventListener("animationend",position,true);
      window.removeEventListener("keydown",keydown,true);
      window.removeEventListener("wheel",block,true);
      window.removeEventListener("touchmove",block,true);
    };
  },[selector,allowScroll,lesson,advance]);
  return {ring,speech,missing};
}

export function GajaTour({tour,signedIn,menuOpen,onExit}: {
  tour:ReturnType<typeof useGajaTour>; signedIn:boolean; menuOpen:boolean; onExit:()=>void;
}) {
  const {step,scene,chapter} = tour;
  const [playing,setPlaying] = useState(false);
  const page = stops[step][0];
  const team = page === "team";
  const scrolling = page === "home" && scene !== "end";
  const story = team && chapter < 4;
  const last = page === "dashboard";
  const next = stops[step+1];
  const dock = next && ["clubs","events","schedule","cart","results","dashboard"].includes(next[0]);
  const [task,setTask] = useState(0);
  const [compact,setCompact] = useState(false);
  const [hint,setHint] = useState(false);
  const lesson = lessons[page]?.[task];
  const advance = useCallback(()=>{
    setTask(n=>n+1);
    setCompact(false);
    setHint(false);
  },[]);
  const selector = lesson ? lesson.target ?? "" : scrolling || story || last ? "" : dock || menuOpen
    ? '[data-tour-route="'+next[0]+'"]' : '[aria-controls="traces-navigation-sidebar"]';
  const {ring,speech,missing} = useSpotlight(selector, scrolling || story || !!lesson, onExit,lesson,advance);
  const [,title,body,reaction] = team ? teamStops[chapter] : stops[step];
  const destination = team ? "Profile" : next?.[1];
  useEffect(() => {
    if (!playing || !team) return;
    let frame = 0;
    const start = scrollY;
    const qa = ScrollTrigger.getById("gaja-qa");
    const crew = ScrollTrigger.getById("gaja-crew");
    const end = document.documentElement.scrollHeight - innerHeight;
    const topOf = (selector:string) => {
      const element = document.querySelector(selector);
      return element ? start + element.getBoundingClientRect().top : end;
    };
    const destinations = [
      qa ? qa.start + .83*(qa.end-qa.start) : topOf("#team-roster"),
      crew?.start ?? topOf('[data-tour-chapter="2"]'),
      crew ? crew.start + .55*(crew.end-crew.start) : topOf('[data-tour-chapter="3"]'),
      crew ? end : topOf('[data-tour-chapter="4"]'),
    ];
    const destination = Math.min(end, destinations[chapter]);
    const duration = chapter === 0 ? Math.max(1800,15500*(destination-start)/Math.max(1,destination)) : 1800;
    const begin = performance.now();
    const stop = () => setPlaying(false);
    function advance(now:number) {
      const t = Math.min(1,(now-begin)/duration);
      window.scrollTo({top:start+(destination-start)*(chapter===0 ? t : t*t*(3-2*t)),behavior:"instant"});
      if (t < 1) frame=requestAnimationFrame(advance);
      else stop();
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      window.scrollTo({top:destination,behavior:"instant"});
      stop();
      return;
    }
    frame=requestAnimationFrame(advance);
    window.addEventListener("wheel",stop,{passive:true});
    window.addEventListener("touchmove",stop,{passive:true});
    window.addEventListener("keydown",stop);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("wheel",stop);
      window.removeEventListener("touchmove",stop);
      window.removeEventListener("keydown",stop);
    };
  },[playing,team]);


  const action = "rounded-full bg-[#103439] px-3 py-1 text-xs font-bold text-[#93ffe0] ring-1 ring-[#93ffe0]/50";
  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[200]">
      {selector && !lesson?.viewer && <div ref={ring} aria-hidden="true" className={"fixed border-2 border-[#ffdc83] "+(missing?"invisible ": "")+(lesson?"rounded-xl":"rounded-full")}
        style={{boxShadow:"0 0 0 150vmax rgba(0,5,14,.4),0 0 24px #ffc450, inset 0 0 12px #ffce6044"}}>
        <span className="absolute -inset-1 rounded-[inherit] border border-amber-100 motion-safe:animate-pulse"/>
        <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-base text-amber-200 motion-safe:animate-bounce">▼</span>
      </div>}
      <button
        type="button"
        onClick={onExit}
        className="pointer-events-auto fixed top-20 left-1/2 z-[160] -translate-x-1/2 cursor-pointer rounded-full border-2 border-amber-300 bg-slate-950/95 px-5 py-2 text-xs font-bold tracking-wide text-amber-200 uppercase shadow-[0_0_24px_rgba(252,211,77,0.5),0_8px_24px_rgba(0,0,0,0.9)] transition hover:scale-105 hover:bg-amber-300 hover:text-slate-950"
      >
        {last ? "Finish tour" : "Skip tour ×"}
      </button>
      {playing || tour.hidden ? team && <button className={action+" pointer-events-auto fixed bottom-28 left-4"}
        onClick={()=>setPlaying(!playing)}>{playing ? "Pause story" : "Continue story"}</button> :
      <aside ref={speech} aria-label="Gaja website tour"
        className={"fixed flex flex-col items-start gap-1 "+(menuOpen ? "bottom-3 left-2" : "bottom-[max(6rem,calc(env(safe-area-inset-bottom)+5rem))] left-3 sm:left-6")}>
        <div id="gaja-speech" hidden={compact} role="status" className="relative max-w-[min(15rem,85vw)] rounded-2xl rounded-bl-sm border border-[#e6bf66]/60 bg-[#050b19]/95 px-3 py-2 text-[13px] leading-[1.4] text-[#fff0c7] shadow-lg">
          {lesson ? <>{lesson.text}
            {lesson.quiz ? <div className="pointer-events-auto mt-2 flex flex-wrap gap-2">
              {lesson.quiz.options.map((option,index)=><button key={option} className={action}
                onClick={()=>index===lesson.quiz?.correct ? advance() : setHint(true)}>{option}</button>)}
              {hint && <span className="text-cyan-100">{lesson.quiz.hint}</span>}
            </div> : (lesson.read || missing) && <button className={action+" pointer-events-auto mt-2 block"} onClick={advance}>
              {missing ? "Skip unavailable step" : "Got it"}</button>}</> :
            menuOpen ? null : page === "home" ? scrolling ? <>{title} {body}</> : "You made it! Let’s explore." :
            last && signedIn ? "Your profile shows your registered competitions." :
            <><strong>{title}</strong> · {body}</>}
          {!lesson && selector && <span className="block font-semibold text-[#8df5d8]">
            {menuOpen ? "Choose "+destination+"." : dock ? "Tap the glowing "+destination+" icon." : "Open the menu for "+destination+"."}
          </span>}
          {story && <button className={action+" pointer-events-auto mt-2 block"} onClick={()=>setPlaying(true)}>
            {chapter===0 ? "Play story" : teamStops[chapter+1][1]}</button>}
          {last && !signedIn && <button className={action+" pointer-events-auto mt-2 block"} onClick={()=>{
            onExit();
            requestAnimationFrame(()=>document.getElementById("asm-pid")?.focus());
          }}>Log in</button>}
        </div>
        {lesson ? <button className="pointer-events-auto rounded-full" aria-label={compact?"Show hint":"Hide hint"}
          aria-expanded={!compact} aria-controls="gaja-speech" onClick={()=>setCompact(v=>!v)}>
          <GuideArt reaction={reaction}/>
        </button> : <GuideArt reaction={reaction}/>}
      </aside>}
    </div>,document.body);
}
