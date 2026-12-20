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
  const [store, setStore] = useState<ScoreStoreMap>(() => loadScoreStore());
  const [lockedDb, setLockedDb] = useState<LockedRegistrationMap>(() => loadLockedDb());
  const [selectedSlug, setSelectedSlug] = useState<string>(eventsData[0]?.slug ?? "");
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
    () => eventsData.find((e) => e.slug === selectedSlug) ?? eventsData[0]!,
    [selectedSlug]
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
    if (!q) return eventsData;
    return eventsData.filter((ev) =>
      `${ev.title} ${ev.club ?? ""} ${ev.venue ?? ""}`.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const collegeGroups = useMemo(() => {
    const all = getLockedRegistrationsByCollege(lockedDb);
    const q = collegeSearch.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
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
  }, [lockedDb, collegeSearch]);

  const stats = useMemo(() => {
    let publishedCount = 0;
    let draftCount = 0;
    let totalEntries = 0;
    for (const ev of eventsData) {
      const sheet = store[ev.slug];
      if (!sheet || sheet.entries.length === 0) continue;
      totalEntries += sheet.entries.length;
      if (sheet.published) publishedCount += 1;
      else draftCount += 1;
    }
    const totalLockedParticipants = Object.keys(lockedDb).length;
    const totalColleges = getLockedRegistrationsByCollege(lockedDb).length;
    return {
      publishedCount,
      draftCount,
      totalEntries,
      totalLockedParticipants,
      totalColleges,
    };
  }, [store, lockedDb]);

  // Overall college leaderboard across all published events
  const overallLeaderboard = useMemo(() => getCollegeLeaderboard(store), [store]);

  // Calculated preview of the currently edited event before publishing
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
      setStatusNotice("All locked performers for this mission are already loaded.");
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
      "Auto-calculated standings (1st: +30, 2nd: +20, 3rd: +10). Review below before publishing."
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
      setStatusNotice("Add at least one scored team/participant before publishing.");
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
        ? `Published ${cleaned.length} score(s) for ${activeEvent.title}. Live on Results page!`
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
    for (const ev of eventsData) {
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
    setStatusNotice(`Published ${count} additional scored event(s) to the live Results page!`);
  };

  return (
    <main className="min-h-screen w-full px-4 pt-24 pb-28 sm:px-8 lg:px-10">
      <div className="mx-auto w-full max-w-7xl space-y-6">
        {/* Admin Header Strip */}
        <section className="profile-celtic-card overflow-hidden p-2 sm:p-3">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#D4B074]/55 bg-[#0f6b56]/25 text-[#FFD166]">
                <ShieldCheck className="h-6 w-6" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded border border-[#6EE7B7]/45 bg-[#6EE7B7]/12 px-2 py-0.5 font-mono-hud text-[10px] font-bold tracking-wider text-[#BFF0D5] uppercase">
                    {admin.role} Access
                  </span>
                  <span className="font-mono-hud text-[10px] text-[#D4B074] uppercase">
                    Signed in as {admin.name}
                  </span>
                </div>
                <h1 className="font-display mt-1 text-xl font-bold text-[#F2ECE1] sm:text-2xl">
                  Judging, Teams &amp; Score Publishing Portal
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handlePublishAllScored}
                className="glow-btn-assemble inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-4 text-xs font-semibold"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Publish All Scored</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigatePage("results")}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#D4B074]/45 bg-[#071011]/85 px-3.5 text-xs font-semibold text-[#F2ECE1] hover:border-[#6EE7B7]"
              >
                <Trophy className="h-3.5 w-3.5 text-[#D4B074]" />
                <span>View Results</span>
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-amber-400/45 bg-amber-900/25 px-3.5 text-xs font-semibold text-amber-200 hover:bg-amber-900/40"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#A1D0B5]/20 pt-4 sm:grid-cols-5">
            <div className="rounded-xl border border-[#A1D0B5]/20 bg-[#071011]/75 px-4 py-3">
              <p className="font-mono-hud text-[10px] text-[#8FA39A] uppercase">Locked Colleges</p>
              <p className="font-display mt-0.5 text-xl font-bold text-[#F2ECE1]">
                {stats.totalColleges}
              </p>
            </div>
            <div className="rounded-xl border border-[#A1D0B5]/20 bg-[#071011]/75 px-4 py-3">
              <p className="font-mono-hud text-[10px] text-[#8FA39A] uppercase">
                Locked Participants
              </p>
              <p className="font-display mt-0.5 text-xl font-bold text-[#BFF0D5]">
                {stats.totalLockedParticipants}
              </p>
            </div>
            <div className="rounded-xl border border-[#6EE7B7]/30 bg-[#071011]/75 px-4 py-3">
              <p className="font-mono-hud text-[10px] text-[#6EE7B7] uppercase">Published Live</p>
              <p className="font-display mt-0.5 text-xl font-bold text-[#BFF0D5]">
                {stats.publishedCount}/{eventsData.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#D4B074]/30 bg-[#071011]/75 px-4 py-3">
              <p className="font-mono-hud text-[10px] text-[#D4B074] uppercase">Saved Drafts</p>
              <p className="font-display mt-0.5 text-xl font-bold text-[#F1D38D]">
                {stats.draftCount}
              </p>
            </div>
            <div className="rounded-xl border border-[#A1D0B5]/20 bg-[#071011]/75 px-4 py-3">
              <p className="font-mono-hud text-[10px] text-[#8FA39A] uppercase">Points Rule</p>
              <p className="font-mono-hud mt-1 text-xs font-bold text-[#FFD166]">
                1st: 30 · 2nd: 20 · 3rd: 10
              </p>
            </div>
          </div>
        </section>

        {/* View Switcher Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab("score")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-4 py-2 font-mono-hud text-xs font-bold tracking-wider uppercase transition ${
              tab === "score"
                ? "border-[#6EE7B7] bg-[#0f6b56]/35 text-[#BFF0D5]"
                : "border-[#A1D0B5]/25 bg-[#071011]/80 text-[#8FA39A] hover:text-white"
            }`}
          >
            <Award className="h-3.5 w-3.5" />
            <span>Score Events</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("registered")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-4 py-2 font-mono-hud text-xs font-bold tracking-wider uppercase transition ${
              tab === "registered"
                ? "border-[#6EE7B7] bg-[#0f6b56]/35 text-[#BFF0D5]"
                : "border-[#A1D0B5]/25 bg-[#071011]/80 text-[#8FA39A] hover:text-white"
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>Registered (College-Wise · {stats.totalColleges})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("overview")}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-4 py-2 font-mono-hud text-xs font-bold tracking-wider uppercase transition ${
              tab === "overview"
                ? "border-[#D4B074] bg-[#D4B074]/18 text-[#F1D38D]"
                : "border-[#A1D0B5]/25 bg-[#071011]/80 text-[#8FA39A] hover:text-white"
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            <span>College Leaderboard &amp; Publish ({stats.publishedCount}/{eventsData.length})</span>
          </button>
        </div>

        {tab === "score" ? (
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Left Event Picker Rail */}
            <aside className="profile-celtic-card flex max-h-[74vh] flex-col p-1 sm:p-2 lg:col-span-4">
              <div className="relative mb-3">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8FA39A]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search mission or club..."
                  className="h-9 w-full rounded-lg border border-[#A1D0B5]/30 bg-[#071011]/85 pr-3 pl-9 text-xs text-[#F2ECE1] placeholder:text-[#7f938a] focus:border-[#6EE7B7] focus:outline-none"
                />
              </div>

              <div className="parchment-scroll flex-1 space-y-1.5 overflow-y-auto pr-1">
                {filteredEvents.map((ev) => {
                  const sheet = store[ev.slug];
                  const isActive = ev.slug === activeEvent.slug;
                  const count = sheet?.entries.length ?? 0;
                  const lockedCount = getLockedPerformersForEvent(lockedDb, ev.slug).length;
                  const badge = sheet?.published
                    ? { label: "Live", cls: "border-[#6EE7B7]/45 bg-[#6EE7B7]/15 text-[#BFF0D5]" }
                    : count > 0
                      ? { label: "Draft", cls: "border-[#D4B074]/45 bg-[#D4B074]/15 text-[#F1D38D]" }
                      : { label: "Empty", cls: "border-white/10 bg-white/5 text-[#7f938a]" };

                  return (
                    <button
                      key={ev.slug}
                      type="button"
                      onClick={() => setSelectedSlug(ev.slug)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left transition ${
                        isActive
                          ? "border-[#6EE7B7]/70 bg-[#0f6b56]/30 text-white"
                          : "border-[#A1D0B5]/18 bg-[#071011]/70 text-[#CFD9D2] hover:border-[#D4B074]/50"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold">{ev.title}</p>
                        <p className="truncate font-mono-hud text-[10px] text-[#8FA39A] uppercase">
                          Day {ev.day} · {ev.club ?? "General"} · {lockedCount} locked · {count} scored
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded border px-1.5 py-0.5 font-mono-hud text-[9.5px] font-bold uppercase ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Right Scoring Sheet Editor */}
            <section className="profile-celtic-card flex flex-col gap-4 p-2 sm:p-4 lg:col-span-8">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#A1D0B5]/20 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-hud text-[10px] font-bold tracking-wider text-[#D4B074] uppercase">
                      Day {activeEvent.day} · {activeEvent.club ?? "Mission"} ·{" "}
                      {activeEvent.mode === "solo" ? "Solo" : "Team"}
                    </span>
                    {activeSheet?.published ? (
                      <span className="inline-flex items-center gap-1 rounded border border-[#6EE7B7]/50 bg-[#6EE7B7]/15 px-2 py-0.5 font-mono-hud text-[10px] font-bold text-[#BFF0D5] uppercase">
                        <CheckCircle2 className="h-3 w-3" /> Published Live
                      </span>
                    ) : (
                      <span className="rounded border border-[#D4B074]/40 bg-[#D4B074]/10 px-2 py-0.5 font-mono-hud text-[10px] font-bold text-[#F1D38D] uppercase">
                        Draft Mode
                      </span>
                    )}
                  </div>
                  <h2 className="font-display mt-1 text-2xl font-bold text-[#F2ECE1]">
                    {activeEvent.title}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSyncLockedPerformers}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#6EE7B7]/45 bg-[#0f6b56]/25 px-3 text-xs font-semibold text-[#BFF0D5] hover:bg-[#0f6b56]/40"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    <span>Load Locked ({lockedPerformers.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAutoRankAndPreview}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#D4B074]/45 bg-[#D4B074]/12 px-3 text-xs font-semibold text-[#F1D38D] hover:bg-[#D4B074]/22"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Auto-Rank &amp; Preview</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#A1D0B5]/35 bg-white/5 px-3 text-xs font-semibold text-[#F2ECE1] hover:border-[#6EE7B7]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Team</span>
                  </button>
                </div>
              </div>

              {/* Locked Performers Strip for quick visibility */}
              {lockedPerformers.length > 0 ? (
                <div className="rounded-xl border border-[#6EE7B7]/25 bg-[#071011]/75 p-3">
                  <p className="font-mono-hud text-[10px] font-bold tracking-wider text-[#6EE7B7] uppercase">
                    Confirmed Locked Performers ({lockedPerformers.length})
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {lockedPerformers.map((lp) => (
                      <span
                        key={lp.key}
                        className="rounded-lg border border-[#A1D0B5]/25 bg-[#0c1a1c] px-2.5 py-1 text-[11px] text-[#CFD9D2]"
                      >
                        <strong className="text-white">{lp.teamName}</strong> · {lp.collegeName}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              {statusNotice ? (
                <div className="rounded-lg border border-[#6EE7B7]/40 bg-[#0f6b56]/25 px-3.5 py-2 text-xs font-semibold text-[#BFF0D5]">
                  {statusNotice}
                </div>
              ) : null}

              {/* Editable Score Rows */}
              <div className="space-y-3">
                {draftEntries.map((row, idx) => (
                  <div
                    key={row.id}
                    className="grid gap-2.5 rounded-xl border border-[#A1D0B5]/22 bg-[#071011]/82 p-3 sm:grid-cols-12 sm:items-end"
                  >
                    <div className="sm:col-span-3">
                      <label className="mb-1 block font-mono-hud text-[9.5px] font-semibold text-[#8FA39A] uppercase">
                        #{idx + 1} Team / Participant
                      </label>
                      <input
                        type="text"
                        value={row.teamName}
                        onChange={(e) => updateEntry(row.id, "teamName", e.target.value)}
                        placeholder="e.g. Team Rhythm"
                        className="h-9 w-full rounded-lg border border-[#A1D0B5]/28 bg-[#0b1517] px-2.5 text-xs text-white placeholder:text-[#64748b] focus:border-[#6EE7B7] focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="mb-1 block font-mono-hud text-[9.5px] font-semibold text-[#8FA39A] uppercase">
                        College
                      </label>
                      <input
                        type="text"
                        value={row.collegeName}
                        onChange={(e) => updateEntry(row.id, "collegeName", e.target.value)}
                        placeholder="e.g. TCE Madurai"
                        className="h-9 w-full rounded-lg border border-[#A1D0B5]/28 bg-[#0b1517] px-2.5 text-xs text-white placeholder:text-[#64748b] focus:border-[#6EE7B7] focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2 sm:col-span-3">
                      <div>
                        <label className="mb-1 block font-mono-hud text-[9.5px] font-semibold text-[#8FA39A] uppercase">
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
                          className="h-9 w-full rounded-lg border border-[#D4B074]/35 bg-[#0b1517] px-2.5 font-mono-hud text-xs font-bold text-[#F1D38D] focus:border-[#D4B074] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-mono-hud text-[9.5px] font-semibold text-[#8FA39A] uppercase">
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
                          className="h-9 w-full rounded-lg border border-[#A1D0B5]/28 bg-[#0b1517] px-1.5 text-xs text-white focus:border-[#6EE7B7] focus:outline-none"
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
                        <label className="mb-1 block font-mono-hud text-[9.5px] font-semibold text-[#8FA39A] uppercase">
                          Remarks / Members
                        </label>
                        <input
                          type="text"
                          value={row.remarks ?? ""}
                          onChange={(e) => updateEntry(row.id, "remarks", e.target.value)}
                          placeholder="Optional note"
                          className="h-9 w-full rounded-lg border border-[#A1D0B5]/28 bg-[#0b1517] px-2.5 text-xs text-white placeholder:text-[#64748b] focus:border-[#6EE7B7] focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(row.id)}
                        aria-label="Remove entry"
                        className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/15 text-[#8FA39A] hover:border-amber-400/60 hover:text-amber-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Calculated Preview Panel before Publishing */}
              {showPreview && calculatedPreview.length > 0 ? (
                <div className="rounded-xl border border-[#D4B074]/45 bg-[#091415]/90 p-4">
                  <div className="flex items-center justify-between gap-2 border-b border-[#D4B074]/25 pb-2.5">
                    <p className="font-mono-hud text-[10.5px] font-bold tracking-wider text-[#FFD166] uppercase">
                      Calculated Event Standings Preview (Not Published Until Confirmed)
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowPreview(false)}
                      className="cursor-pointer font-mono-hud text-[10px] text-[#8FA39A] hover:text-white"
                    >
                      Hide
                    </button>
                  </div>
                  <ul className="mt-3 space-y-2">
                    {calculatedPreview.map((entry) => (
                      <li
                        key={entry.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#071011] px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono-hud font-bold text-[#FFD166]">
                            {entry.rank ? `#${entry.rank}` : "—"}
                          </span>
                          <span className="font-bold text-white">{entry.teamName}</span>
                          <span className="text-[#8FA39A]">· {entry.collegeName || "College"}</span>
                        </div>
                        <div className="flex items-center gap-3 font-mono-hud">
                          <span className="text-[#CFD9D2]">Score: {entry.score}</span>
                          {entry.rank ? (
                            <span className="rounded bg-[#0f6b56]/40 px-2 py-0.5 font-bold text-[#6EE7B7]">
                              +{RANK_POINTS[entry.rank]} Trophy Pts
                            </span>
                          ) : null}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {/* Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#A1D0B5]/20 pt-4">
                <p className="font-mono-hud text-[10.5px] text-[#8FA39A]">
                  {activeSheet?.updatedBy
                    ? `Last updated by ${activeSheet.updatedBy}`
                    : "Not saved yet — enter scores, preview, and publish."}
                </p>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => persistCurrentEvent(false)}
                    className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-[#A1D0B5]/35 bg-white/5 px-4 text-xs font-semibold text-[#F2ECE1] hover:border-[#D4B074]"
                  >
                    <Save className="h-4 w-4 text-[#D4B074]" />
                    <span>Save Draft</span>
                  </button>

                  {activeSheet?.published ? (
                    <button
                      type="button"
                      onClick={() => persistCurrentEvent(false)}
                      className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-amber-400/50 bg-amber-900/30 px-4 text-xs font-semibold text-amber-200 hover:bg-amber-900/45"
                    >
                      <EyeOff className="h-4 w-4" />
                      <span>Unpublish</span>
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => persistCurrentEvent(true)}
                    className="glow-btn-assemble inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg px-5 text-xs font-semibold uppercase"
                  >
                    <Send className="h-4 w-4" />
                    <span>{activeSheet?.published ? "Update Live Scores" : "Publish Event Results"}</span>
                  </button>
                </div>
              </div>
            </section>
          </div>
        ) : tab === "registered" ? (
          /* Registered Participants (College-Wise -> Multiple Teams) */
          <section className="space-y-4">
            <div className="profile-celtic-card flex flex-wrap items-center justify-between gap-3 p-2 sm:p-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#F2ECE1]">
                  Confirmed &amp; Locked Participants (College-Wise)
                </h2>
                <p className="text-xs text-[#8FA39A]">
                  Participants who confirmed &amp; locked their Mission Cart appear here grouped by
                  college and teams.
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8FA39A]" />
                <input
                  type="text"
                  value={collegeSearch}
                  onChange={(e) => setCollegeSearch(e.target.value)}
                  placeholder="Search college, team, or ID..."
                  className="h-9 w-full rounded-lg border border-[#A1D0B5]/30 bg-[#071011]/85 pr-3 pl-9 text-xs text-[#F2ECE1] placeholder:text-[#7f938a] focus:border-[#6EE7B7] focus:outline-none"
                />
              </div>
            </div>

            {collegeGroups.length === 0 ? (
              <div className="profile-celtic-card p-8 text-center text-sm text-[#8FA39A]">
                No participants have confirmed &amp; locked their Mission Cart yet. Once a
                participant clicks <strong className="text-[#FFD166]">Confirm &amp; Lock Missions</strong> in
                the Mission Cart page, their college, team, and events will appear here.
              </div>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {collegeGroups.map((col) => (
                  <article
                    key={col.collegeName}
                    className="profile-celtic-card flex flex-col gap-4 p-2 sm:p-3"
                  >
                    <div className="flex items-start justify-between gap-2 border-b border-[#A1D0B5]/20 pb-3">
                      <div className="flex items-center gap-2.5">
                        <GraduationCap className="h-5 w-5 shrink-0 text-[#6EE7B7]" />
                        <div>
                          <h3 className="font-display text-lg font-bold text-[#F2ECE1]">
                            {col.collegeName}
                          </h3>
                          <p className="font-mono-hud text-[10px] text-[#D4B074] uppercase">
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
                          className="rounded-xl border border-[#A1D0B5]/22 bg-[#071011]/82 p-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="flex items-center gap-1.5 text-sm font-bold text-white">
                              <Users className="h-3.5 w-3.5 text-[#D4B074]" />
                              <span>{team.teamName}</span>
                            </p>
                            <span className="font-mono-hud text-[10px] text-[#6EE7B7]">
                              {team.members.length} member{team.members.length === 1 ? "" : "s"}
                            </span>
                          </div>

                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {team.members.map((m) => (
                              <span
                                key={m.participantId}
                                className="rounded border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-[#CFD9D2]"
                              >
                                {m.fullName}{" "}
                                <span className="font-mono-hud text-[10px] text-[#8FA39A]">
                                  ({m.participantId})
                                </span>
                              </span>
                            ))}
                          </div>

                          <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-white/10 pt-2">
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
                                  className="cursor-pointer rounded border border-[#6EE7B7]/35 bg-[#0f6b56]/25 px-2 py-0.5 font-mono-hud text-[10px] font-semibold text-[#BFF0D5] hover:border-[#6EE7B7]"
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
            <section className="profile-celtic-card overflow-hidden p-2 sm:p-4">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Trophy className="h-5 w-5 text-[#FFD166]" />
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#F2ECE1] sm:text-xl">
                      Overall College Leaderboard (Published Results)
                    </h2>
                    <p className="font-mono-hud text-[10px] text-[#8FA39A] uppercase">
                      Points: 1st = 30 · 2nd = 20 · 3rd = 10
                    </p>
                  </div>
                </div>
              </div>

              {overallLeaderboard.length === 0 ? (
                <p className="py-4 text-sm text-[#8FA39A]">
                  Publish at least one scored event to compute the overall college leaderboard.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[540px] border-collapse text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-[#A1D0B5]/20 font-mono-hud text-[10px] tracking-wider text-[#D4B074] uppercase">
                        <th className="py-2.5 pr-3">Rank</th>
                        <th className="py-2.5 pr-3">College</th>
                        <th className="py-2.5 px-2 text-center">1st (×30)</th>
                        <th className="py-2.5 px-2 text-center">2nd (×20)</th>
                        <th className="py-2.5 px-2 text-center">3rd (×10)</th>
                        <th className="py-2.5 pl-3 text-right">Total Points</th>
                        <th className="py-2.5 pl-3 text-right">Raw Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {overallLeaderboard.map((row, idx) => (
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
              )}
            </section>

            {/* Event-wise Publish Grid */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {eventsData.map((ev) => {
                const sheet = store[ev.slug];
                const count = sheet?.entries.length ?? 0;
                const winner =
                  sheet?.entries.find((e) => e.rank === 1) ??
                  [...(sheet?.entries ?? [])].sort((a, b) => b.score - a.score)[0];

                return (
                  <article
                    key={ev.slug}
                    className="profile-celtic-card flex flex-col justify-between p-2 sm:p-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-mono-hud text-[10px] font-semibold text-[#D4B074] uppercase">
                          Day {ev.day} · {ev.club ?? "Mission"}
                        </span>
                        {sheet?.published ? (
                          <span className="rounded border border-[#6EE7B7]/45 bg-[#6EE7B7]/15 px-2 py-0.5 font-mono-hud text-[9.5px] font-bold text-[#BFF0D5] uppercase">
                            Published
                          </span>
                        ) : count > 0 ? (
                          <span className="rounded border border-[#D4B074]/45 bg-[#D4B074]/15 px-2 py-0.5 font-mono-hud text-[9.5px] font-bold text-[#F1D38D] uppercase">
                            Draft
                          </span>
                        ) : (
                          <span className="rounded border border-white/10 bg-white/5 px-2 py-0.5 font-mono-hud text-[9.5px] text-[#7f938a] uppercase">
                            No Scores
                          </span>
                        )}
                      </div>
                      <h3 className="font-display mt-2 text-lg font-bold text-[#F2ECE1]">
                        {ev.title}
                      </h3>
                      {winner ? (
                        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#CFD9D2]">
                          <Award className="h-3.5 w-3.5 shrink-0 text-[#FFD166]" />
                          <span className="truncate">
                            Top: <strong className="text-white">{winner.teamName}</strong> (
                            {winner.score} pts)
                          </span>
                        </p>
                      ) : (
                        <p className="mt-1.5 text-xs text-[#7f938a]">No scores entered yet.</p>
                      )}
                    </div>

                    <div className="mt-4 flex items-center gap-2 border-t border-[#A1D0B5]/18 pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSlug(ev.slug);
                          setTab("score");
                        }}
                        className="flex-1 cursor-pointer rounded-lg border border-[#A1D0B5]/30 bg-white/5 py-1.5 text-xs font-semibold text-[#F2ECE1] hover:border-[#6EE7B7]"
                      >
                        Score / Edit
                      </button>
                      {count > 0 ? (
                        <button
                          type="button"
                          onClick={() => handleTogglePublishEvent(ev.slug, !sheet?.published)}
                          className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                            sheet?.published
                              ? "border-amber-400/45 bg-amber-900/25 text-amber-200"
                              : "border-[#6EE7B7]/45 bg-[#0f6b56]/35 text-[#BFF0D5]"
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
