import { Award, Building2, Clock, Trophy } from "lucide-react";
import { siteConfig } from "@/config/site";
import { eventsData } from "@/data/events";

export function ResultsPage() {
  return (
    <main className="min-h-screen w-full px-4 pt-24 pb-28 sm:px-8 lg:px-12">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        {/* Hero Standings Banner */}
        <section className="hud-panel hud-panel-gold rounded-2xl p-6 text-center sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#D4B074]/55 bg-[#0f6b56]/20 text-[#FFD166]">
            <Trophy className="h-7 w-7" />
          </div>
          <p className="mt-4 font-mono-hud text-[11px] font-bold tracking-[0.22em] text-[#6EE7B7] uppercase">
            Live Judge Standings · {siteConfig.dates.displayShort}
          </p>
          <h2 className="font-display mt-1.5 text-2xl font-bold text-[#F2ECE1] sm:text-3xl">
            Overall Championship Leaderboard
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-[#CFD9D2]">
            Official intercollegiate trophy standings and mission-wise winners will be published
            here live during {siteConfig.dates.display} once verified by judges.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#D4B074]/40 bg-[#071011]/80 px-4 py-1.5 font-mono-hud text-xs font-semibold text-[#D4B074]">
            <Clock className="h-3.5 w-3.5" />
            <span>Awaiting Official Results</span>
          </div>
        </section>

        {/* Podium / Summary Grid */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="hud-panel flex items-start gap-4 rounded-2xl p-6">
            <Award className="mt-0.5 h-6 w-6 shrink-0 text-[#D4B074]" />
            <div>
              <p className="font-mono-hud text-[10px] font-bold tracking-[0.16em] text-[#D4B074] uppercase">
                Mission Results
              </p>
              <h3 className="font-display mt-1 text-lg font-bold text-[#F2ECE1]">
                {eventsData.length} Missions Across 9 Realms
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#CFD9D2]">
                First, second, and third place standings will update automatically per mission once
                scoring closes.
              </p>
            </div>
          </div>

          <div className="hud-panel flex items-start gap-4 rounded-2xl p-6">
            <Building2 className="mt-0.5 h-6 w-6 shrink-0 text-[#6EE7B7]" />
            <div>
              <p className="font-mono-hud text-[10px] font-bold tracking-[0.16em] text-[#6EE7B7] uppercase">
                Intercollegiate Contingents
              </p>
              <h3 className="font-display mt-1 text-lg font-bold text-[#F2ECE1]">
                Participating Colleges
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#CFD9D2]">
                Cumulative points across all cultural clusters determine the overall championship
                trophy winner.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
