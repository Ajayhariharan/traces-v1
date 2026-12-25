import { useEffect, useMemo, useState } from "react";
import { Award, Building2, Clock, Medal, Trophy } from "lucide-react";
import { siteConfig } from "@/config/site";
import { eventsData } from "@/data/events";
import {
  getCollegeLeaderboard,
  getPublishedEventResults,
  loadScoreStore,
  RANK_POINTS,
  SCORES_UPDATED_EVENT,
  type ScoreStoreMap,
  syncScoresFromSupabase,
} from "@/lib/scoresStore";

export function ResultsPage() {
  const [store, setStore] = useState<ScoreStoreMap>(() => loadScoreStore());

  useEffect(() => {
    void syncScoresFromSupabase().then((merged) => {
      if (merged) setStore(merged);
    });
    const sync = () => setStore(loadScoreStore());
    window.addEventListener(SCORES_UPDATED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SCORES_UPDATED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const publishedEvents = useMemo(() => getPublishedEventResults(store), [store]);
  const leaderboard = useMemo(() => getCollegeLeaderboard(store), [store]);
  const hasPublished = publishedEvents.length > 0;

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
            {hasPublished
              ? `Showing official published scores across ${publishedEvents.length} of ${eventsData.length} missions.`
              : `Official intercollegiate trophy standings and mission-wise winners will be published here live during ${siteConfig.dates.display} once verified by judges.`}
          </p>
          <div
            className={`mt-5 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 font-mono-hud text-xs font-semibold ${
              hasPublished
                ? "border-[#6EE7B7]/50 bg-[#0f6b56]/25 text-[#BFF0D5]"
                : "border-[#D4B074]/40 bg-[#071011]/80 text-[#D4B074]"
            }`}
          >
            {hasPublished ? <Award className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
            <span>
              {hasPublished
                ? `${publishedEvents.length} Mission${publishedEvents.length === 1 ? "" : "s"} Published Live`
                : "Awaiting Official Results"}
            </span>
          </div>
        </section>

        {hasPublished ? (
          <>
            {/* Live College Championship Table (Overall Results across all Competitions) */}
            <section className="hud-panel overflow-hidden rounded-2xl p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Building2 className="h-5 w-5 text-[#6EE7B7]" />
                  <h3 className="font-display text-lg font-bold text-[#F2ECE1] sm:text-xl">
                    Overall College Leaderboard
                  </h3>
                </div>
                <span className="font-mono-hud text-[10px] font-semibold text-[#D4B074] uppercase">
                  1st: 30 pts · 2nd: 20 pts · 3rd: 10 pts
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] border-collapse text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[#A1D0B5]/20 font-mono-hud text-[10px] tracking-wider text-[#D4B074] uppercase">
                      <th className="py-2.5 pr-3">Rank</th>
                      <th className="py-2.5 pr-3">College</th>
                      <th className="py-2.5 px-2 text-center">1st (×30)</th>
                      <th className="py-2.5 px-2 text-center">2nd (×20)</th>
                      <th className="py-2.5 px-2 text-center">3rd (×10)</th>
                      <th className="py-2.5 pl-3 text-right">Overall Pts</th>
                      <th className="py-2.5 pl-3 text-right">Event Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {leaderboard.map((row, idx) => (
                      <tr key={row.collegeName} className="text-[#F2ECE1]">
                        <td className="py-3 pr-3 font-mono-hud font-bold text-[#FFD166]">
                          #{idx + 1}
                        </td>
                        <td className="py-3 pr-3 font-semibold">{row.collegeName}</td>
                        <td className="py-3 px-2 text-center font-mono-hud text-[#FFD166]">
                          {row.firstCount}
                        </td>
                        <td className="py-3 px-2 text-center font-mono-hud text-[#CBD5E1]">
                          {row.secondCount}
                        </td>
                        <td className="py-3 px-2 text-center font-mono-hud text-[#D4B074]">
                          {row.thirdCount}
                        </td>
                        <td className="py-3 pl-3 text-right font-mono-hud font-bold text-[#6EE7B7]">
                          {row.trophyPoints}
                        </td>
                        <td className="py-3 pl-3 text-right font-mono-hud text-[#CFD9D2]">
                          {row.totalScore}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Published Mission-by-Mission Results */}
            <div className="grid gap-4 md:grid-cols-2">
              {publishedEvents.map(({ event, sortedEntries, sheet }) => (
                <article
                  key={event.slug}
                  className="hud-panel flex flex-col gap-3 rounded-2xl border-[#A1D0B5]/28 p-5"
                >
                  <div className="flex items-start justify-between gap-2 border-b border-[#A1D0B5]/18 pb-3">
                    <div>
                      <p className="font-mono-hud text-[10px] font-bold tracking-[0.16em] text-[#D4B074] uppercase">
                        Day {event.day} · {event.club ?? "Mission"}
                      </p>
                      <h3 className="font-display mt-0.5 text-lg font-bold text-[#F2ECE1]">
                        {event.title}
                      </h3>
                    </div>
                    <span className="rounded border border-[#6EE7B7]/45 bg-[#0f6b56]/25 px-2 py-0.5 font-mono-hud text-[9.5px] font-bold text-[#BFF0D5] uppercase">
                      Official
                    </span>
                  </div>

                  <ul className="space-y-2">
                    {sortedEntries.map((entry) => {
                      const medalColor =
                        entry.rank === 1
                          ? "text-[#FFD166]"
                          : entry.rank === 2
                            ? "text-[#E2E8F0]"
                            : entry.rank === 3
                              ? "text-[#D4B074]"
                              : "text-[#8FA39A]";

                      return (
                        <li
                          key={entry.id}
                          className={`flex items-center justify-between gap-3 rounded-xl border border-[#A1D0B5]/16 bg-[#071011]/78 px-3 py-2.5 ${
                            entry.rank === 1
                              ? "bifrost-rank-1"
                              : entry.rank === 2
                                ? "bifrost-rank-2"
                                : entry.rank === 3
                                  ? "bifrost-rank-3"
                                  : ""
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 font-mono-hud text-[10px] font-bold ${medalColor}`}
                            >
                              {entry.rank ? (
                                <Medal className="h-3.5 w-3.5" />
                              ) : (
                                "—"
                              )}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-[#F2ECE1]">
                                {entry.teamName}
                                  {entry.rank ? (
                                    <span className={`ml-2 font-mono-hud text-[10px] ${medalColor}`}>
                                      {entry.rank === 1 ? "1st" : entry.rank === 2 ? "2nd" : "3rd"} (+
                                      {RANK_POINTS[entry.rank]} pts)
                                    </span>
                                  ) : null}
                              </p>
                              <p className="truncate text-[11px] text-[#94A3B8]">
                                {entry.collegeName}
                                {entry.remarks ? ` · ${entry.remarks}` : ""}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 font-mono-hud text-sm font-bold text-[#6EE7B7]">
                            {entry.score}
                          </span>
                        </li>
                      );
                    })}
                  </ul>

                  {sheet.updatedBy ? (
                    <p className="pt-1 font-mono-hud text-[9.5px] text-[#7f938a]">
                      Verified by {sheet.updatedBy}
                    </p>
                  ) : null}
                </article>
              ))}
            </div>
          </>
        ) : (
          /* Podium / Summary Grid before any results are published */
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
                  First, second, and third place standings will update automatically per mission
                  once faculty or coordinators publish scores.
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
        )}
      </div>
    </main>
  );
}
