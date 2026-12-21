import { useEffect, useMemo, useState } from "react";
import {
  Award,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  LogOut,
  Plus,
  Save,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trophy,
  UserCheck,
  Users,
} from "lucide-react";
import { eventsData } from "@/data/events";
import {
  getLockedPerformersForEvent,
  getLockedRegistrationsByCollege,
  loadLockedDb,
  LOCKED_DB_UPDATED_EVENT,
  type LockedRegistrationMap,
} from "@/lib/localDb";
import {
  type AdminSession,
  autoRankEntries,
  getCollegeLeaderboard,
  getEventsForAdmin,
  loadScoreStore,
  RANK_POINTS,
  saveScoreStore,
  type ScoreStoreMap,
  type TeamScoreEntry,
} from "@/lib/scoresStore";
import type { PageRoute } from "@/types/navigation";

function createBlankEntry(): TeamScoreEntry {
  return {
    id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    teamName: "",
    collegeName: "",
    score: 0,
    rank: null,
    remarks: "",
  };
}

export function AdminPage({
  admin,
  onNavigatePage,
  onSignOut,
}: {
  admin: AdminSession;
  onNavigatePage: (page: PageRoute) => void;
  onSignOut: () => void;
}) {
  const visibleEvents = useMemo(() => getEventsForAdmin(admin), [admin]);
  const visibleSlugSet = useMemo(
    () => new Set(visibleEvents.map((e) => e.slug)),
    [visibleEvents]
  );

  const [store, setStore] = useState<ScoreStoreMap>(() => loadScoreStore());
  const [lockedDb, setLockedDb] = useState<LockedRegistrationMap>(() => loadLockedDb());
  const [selectedSlug, setSelectedSlug] = useState<string>(
    () => getEventsForAdmin(admin)[0]?.slug ?? eventsData[0]?.slug ?? ""
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [collegeSearch, setCollegeSearch] = useState("");
  const [tab, setTab] = useState<"score" | "registered" | "overview">("score");
  const [draftEntries, setDraftEntries] = useState<TeamScoreEntry[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    const syncDb = () => setLockedDb(loadLockedDb());
    window.addEventListener(LOCKED_DB_UPDATED_EVENT, syncDb);
    window.addEventListener("storage", syncDb);
    return () => {
      window.removeEventListener(LOCKED_DB_UPDATED_EVENT, syncDb);
      window.removeEventListener("storage", syncDb);
    };
  }, []);

  const activeEvent = useMemo(
    () => visibleEvents.find((e) => e.slug === selectedSlug) ?? visibleEvents[0] ?? eventsData[0]!,
    [visibleEvents, selectedSlug]
  );

  const activeSheet = store[activeEvent.slug];
  const lockedPerformers = useMemo(
    () => getLockedPerformersForEvent(lockedDb, activeEvent.slug),
    [lockedDb, activeEvent.slug]
  );

  useEffect(() => {
    const existing = store[activeEvent.slug]?.entries ?? [];
    if (existing.length > 0) {
      setDraftEntries(existing.map((e) => ({ ...e })));
    } else if (lockedPerformers.length > 0) {
      setDraftEntries(
        lockedPerformers.map((lp, idx) => ({
          id: `locked-${activeEvent.slug}-${idx}-${lp.key}`,
          teamName: lp.teamName,
          collegeName: lp.collegeName,
          score: 0,
          rank: null,
          remarks: lp.participantNames.join(", "),
        }))
      );
    } else {
      setDraftEntries([createBlankEntry()]);
    }
    setShowPreview(false);
    setStatusNotice(null);
  }, [activeEvent.slug, store, lockedPerformers]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return visibleEvents;
    return visibleEvents.filter((ev) =>
      `${ev.title} ${ev.club ?? ""} ${ev.venue ?? ""}`.toLowerCase().includes(q)
    );
  }, [visibleEvents, searchQuery]);

  const collegeGroups = useMemo(() => {
    const all = getLockedRegistrationsByCollege(lockedDb);
    const scoped =
      admin.role === "Faculty"
        ? all
        : all
            .map((c) => {
              const teams = c.teams
                .map((t) => ({
                  ...t,
                  allSlugs: t.allSlugs.filter((s) => visibleSlugSet.has(s)),
                }))
                .filter((t) => t.allSlugs.length > 0);
              return {
                ...c,
                teams,
                totalParticipants: teams.reduce((acc, t) => acc + t.members.length, 0),
              };
            })
            .filter((c) => c.teams.length > 0);

    const q = collegeSearch.trim().toLowerCase();
    if (!q) return scoped;
    return scoped.filter(
      (c) =>
        c.collegeName.toLowerCase().includes(q) ||
        c.teams.some(
          (t) =>
            t.teamName.toLowerCase().includes(q) ||
            t.members.some(
              (m) =>
                m.fullName.toLowerCase().includes(q) ||
                m.participantId.toLowerCase().includes(q)
            )
        )
    );
  }, [lockedDb, collegeSearch, admin.role, visibleSlugSet]);

  const stats = useMemo(() => {
    let publishedCount = 0;
    let draftCount = 0;
    let totalEntries = 0;
    for (const ev of visibleEvents) {
      const sheet = store[ev.slug];
      if (!sheet || sheet.entries.length === 0) continue;
      totalEntries += sheet.entries.length;
      if (sheet.published) publishedCount += 1;
      else draftCount += 1;
    }
    const totalLockedParticipants = collegeGroups.reduce(
      (acc, c) => acc + c.totalParticipants,
      0
    );
    const totalColleges = collegeGroups.length;
    return {
      publishedCount,
      draftCount,
      totalEntries,
      totalLockedParticipants,
      totalColleges,
    };
  }, [store, visibleEvents, collegeGroups]);

  const overallLeaderboard = useMemo(() => getCollegeLeaderboard(store), [store]);

  const calculatedPreview = useMemo(() => {
    const valid = draftEntries.filter((e) => e.teamName.trim());
    return [...valid].sort((a, b) => {
      if (a.rank && b.rank) return a.rank - b.rank;
      if (a.rank) return -1;
      if (b.rank) return 1;
      return b.score - a.score;
    });
  }, [draftEntries]);

  const updateEntry = <K extends keyof TeamScoreEntry>(
    id: string,
    field: K,
    value: TeamScoreEntry[K]
  ) => {
    setDraftEntries((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  };

  const handleAddRow = () => {
    setDraftEntries((prev) => [...prev, createBlankEntry()]);
  };

  const handleRemoveRow = (id: string) => {
    setDraftEntries((prev) => {
      const next = prev.filter((row) => row.id !== id);
      return next.length > 0 ? next : [createBlankEntry()];
    });
  };

  const handleSyncLockedPerformers = () => {
    if (lockedPerformers.length === 0) {
      setStatusNotice(`No participants have locked ${activeEvent.title} yet.`);
      return;
    }
    const existingKeys = new Set(
      draftEntries
        .filter((e) => e.teamName.trim())
        .map((e) => `${e.collegeName.trim().toLowerCase()}::${e.teamName.trim().toLowerCase()}`)
    );
    const additions: TeamScoreEntry[] = [];
    for (const lp of lockedPerformers) {
      if (existingKeys.has(lp.key)) continue;
      additions.push({
        id: `locked-${activeEvent.slug}-${Date.now()}-${lp.key}`,
        teamName: lp.teamName,
        collegeName: lp.collegeName,
        score: 0,
        rank: null,
        remarks: lp.participantNames.join(", "),
      });
    }
    if (additions.length === 0) {
      setStatusNotice("All locked performers for this event are already loaded.");
      return;
    }
    setDraftEntries((prev) => {
      const nonEmpty = prev.filter((r) => r.teamName.trim());
      return [...nonEmpty, ...additions];
    });
    setStatusNotice(`Loaded ${additions.length} locked team(s) for ${activeEvent.title}.`);
  };

  const handleAutoRankAndPreview = () => {
    const valid = draftEntries.filter((e) => e.teamName.trim());
    if (valid.length === 0) {
      setStatusNotice("Enter at least one team or participant name before calculating.");
      return;
    }
    const ranked = autoRankEntries(valid);
    setDraftEntries(ranked);
    setShowPreview(true);
    setStatusNotice(
      "Auto-ranked top 3 entries (1st: +30 pts, 2nd: +20 pts, 3rd: +10 pts). Review below before publishing."
    );
  };

  const persistCurrentEvent = (published: boolean) => {
    const cleaned = draftEntries
      .map((e) => ({
        ...e,
        teamName: e.teamName.trim(),
        collegeName: e.collegeName.trim() || "Participating College",
        score: Number.isFinite(Number(e.score)) ? Number(e.score) : 0,
        remarks: e.remarks?.trim() || "",
      }))
      .filter((e) => e.teamName.length > 0);

    if (published && cleaned.length === 0) {
      setStatusNotice("Add at least one scored team or participant before publishing.");
      return;
    }

    const now = new Date().toISOString();
    const nextStore: ScoreStoreMap = {
      ...store,
      [activeEvent.slug]: {
        eventSlug: activeEvent.slug,
        published,
        updatedAt: now,
        publishedAt: published ? now : store[activeEvent.slug]?.publishedAt,
        updatedBy: `${admin.name} (${admin.role})`,
        entries: cleaned,
      },
    };
    saveScoreStore(nextStore);
    setStore(nextStore);
    setStatusNotice(
      published
        ? `Published ${cleaned.length} score(s) for ${activeEvent.title}. Live on Results page.`
        : `Saved draft for ${activeEvent.title} (${cleaned.length} entries).`
    );
  };

  const handleTogglePublishEvent = (slug: string, nextPublished: boolean) => {
    const sheet = store[slug];
    if (!sheet || sheet.entries.length === 0) return;
    const now = new Date().toISOString();
    const nextStore: ScoreStoreMap = {
      ...store,
      [slug]: {
        ...sheet,
        published: nextPublished,
        updatedAt: now,
        publishedAt: nextPublished ? now : sheet.publishedAt,
        updatedBy: `${admin.name} (${admin.role})`,
      },
    };
    saveScoreStore(nextStore);
    setStore(nextStore);
  };

  const handlePublishAllScored = () => {
    const now = new Date().toISOString();
    const nextStore: ScoreStoreMap = { ...store };
    let count = 0;
    for (const ev of visibleEvents) {
      const sheet = nextStore[ev.slug];
      if (sheet && sheet.entries.length > 0 && !sheet.published) {
        nextStore[ev.slug] = {
          ...sheet,
          published: true,
          updatedAt: now,
          publishedAt: now,
          updatedBy: `${admin.name} (${admin.role})`,
        };
        count += 1;
      }
    }
    if (count === 0) {
      setStatusNotice("All scored events are already published.");
      return;
    }
    saveScoreStore(nextStore);
    setStore(nextStore);
    setStatusNotice(`Published ${count} additional scored event(s) to the live Results page.`);
  };

  return (
    <main className="relative z-20 min-h-screen w-full bg-[#090d16] px-3 pt-20 pb-28 text-slate-100 antialiased sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-7xl space-y-5">
        {/* Clean SaaS Top Bar & KPI Cards */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/95 p-4 shadow-xl sm:p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-3 sm:items-center">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/30">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-md bg-indigo-500/15 px-2 py-0.5 text-[11px] font-semibold text-indigo-300 ring-1 ring-indigo-500/30">
                    {admin.role}
                  </span>
                  <span className="text-xs text-slate-400">
                    Signed in as <strong className="text-slate-200">{admin.name}</strong>
                  </span>
                </div>
                <h1 className="mt-1 text-lg font-bold tracking-tight text-white sm:text-2xl">
                  Admin Scoring &amp; Results Console
                </h1>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
              <button
                type="button"
                onClick={handlePublishAllScored}
                className="col-span-2 inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-500 sm:col-span-1 sm:h-9"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Publish All Scored</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigatePage("results")}
                className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 sm:h-9"
              >
                <Trophy className="h-3.5 w-3.5 text-amber-400" />
                <span>View Results</span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 sm:h-9"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-800 pt-4 sm:grid-cols-3 lg:grid-cols-5">
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-3">
              <p className="text-[11px] font-medium text-slate-400">Locked Colleges</p>
              <p className="mt-1 text-xl font-bold text-white">{stats.totalColleges}</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-3">
              <p className="text-[11px] font-medium text-slate-400">Locked Participants</p>
              <p className="mt-1 text-xl font-bold text-sky-400">{stats.totalLockedParticipants}</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-3">
              <p className="text-[11px] font-medium text-slate-400">Published Events</p>
              <p className="mt-1 text-xl font-bold text-emerald-400">
                {stats.publishedCount}{" "}
                <span className="text-xs font-normal text-slate-500">/ {visibleEvents.length}</span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-3">
              <p className="text-[11px] font-medium text-slate-400">Saved Drafts</p>
              <p className="mt-1 text-xl font-bold text-amber-400">{stats.draftCount}</p>
            </div>
            <div className="col-span-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-3 sm:col-span-1">
              <p className="text-[11px] font-medium text-slate-400">Trophy Points</p>
              <p className="mt-1.5 text-xs font-semibold text-slate-200">
                1st: <span className="text-amber-400">30</span> · 2nd:{" "}
                <span className="text-slate-200">20</span> · 3rd:{" "}
                <span className="text-orange-300">10</span>
              </p>
            </div>
          </div>
        </section>

        {/* Clean Segmented Navigation Tabs (scrollable horizontally on mobile) */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setTab("score")}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              tab === "score"
                ? "bg-indigo-600 text-white shadow-sm"
                : "border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800"
            }`}
          >
            <Award className="h-4 w-4" />
            <span>Score Events</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("registered")}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              tab === "registered"
                ? "bg-indigo-600 text-white shadow-sm"
                : "border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800"
            }`}
          >
            <Building2 className="h-4 w-4" />
            <span>Registered Colleges ({stats.totalColleges})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("overview")}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              tab === "overview"
                ? "bg-indigo-600 text-white shadow-sm"
                : "border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800"
            }`}
          >
            <Trophy className="h-4 w-4" />
            <span>
              Leaderboard &amp; Publish ({stats.publishedCount}/{visibleEvents.length})
            </span>
          </button>
        </div>

        {tab === "score" ? (
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Mobile Event Dropdown (easy tap picker on phones) */}
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-3.5 lg:hidden">
              <label
                htmlFor="admin-mobile-event"
                className="mb-1.5 block text-xs font-semibold text-slate-300"
              >
                Select Event to Score
              </label>
              <select
                id="admin-mobile-event"
                value={activeEvent.slug}
                onChange={(e) => setSelectedSlug(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 text-sm font-medium text-white focus:border-indigo-500 focus:outline-none"
              >
                {visibleEvents.map((ev) => {
                  const sheet = store[ev.slug];
                  const stateLabel = sheet?.published
                    ? "Live"
                    : (sheet?.entries.length ?? 0) > 0
                      ? "Draft"
                      : "Empty";
                  return (
                    <option key={ev.slug} value={ev.slug}>
                      {ev.title} (Day {ev.day} · {stateLabel})
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Desktop Left Event Picker Rail */}
            <aside className="hidden max-h-[74vh] flex-col rounded-2xl border border-slate-800 bg-slate-900/95 p-3 lg:col-span-4 lg:flex">
              <div className="relative mb-3">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search event or club..."
                  className="h-9 w-full rounded-lg border border-slate-700 bg-slate-950 pr-3 pl-9 text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
                {filteredEvents.map((ev) => {
                  const sheet = store[ev.slug];
                  const isActive = ev.slug === activeEvent.slug;
                  const count = sheet?.entries.length ?? 0;
                  const lockedCount = getLockedPerformersForEvent(lockedDb, ev.slug).length;
                  const badge = sheet?.published
                    ? { label: "Live", cls: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30" }
                    : count > 0
                      ? { label: "Draft", cls: "bg-amber-500/15 text-amber-300 ring-amber-500/30" }
                      : { label: "Empty", cls: "bg-slate-800 text-slate-400 ring-slate-700" };

                  return (
                    <button
                      key={ev.slug}
                      type="button"
                      onClick={() => setSelectedSlug(ev.slug)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                        isActive
                          ? "border-indigo-500 bg-indigo-500/15 text-white"
                          : "border-slate-800/80 bg-slate-950/60 text-slate-300 hover:border-slate-700 hover:bg-slate-800/60"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{ev.title}</p>
                        <p className="truncate text-[11px] text-slate-400">
                          Day {ev.day} · {ev.club ?? "General"} · {lockedCount} locked · {count} scored
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold ring-1 ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Right Scoring Workspace */}
            <section className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/95 p-4 sm:p-6 lg:col-span-8">
              <div className="flex flex-col gap-3 border-b border-slate-800 pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-slate-400">
                      Day {activeEvent.day} · {activeEvent.club ?? "Event"} ·{" "}
                      {activeEvent.mode === "solo" ? "Solo" : "Team"}
                    </span>
                    {activeSheet?.published ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
                        <CheckCircle2 className="h-3 w-3" /> Published Live
                      </span>
                    ) : (
                      <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300 ring-1 ring-amber-500/30">
                        Draft
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1 text-xl font-bold text-white sm:text-2xl">
                    {activeEvent.title}
                  </h2>
                </div>

                <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:items-center">
                  <button
                    type="button"
                    onClick={handleSyncLockedPerformers}
                    className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/20 sm:px-3"
                  >
                    <UserCheck className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Locked ({lockedPerformers.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAutoRankAndPreview}
                    className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-2.5 text-xs font-semibold text-indigo-300 transition hover:bg-indigo-500/25 sm:px-3"
                  >
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Auto-Rank</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 sm:px-3"
                  >
                    <Plus className="h-3.5 w-3.5 shrink-0" />
                    <span>Add Row</span>
                  </button>
                </div>
              </div>

              {/* Confirmed Locked Performers Chips */}
              {lockedPerformers.length > 0 ? (
                <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                  <p className="text-[11px] font-semibold text-sky-400">
                    Confirmed Locked Performers ({lockedPerformers.length})
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {lockedPerformers.map((lp) => (
                      <span
                        key={lp.key}
                        className="rounded-md border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-300"
                      >
                        <strong className="text-white">{lp.teamName}</strong> · {lp.collegeName}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {statusNotice ? (
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-300">
                  {statusNotice}
                </div>
              ) : null}

              {/* Responsive Editable Score Cards / Rows */}
              <div className="space-y-3">
                {draftEntries.map((row, idx) => (
                  <div
                    key={row.id}
                    className="grid gap-3 rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 sm:grid-cols-12 sm:items-end"
                  >
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-[11px] font-medium text-slate-400">
                        #{idx + 1} Team / Participant
                      </label>
                      <input
                        type="text"
                        value={row.teamName}
                        onChange={(e) => updateEntry(row.id, "teamName", e.target.value)}
                        placeholder="Team or participant"
                        className="h-10 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none sm:h-9 sm:text-xs"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-[11px] font-medium text-slate-400">
                        College
                      </label>
                      <input
                        type="text"
                        value={row.collegeName}
                        onChange={(e) => updateEntry(row.id, "collegeName", e.target.value)}
                        placeholder="College name"
                        className="h-10 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none sm:h-9 sm:text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:col-span-3">
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-400">
                          Score
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={0.5}
                          value={row.score}
                          onChange={(e) =>
                            updateEntry(row.id, "score", Number(e.target.value) || 0)
                          }
                          className="h-10 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm font-semibold text-amber-300 focus:border-indigo-500 focus:outline-none sm:h-9 sm:text-xs"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-slate-400">
                          Place
                        </label>
                        <select
                          value={row.rank ?? ""}
                          onChange={(e) => {
                            const v = e.target.value;
                            updateEntry(
                              row.id,
                              "rank",
                              v === "1" ? 1 : v === "2" ? 2 : v === "3" ? 3 : null
                            );
                          }}
                          className="h-10 w-full rounded-lg border border-slate-700 bg-slate-900 px-2 text-sm text-white focus:border-indigo-500 focus:outline-none sm:h-9 sm:text-xs"
                        >
                          <option value="">—</option>
                          <option value="1">1st (+30)</option>
                          <option value="2">2nd (+20)</option>
                          <option value="3">3rd (+10)</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex items-end gap-2 sm:col-span-3">
                      <div className="flex-1">
                        <label className="mb-1 block text-[11px] font-medium text-slate-400">
                          Remarks
                        </label>
                        <input
                          type="text"
                          value={row.remarks ?? ""}
                          onChange={(e) => updateEntry(row.id, "remarks", e.target.value)}
                          placeholder="Optional note"
                          className="h-10 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none sm:h-9 sm:text-xs"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(row.id)}
                        aria-label="Remove entry"
                        className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-400 transition hover:border-rose-500/50 hover:text-rose-400 sm:h-9 sm:w-9"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Calculated Preview Panel before Publishing */}
              {showPreview && calculatedPreview.length > 0 ? (
                <div className="rounded-xl border border-indigo-500/35 bg-indigo-950/25 p-4">
                  <div className="flex items-center justify-between gap-2 border-b border-indigo-500/20 pb-2.5">
                    <p className="text-xs font-semibold text-indigo-300">
                      Calculated Event Standings Preview (Not Live Until Published)
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowPreview(false)}
                      className="cursor-pointer text-xs text-slate-400 hover:text-white"
                    >
                      Hide
                    </button>
                  </div>
                  <ul className="mt-3 space-y-2">
                    {calculatedPreview.map((entry) => (
                      <li
                        key={entry.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-amber-400">
                            {entry.rank ? `#${entry.rank}` : "—"}
                          </span>
                          <span className="font-semibold text-white">{entry.teamName}</span>
                          <span className="text-slate-400">· {entry.collegeName || "College"}</span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className="text-slate-300">Score: {entry.score}</span>
                          {entry.rank ? (
                            <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-300">
                              +{RANK_POINTS[entry.rank]} pts
                            </span>
                          ) : null}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {/* Action Bar */}
              <div className="flex flex-col gap-3 border-t border-slate-800 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-slate-400">
                  {activeSheet?.updatedBy
                    ? `Last updated by ${activeSheet.updatedBy}`
                    : "Not saved yet — enter scores, preview, and publish."}
                </p>

                <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                  <button
                    type="button"
                    onClick={() => persistCurrentEvent(false)}
                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                  >
                    <Save className="h-4 w-4 text-slate-300" />
                    <span>Save Draft</span>
                  </button>

                  {activeSheet?.published ? (
                    <button
                      type="button"
                      onClick={() => persistCurrentEvent(false)}
                      className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-amber-500/35 bg-amber-500/15 px-4 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/25"
                    >
                      <EyeOff className="h-4 w-4" />
                      <span>Unpublish</span>
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => persistCurrentEvent(true)}
                    className="col-span-2 inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-500 sm:col-span-1"
                  >
                    <Send className="h-4 w-4" />
                    <span>{activeSheet?.published ? "Update Live" : "Publish Results"}</span>
                  </button>
                </div>
              </div>
            </section>
          </div>
        ) : tab === "registered" ? (
          /* Registered Participants (College-Wise -> Multiple Teams) */
          <section className="space-y-4">
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/95 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Confirmed &amp; Locked Participants (College-Wise)
                </h2>
                <p className="text-xs text-slate-400">
                  Grouped by college and teams. Tap any mission badge to jump straight to scoring.
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={collegeSearch}
                  onChange={(e) => setCollegeSearch(e.target.value)}
                  placeholder="Search college, team, or ID..."
                  className="h-10 w-full rounded-lg border border-slate-700 bg-slate-950 pr-3 pl-9 text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none sm:h-9"
                />
              </div>
            </div>

            {collegeGroups.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-8 text-center text-sm text-slate-400">
                No participants have confirmed &amp; locked their Mission Cart yet.
              </div>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {collegeGroups.map((col) => (
                  <article
                    key={col.collegeName}
                    className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/95 p-4 sm:p-5"
                  >
                    <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-3">
                      <div className="flex items-center gap-2.5">
                        <GraduationCap className="h-5 w-5 shrink-0 text-indigo-400" />
                        <div>
                          <h3 className="text-base font-bold text-white sm:text-lg">
                            {col.collegeName}
                          </h3>
                          <p className="text-xs text-slate-400">
                            {col.teams.length} Team{col.teams.length === 1 ? "" : "s"} ·{" "}
                            {col.totalParticipants} Participant
                            {col.totalParticipants === 1 ? "" : "s"}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {col.teams.map((team) => (
                        <div
                          key={team.teamName}
                          className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="flex items-center gap-1.5 text-sm font-semibold text-white">
                              <Users className="h-4 w-4 text-sky-400" />
                              <span>{team.teamName}</span>
                            </p>
                            <span className="text-xs font-medium text-slate-400">
                              {team.members.length} member{team.members.length === 1 ? "" : "s"}
                            </span>
                          </div>

                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {team.members.map((m) => (
                              <span
                                key={m.participantId}
                                className="rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5 text-xs text-slate-300"
                              >
                                {m.fullName}{" "}
                                <span className="text-[11px] text-slate-500">
                                  ({m.participantId})
                                </span>
                              </span>
                            ))}
                          </div>

                          <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-slate-800 pt-2.5">
                            {team.allSlugs.map((slug) => {
                              const ev = eventsData.find((e) => e.slug === slug);
                              return (
                                <button
                                  key={slug}
                                  type="button"
                                  onClick={() => {
                                    setSelectedSlug(slug);
                                    setTab("score");
                                  }}
                                  className="cursor-pointer rounded-md bg-indigo-500/15 px-2.5 py-1 text-[11px] font-medium text-indigo-300 ring-1 ring-indigo-500/30 transition hover:bg-indigo-500/25"
                                >
                                  {ev?.title ?? slug}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        ) : (
          /* Tab 3: Overall College Leaderboard + Publish Overview */
          <div className="space-y-6">
            <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/95 p-4 sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Trophy className="h-5 w-5 text-amber-400" />
                  <div>
                    <h2 className="text-lg font-bold text-white">
                      Overall College Leaderboard (Published Results)
                    </h2>
                    <p className="text-xs text-slate-400">
                      Points: 1st = 30 · 2nd = 20 · 3rd = 10
                    </p>
                  </div>
                </div>
              </div>

              {overallLeaderboard.length === 0 ? (
                <p className="py-4 text-sm text-slate-400">
                  Publish at least one scored event to compute the overall college leaderboard.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[540px] border-collapse text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase">
                        <th className="py-2.5 pr-3">Rank</th>
                        <th className="py-2.5 pr-3">College</th>
                        <th className="py-2.5 px-2 text-center">1st (×30)</th>
                        <th className="py-2.5 px-2 text-center">2nd (×20)</th>
                        <th className="py-2.5 px-2 text-center">3rd (×10)</th>
                        <th className="py-2.5 pl-3 text-right">Total Points</th>
                        <th className="py-2.5 pl-3 text-right">Event Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {overallLeaderboard.map((row, idx) => (
                        <tr key={row.collegeName} className="text-slate-100">
                          <td className="py-3 pr-3 font-bold text-amber-400">#{idx + 1}</td>
                          <td className="py-3 pr-3 font-semibold">{row.collegeName}</td>
                          <td className="py-3 px-2 text-center text-amber-300">
                            {row.firstCount}
                          </td>
                          <td className="py-3 px-2 text-center text-slate-200">
                            {row.secondCount}
                          </td>
                          <td className="py-3 px-2 text-center text-orange-300">
                            {row.thirdCount}
                          </td>
                          <td className="py-3 pl-3 text-right font-bold text-emerald-400">
                            {row.trophyPoints}
                          </td>
                          <td className="py-3 pl-3 text-right text-slate-300">{row.totalScore}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Event-wise Publish Grid */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleEvents.map((ev) => {
                const sheet = store[ev.slug];
                const count = sheet?.entries.length ?? 0;
                const winner =
                  sheet?.entries.find((e) => e.rank === 1) ??
                  [...(sheet?.entries ?? [])].sort((a, b) => b.score - a.score)[0];

                return (
                  <article
                    key={ev.slug}
                    className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/95 p-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-medium text-slate-400">
                          Day {ev.day} · {ev.club ?? "Event"}
                        </span>
                        {sheet?.published ? (
                          <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
                            Published
                          </span>
                        ) : count > 0 ? (
                          <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300 ring-1 ring-amber-500/30">
                            Draft
                          </span>
                        ) : (
                          <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-400">
                            No Scores
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 text-base font-bold text-white">{ev.title}</h3>
                      {winner ? (
                        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-300">
                          <Award className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                          <span className="truncate">
                            Top: <strong className="text-white">{winner.teamName}</strong> (
                            {winner.score} pts)
                          </span>
                        </p>
                      ) : (
                        <p className="mt-1.5 text-xs text-slate-500">No scores entered yet.</p>
                      )}
                    </div>

                    <div className="mt-4 flex items-center gap-2 border-t border-slate-800 pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSlug(ev.slug);
                          setTab("score");
                        }}
                        className="flex-1 cursor-pointer rounded-lg border border-slate-700 bg-slate-800 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                      >
                        Score / Edit
                      </button>
                      {count > 0 ? (
                        <button
                          type="button"
                          onClick={() => handleTogglePublishEvent(ev.slug, !sheet?.published)}
                          className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                            sheet?.published
                              ? "border border-amber-500/35 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25"
                              : "bg-emerald-600 text-white hover:bg-emerald-500"
                          }`}
                        >
                          {sheet?.published ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" /> Unpublish
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" /> Publish
                            </>
                          )}
                        </button>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
