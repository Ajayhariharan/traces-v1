import { useRef, useState } from "react";
import { eventsData } from "@/data/events";
import { answerHelpDeskQuestion, type HelpDeskAction } from "@/lib/helpdesk";
import type { Companion } from "./GajaPanel";

type Exchange = { question: string; text: string; actions: HelpDeskAction[] };

function answer(question: string, companion: Companion): Exchange {
  if (/^my (events|missions|competitions)\??$/i.test(question)) {
    const names = eventsData.filter(e => companion.confirmed.includes(e.slug)).map(e => e.title);
    return {question, text: companion.user === "guest" ? "Sign in to check your registered competitions." :
      names.length ? "Confirmed missions: " + names.join(", ") : "Check your profile for the latest registration status.",
      actions:[{type:"login",label:companion.user === "guest" ? "Log in" : "My profile"}]};
  }
  if (/heimdall|360°?|campus tour/i.test(question)) {
    return {question,text:"Open Schedule and launch Heimdall’s Vision. Drag to look around campus, then use Go Back to return to your timetable.",
      actions:[{type:"page",page:"schedule",label:"Show schedule"}]};
  }
  if (/^(all |list |show )?(events|missions|competitions)\??$/i.test(question)) {
    return {question,text:"Choose any competition to see its details.",actions:eventsData.map(event=>({type:"event",event,label:event.title}))};
  }
  return {question,...answerHelpDeskQuestion(question)};
}

export function GajaChat({companion,close}:{companion:Companion;close:()=>void}) {
  const [history,setHistory] = useState<Exchange[]>([]);
  const log = useRef<HTMLDivElement>(null);
  function ask(value:string) {
    const query = value.trim();
    if (!query) return;
    setHistory(previous=>[...previous.slice(-9),answer(query,companion)]);
    requestAnimationFrame(()=>{ if(log.current) log.current.scrollTop = 0; });
  }
  function follow(action:HelpDeskAction) {
    close();
    if(action.type==="page") companion.navigate(action.page);
    if(action.type==="event") companion.showEvent(action.event);
    if(action.type==="login") companion.login();
  }
  const chip = "inline-block rounded-lg bg-teal-200/10 px-2 py-1.5 text-left text-teal-100 hover:bg-teal-200/20";
  return <div className="space-y-2">
    <form className="flex gap-1" onSubmit={e=>{
      e.preventDefault();
      ask(String(new FormData(e.currentTarget).get("question")));
      e.currentTarget.reset();
    }}>
      <input name="question" aria-label="Ask Gaja" placeholder="Ask Gaja about TRACES…" maxLength={250}
        className="min-w-0 flex-1 rounded-lg border border-white/20 bg-black/30 px-2 py-2 text-base text-white sm:text-xs"/>
      <button className={chip}>Send</button>
    </form>
    <div ref={log} className="max-h-[30dvh] space-y-2 overflow-auto overscroll-contain" aria-live="polite">
      {!history.length && <p>Ask me about a competition, rules, fees or where to go.</p>}
      {history.slice().reverse().map(({question,text,actions},i)=><div key={history.length-i} className="space-y-2 border-b border-white/10 pb-2">
        <p className="break-words text-right text-cyan-200">{question}</p>
        <p className="whitespace-pre-line">{text}</p>
        <div className="flex flex-wrap gap-1">{actions.map((a,j)=>a.type==="external"
          ? <a className={chip} key={j} href={a.href} target="_blank" rel="noopener noreferrer">{a.label} ↗</a>
          : <button className={chip} key={j} onClick={()=>follow(a)}>{a.label}</button>)}</div>
      </div>)}
    </div>
    <div className="flex flex-wrap gap-1">{["Events","360° tour","My events"].map(q=>
      <button key={q} className={chip} onClick={()=>ask(q)}>{q}</button>)}</div>
  </div>;
}
