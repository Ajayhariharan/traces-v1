import { useCollegeDirectory } from "@/lib/collegeDirectory";
import { collegeResolver } from "../../supabase/functions/_shared/colleges";
import { useEffect, useMemo, useState } from "react";
import { Award, Building2, Clock, Medal, Trophy } from "lucide-react";
import { siteConfig } from "@/config/site";
import type { Companion } from "@/components/team/GajaPanel";
import { eventsData } from "@/data/events";
import { loadSampleRounds, sampleStandings } from "./sampleStandings";
import {
  type CollegeStanding,
  getCollegeLeaderboard,
  getPublishedEventResults,
  type PublishedEventResult,
  RANK_POINTS,
  type ScoreStoreMap,
  syncScoresFromSupabase,
} from "@/lib/scoresStore";

export interface ResultsGajaData {
  leaderboard: CollegeStanding[];
  results: PublishedEventResult[];
  demo: boolean;
  tracked?: string;
}

export function ResultsPage({
  companion,
  onGajaData,
}: {
  companion: Companion;
  showPet?: boolean;
  onGajaData?: (data: ResultsGajaData) => void;
}) {
  const { collegeName } = companion;
  const { directory, refresh: refreshColleges, available } = useCollegeDirectory();
  const resolve = useMemo(() => collegeResolver(directory.groups), [directory.groups]);
  const [store, setStore] = useState<ScoreStoreMap>({});
  const [unavailable, setUnavailable] = useState(false);
  const [demo, setDemo] = useState<Awaited<ReturnType<typeof loadSampleRounds>>>(null);
  const [demoError, setDemoError] = useState("");
  const [loadingDemo, setLoadingDemo] = useState(false);

  async function startDemo() {
    setLoadingDemo(true);
    setDemoError("");
    try {
      const preview = await loadSampleRounds(collegeName);
      if (preview) setDemo(preview);
      else setDemoError("No confirmed team registrations found for these competitions.");
    } catch {
      setDemoError("Couldn’t load team registrations. Please try again.");
    } finally {
      setLoadingDemo(false);
    }
  }

  const sampling = !!demo;
  useEffect(() => {
    if (sampling) return;
    let active = true;
    let busy = false;
    const refresh = async () => {
      if (busy || document.hidden) return;
      busy = true;
      const [fresh] = await Promise.all([syncScoresFromSupabase().catch(() => null), refreshColleges()]);
      busy = false;
      if (active) {
        setStore(fresh ?? {});
        setUnavailable(!fresh);
      }
    };
    void refresh();
    const timer = window.setInterval(refresh, 180000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [sampling, refreshColleges]);

  const displayed = useMemo(() => (demo ? sampleStandings(demo.rounds, demo.round) : store), [demo, store]);
  const publishedEvents = useMemo(() => getPublishedEventResults(displayed), [displayed]);
  const isParticipantLoggedIn = Boolean(companion.user && companion.user !== "guest");
  const visiblePublishedEvents = useMemo(() => {
    if (demo || !isParticipantLoggedIn) return publishedEvents;
    const selectedSet = new Set(companion.slugs);
    return publishedEvents.filter(({ event }) => selectedSet.has(event.slug));
  }, [publishedEvents, companion.slugs, demo, isParticipantLoggedIn]);
  const soloPublishedEvents = useMemo(
    () => visiblePublishedEvents.filter(({ event }) => event.mode === "solo"),
    [visiblePublishedEvents]
  );
  const teamPublishedEvents = useMemo(
    () => visiblePublishedEvents.filter(({ event }) => event.mode !== "solo"),
    [visiblePublishedEvents]
  );
  const leaderboard = useMemo(() => getCollegeLeaderboard(displayed, demo ? [] : directory.groups), [displayed, demo, directory.groups]);
  const tracked = demo ? demo.tracked : collegeName ? resolve(collegeName).name : undefined;
  const sampleRounds = demo?.rounds.length ?? 0;
  const hasPublished = publishedEvents.length > 0;

  useEffect(() => {
    onGajaData?.({
      leaderboard,
      results: publishedEvents,
      demo: !!demo,
      tracked,
    });
  }, [onGajaData, leaderboard, publishedEvents, demo, tracked]);

  return (
    <main className="min-h-screen w-full px-4 pt-24 pb-28 sm:px-8 lg:px-12">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        {available === false && !sampling && <p role="status">College name corrections could not be refreshed. Standings may be provisional.</p>}
        {unavailable && !sampling && <p role="alert">Unable to load published results from Supabase.</p>}
        <section className="profile-celtic-card p-6 text-center sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#D4B074]/55 bg-[#0f6b56]/20 text-[#FFD166]">
            <Trophy className="h-7 w-7" />
          </div>
          <p className="mt-4 font-mono-hud text-[11px] font-bold tracking-[0.22em] text-[#6EE7B7] uppercase">
            {demo ? "Sample standings · Preview only" : `Live Judge Standings · ${siteConfig.dates.displayShort}`}
          </p>
          <h2 className="font-display mt-1.5 text-2xl font-bold text-[#F2ECE1] sm:text-3xl">
            Overall Championship Leaderboard
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-[#CFD9D2]">
            {demo
              ? `Aira is cheering for ${tracked}. Each round adds one registered competition. Sample scores disappear on refresh.`
              : hasPublished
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
              {demo
                ? `Sample round ${demo.round} of ${sampleRounds}`
                : hasPublished
                  ? `${publishedEvents.length} Mission${publishedEvents.length === 1 ? "" : "s"} Published Live`
                  : "Awaiting Official Results"}
            </span>
          </div>
          {import.meta.env.DEV ? (
            <div className="mt-4 flex flex-wrap justify-center gap-3 text-sm font-semibold">
              {demo ? (
                <>
                  {sampleRounds > 1 ? (
                    <button
                      type="button"
                      className="rounded-full bg-[#6EE7B7] px-5 py-2 text-slate-950"
                      onClick={() =>
                        setDemo({ ...demo, round: demo.round === sampleRounds ? 1 : demo.round + 1 })
                      }
                    >
                      {demo.round === sampleRounds ? "Restart demo" : "Next round"}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="rounded-full border border-amber-200/40 px-5 py-2 text-amber-100"
                    onClick={() => setDemo(null)}
                  >
                    Exit demo
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={loadingDemo}
                  onClick={startDemo}
                  className="rounded-full border border-[#6EE7B7]/50 px-5 py-2 text-[#6EE7B7] hover:bg-[#6EE7B7]/10"
                >
                  {loadingDemo ? "Loading teams…" : "Try sample scores"}
                </button>
              )}
            </div>
          ) : null}
          {demoError ? <p role="alert" className="mt-2 text-sm text-amber-200">{demoError}</p> : null}
        </section>

        {hasPublished ? (
          <>
            {/* Live College Championship Table (Overall Results across all Competitions) */}
            <section data-gaja-card className="profile-celtic-card overflow-hidden p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Building2 className="h-5 w-5 text-[#6EE7B7]" />
                  <h3 className="font-display text-lg font-bold text-[#F2ECE1] sm:text-xl">
                    {demo ? "Sample College Leaderboard" : "Overall College Leaderboard"}
                  </h3>
                </div>
                <span className="font-mono-hud text-[10px] font-semibold text-[#D4B074] uppercase">
                  Per entry · 1st: 30 pts · 2nd: 20 pts · 3rd: 10 pts
                </span>
              </div>

              <p className="mb-3 text-xs text-slate-300">
                Each college’s points are averaged within each event, then added across events.
                Every participating team or soloist counts, including those with zero points. Absences are excluded.
              </p>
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
                      <tr
                        key={row.collegeName}
                        data-gaja-rank={idx + 1}
                        className={row.collegeName === tracked ? "bg-emerald-300/10 text-emerald-100" : "text-[#F2ECE1]"}
                      >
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
                          {row.trophyPoints.toFixed(2)}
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

            {/* Published Mission-by-Mission Results (Solo & Team separated; filtered to participant's selected events when logged in) */}
            {visiblePublishedEvents.length === 0 ? (
              <div className="profile-celtic-card p-5 text-center text-xs text-[#CFD9D2]">
                {companion.slugs.length === 0
                  ? "Select events in your Missions to see their published results here."
                  : "Results for your selected events have not been published yet."}
              </div>
            ) : (
              <div className="space-y-6">
                {[
                  { label: "Solo Events", items: soloPublishedEvents },
                  { label: "Team Events", items: teamPublishedEvents },
                ]
                  .filter((group) => group.items.length > 0)
                  .map((group) => (
                    <section key={group.label} className="space-y-3">
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-base font-bold tracking-wide text-[#F2ECE1] uppercase">
                          {group.label}
                        </h3>
                        <span className="rounded border border-[#A1D0B5]/25 bg-[#0f6b56]/20 px-2 py-0.5 font-mono-hud text-[10px] font-bold text-[#6EE7B7]">
                          {group.items.length}
                        </span>
                      </div>
                      <div className="grid gap-4 md:grid-cols-2">
                        {group.items.map(({ event, sortedEntries, sheet }) => (
                          <article
                            key={event.slug}
                            id={"mission-result-" + event.slug}
                            data-gaja-card
                            className="profile-celtic-card flex flex-col gap-3 p-5"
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
                                {demo ? "Sample" : "Official"}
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
                                          {demo ? entry.collegeName : resolve(entry.collegeName).name}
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
                    </section>
                  ))}
              </div>
            )}
          </>
        ) : (
          /* Podium / Summary Grid before any results are published */
          <div className="grid gap-4 md:grid-cols-2">
            <div data-gaja-card className="profile-celtic-card flex items-start gap-4 p-6">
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

            <div className="profile-celtic-card flex items-start gap-4 p-6">
              <Building2 className="mt-0.5 h-6 w-6 shrink-0 text-[#6EE7B7]" />
              <div>
                <p className="font-mono-hud text-[10px] font-bold tracking-[0.16em] text-[#6EE7B7] uppercase">
                  Intercollegiate Contingents
                </p>
                <h3 className="font-display mt-1 text-lg font-bold text-[#F2ECE1]">
                  Participating Colleges
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#CFD9D2]">
                  The combined event averages determine the overall championship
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
