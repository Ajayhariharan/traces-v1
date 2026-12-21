import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Award,
  Building2,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trophy,
  Unlock,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { eventsData } from "@/data/events";
import {
  adminSaveParticipantRecord,
  adminUnlockParticipantRecord,
  getLockedPerformersForEvent,
  getLockedRegistrationsByCollege,
  loadLockedDb,
  LOCKED_DB_UPDATED_EVENT,
  type LockedParticipantRecord,
  type LockedRegistrationMap,
  type SupabaseParticipantRow,
  syncParticipantsFromSupabase,
} from "@/lib/localDb";
import { findClashingMission, formatTimeRange } from "@/lib/missionSchedule";
import {
  type AdminSession,
  autoRankEntries,
  getCollegeLeaderboard,
  getEventsForAdmin,
  loadScoreStore,
  RANK_POINTS,
  saveScoreStore,
  type ScoreStoreMap,
  syncScoresFromSupabase,
  type TeamScoreEntry,
} from "@/lib/scoresStore";
import { isSupabaseConfigured } from "@/lib/supabase";
import type { PageRoute } from "@/types/navigation";

interface SheetParticipantItem {
  participantId: string;
  fullName: string;
  dob?: string;
  gender?: string;
  collegeName: string;
  department: string;
  yearOfStudy: string;
  maskedMobile: string;
  eventTitles: string[];
  teamName: string;
  accommodationRequired?: string;
  paymentStatus?: string;
}

interface UnifiedParticipantRow {
  participantId: string;
  fullName: string;
  dob?: string;
  gender?: string;
  collegeName: string;
  teamName: string;
  department: string;
  yearOfStudy: string;
  maskedMobile: string;
  lockedSlugs: string[];
  sheetEventTitles: string[];
  isLocked: boolean;
  lockedAt?: string;
  accommodationRequired?: string;
  paymentStatus?: string;
}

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
  const [participantSearch, setParticipantSearch] = useState("");
  const [participantFilter, setParticipantFilter] = useState<"all" | "locked" | "unlocked">("all");
  const [sheetParticipants, setSheetParticipants] = useState<SheetParticipantItem[]>([]);
  const [supabaseParticipants, setSupabaseParticipants] = useState<SupabaseParticipantRow[]>([]);
  const [sheetLoading, setSheetLoading] = useState(false);
  const [sheetError, setSheetError] = useState<string | null>(null);
  const [editingParticipant, setEditingParticipant] = useState<UnifiedParticipantRow | null>(null);
  const [editForm, setEditForm] = useState<{
    fullName: string;
    dob: string;
    collegeName: string;
    teamName: string;
    department: string;
    yearOfStudy: string;
    maskedMobile: string;
    lockedSlugs: string[];
  } | null>(null);
  const [editEventFilter, setEditEventFilter] = useState("");
  const [editClashError, setEditClashError] = useState<string | null>(null);
  const [scoreDayFilter, setScoreDayFilter] = useState<"all" | 1 | 2>("all");
  const [overviewDayFilter, setOverviewDayFilter] = useState<1 | 2>(1);
  const [tab, setTab] = useState<"score" | "participants" | "registered" | "overview">(
    admin.role === "Admin" ? "participants" : "score"
  );
  const [draftEntries, setDraftEntries] = useState<TeamScoreEntry[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const isMasterAdmin = admin.role === "Admin";

  const fetchLiveParticipants = async () => {
    if (!isMasterAdmin) return;
    let adminPassword = "";
    try {
      adminPassword = window.sessionStorage.getItem("traces_admin_api_key") || "";
    } catch {
      adminPassword = "";
    }
    if (!adminPassword) return;
    setSheetLoading(true);
    setSheetError(null);
    try {
      const res = await fetch("/api/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "admin_list",
          adminId: admin.name,
          adminPassword,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        authenticated?: boolean;
        participants?: SheetParticipantItem[];
        error?: string;
      };
      if (!res.ok || !json.authenticated || !Array.isArray(json.participants)) {
        setSheetError(json.error || "Live Google Sheet sync unavailable locally.");
        return;
      }
      setSheetParticipants(json.participants);
    } catch {
      setSheetError("Live Google Sheet sync unavailable locally (showing Supabase/local database).");
    } finally {
      setSheetLoading(false);
    }
  };

  const syncAllFromSupabase = async () => {
    const [sbRows, sbScores] = await Promise.all([
      syncParticipantsFromSupabase(),
      syncScoresFromSupabase(),
    ]);
    if (sbRows.length > 0) {
      setSupabaseParticipants(sbRows);
      setLockedDb(loadLockedDb());
    }
    if (sbScores) {
      setStore(sbScores);
    }
  };

  useEffect(() => {
    void syncAllFromSupabase();
    if (isMasterAdmin) {
      void fetchLiveParticipants();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMasterAdmin]);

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
    return visibleEvents.filter((ev) => {
      if (scoreDayFilter !== "all" && ev.day !== scoreDayFilter) return false;
      if (!q) return true;
      return `${ev.title} ${ev.club ?? ""} ${ev.venue ?? ""}`.toLowerCase().includes(q);
    });
  }, [visibleEvents, searchQuery, scoreDayFilter]);

  const day1ScoreEvents = useMemo(
    () => filteredEvents.filter((ev) => ev.day === 1),
    [filteredEvents]
  );
  const day2ScoreEvents = useMemo(
    () => filteredEvents.filter((ev) => ev.day === 2),
    [filteredEvents]
  );

  const overviewDayEvents = useMemo(
    () => visibleEvents.filter((ev) => ev.day === overviewDayFilter),
    [visibleEvents, overviewDayFilter]
  );

  const collegeGroups = useMemo(() => {
    const all = getLockedRegistrationsByCollege(lockedDb);
    const scoped =
      admin.role === "Admin" || admin.role === "Faculty"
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

  const unifiedParticipants = useMemo(() => {
    const map = new Map<string, UnifiedParticipantRow>();

    for (const sp of sheetParticipants) {
      const pid = sp.participantId.trim().toUpperCase();
      map.set(pid, {
        participantId: pid,
        fullName: sp.fullName,
        dob: sp.dob,
        gender: sp.gender,
        collegeName: sp.collegeName || "Participating College",
        teamName: sp.teamName?.trim() || `${sp.fullName} (${pid})`,
        department: sp.department,
        yearOfStudy: sp.yearOfStudy,
        maskedMobile: sp.maskedMobile,
        lockedSlugs: [],
        sheetEventTitles: sp.eventTitles ?? [],
        isLocked: false,
        accommodationRequired: sp.accommodationRequired,
        paymentStatus: sp.paymentStatus,
      });
    }

    for (const sb of supabaseParticipants) {
      const pid = sb.participant_id.trim().toUpperCase();
      const existing = map.get(pid);
      map.set(pid, {
        participantId: pid,
        fullName: sb.full_name,
        dob: sb.dob ?? existing?.dob,
        gender: sb.gender ?? existing?.gender,
        collegeName: sb.college_name || "Participating College",
        teamName: sb.team_name?.trim() || `${sb.full_name} (${pid})`,
        department: sb.department ?? "",
        yearOfStudy: sb.year_of_study ?? "",
        maskedMobile: sb.mobile ?? "Not provided",
        lockedSlugs: Array.isArray(sb.selected_events) ? sb.selected_events : [],
        sheetEventTitles: Array.isArray(sb.sheet_event_titles)
          ? sb.sheet_event_titles
          : (existing?.sheetEventTitles ?? []),
        isLocked: Boolean(sb.is_locked),
        lockedAt: sb.locked_at ?? undefined,
        accommodationRequired: sb.accommodation_required ?? existing?.accommodationRequired,
        paymentStatus: sb.payment_status ?? existing?.paymentStatus,
      });
    }

    for (const rec of Object.values(lockedDb)) {
      const pid = rec.participantId.trim().toUpperCase();
      const existing = map.get(pid);
      map.set(pid, {
        participantId: pid,
        fullName: rec.fullName,
        dob: rec.dob ?? existing?.dob,
        gender: rec.gender ?? existing?.gender,
        collegeName: rec.collegeName,
        teamName: rec.teamName,
        department: rec.department,
        yearOfStudy: rec.yearOfStudy,
        maskedMobile: rec.maskedMobile,
        lockedSlugs: rec.lockedSlugs,
        sheetEventTitles: rec.sheetEventTitles ?? existing?.sheetEventTitles ?? [],
        isLocked: true,
        lockedAt: rec.lockedAt,
        accommodationRequired: rec.accommodationRequired ?? existing?.accommodationRequired,
        paymentStatus: rec.paymentStatus ?? existing?.paymentStatus,
      });
    }

    const allRows = Array.from(map.values()).sort(
      (a, b) =>
        a.collegeName.localeCompare(b.collegeName) ||
        a.teamName.localeCompare(b.teamName) ||
        a.fullName.localeCompare(b.fullName)
    );

    if (admin.role === "Coordinator") {
      return allRows.filter((r) => r.lockedSlugs.some((s) => visibleSlugSet.has(s)));
    }
    return allRows;
  }, [sheetParticipants, supabaseParticipants, lockedDb, admin.role, visibleSlugSet]);

  const teamMembersByKey = useMemo(() => {
    const groups = new Map<string, UnifiedParticipantRow[]>();
    for (const row of unifiedParticipants) {
      const key = `${row.collegeName.trim().toLowerCase()}::${row.teamName.trim().toLowerCase()}`;
      const list = groups.get(key) ?? [];
      list.push(row);
      groups.set(key, list);
    }
    return groups;
  }, [unifiedParticipants]);

  const filteredParticipants = useMemo(() => {
    const q = participantSearch.trim().toLowerCase();
    return unifiedParticipants.filter((row) => {
      if (participantFilter === "locked" && !row.isLocked) return false;
      if (participantFilter === "unlocked" && row.isLocked) return false;
      if (!q) return true;
      const eventNames = row.lockedSlugs
        .map((s) => eventsData.find((e) => e.slug === s)?.title ?? s)
        .join(" ");
      return `${row.participantId} ${row.fullName} ${row.collegeName} ${row.teamName} ${row.department} ${eventNames} ${row.sheetEventTitles.join(" ")}`
        .toLowerCase()
        .includes(q);
    });
  }, [unifiedParticipants, participantFilter, participantSearch]);

  const openParticipantEditor = (row: UnifiedParticipantRow) => {
    setEditingParticipant(row);
    setEditForm({
      fullName: row.fullName,
      dob: row.dob ?? "",
      collegeName: row.collegeName,
      teamName: row.teamName,
      department: row.department,
      yearOfStudy: row.yearOfStudy,
      maskedMobile: row.maskedMobile,
      lockedSlugs: [...row.lockedSlugs],
    });
    setEditEventFilter("");
    setEditClashError(null);
  };

  const handleSaveParticipantEdit = () => {
    if (!editingParticipant || !editForm) return;
    const saved: LockedParticipantRecord = adminSaveParticipantRecord({
      participantId: editingParticipant.participantId,
      fullName: editForm.fullName,
      dob: editForm.dob.trim() || undefined,
      collegeName: editForm.collegeName,
      teamName: editForm.teamName,
      department: editForm.department,
      yearOfStudy: editForm.yearOfStudy,
      gender: editingParticipant.gender,
      maskedMobile: editForm.maskedMobile,
      sheetEventTitles: editingParticipant.sheetEventTitles,
      lockedSlugs: editForm.lockedSlugs,
      lockedAt: editingParticipant.lockedAt || new Date().toISOString(),
      accommodationRequired: editingParticipant.accommodationRequired,
      paymentStatus: editingParticipant.paymentStatus,
    });
    setLockedDb(loadLockedDb());
    setStatusNotice(
      `Updated ${saved.fullName} (${saved.participantId}) — ${saved.lockedSlugs.length} confirmed event(s).`
    );
    setEditingParticipant(null);
    setEditForm(null);
    setEditClashError(null);
  };

  const handleUnlockParticipant = () => {
    if (!editingParticipant) return;
    adminUnlockParticipantRecord(editingParticipant.participantId);
    setLockedDb(loadLockedDb());
    setStatusNotice(
      `Unlocked mission cart for ${editingParticipant.fullName} (${editingParticipant.participantId}).`
    );
    setEditingParticipant(null);
    setEditForm(null);
    setEditClashError(null);
  };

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

  const liveRankMap = useMemo(() => {
    const valid = draftEntries.filter((e) => e.teamName.trim());
    const ranked = autoRankEntries(valid);
    const map = new Map<string, 1 | 2 | 3 | null>();
    for (const r of ranked) map.set(r.id, r.rank);
    return map;
  }, [draftEntries]);

  const calculatedPreview = useMemo(() => {
    const valid = draftEntries.filter((e) => e.teamName.trim());
    return autoRankEntries(valid);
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
    const cleaned = autoRankEntries(
      draftEntries
        .map((e) => ({
          ...e,
          teamName: e.teamName.trim(),
          collegeName: e.collegeName.trim() || "Participating College",
          score: Number.isFinite(Number(e.score)) ? Number(e.score) : 0,
          remarks: e.remarks?.trim() || "",
        }))
        .filter((e) => e.teamName.length > 0)
    );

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
        {/* Dark SaaS Top Bar & Summary Metrics */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/95 p-4 shadow-xl sm:p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-3 sm:items-center">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/30">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ${
                      isMasterAdmin
                        ? "bg-amber-500/15 text-amber-300 ring-amber-500/35"
                        : "bg-indigo-500/15 text-indigo-300 ring-indigo-500/30"
                    }`}
                  >
                    {admin.role}
                  </span>
                  <span className="text-xs text-slate-400">
                    Signed in as <strong className="text-slate-200">{admin.name}</strong>
                  </span>
                  <span
                    className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-semibold ring-1 ${
                      isSupabaseConfigured()
                        ? "bg-emerald-500/10 text-emerald-300 ring-emerald-500/30"
                        : "bg-slate-800 text-slate-400 ring-slate-700"
                    }`}
                  >
                    {isSupabaseConfigured() ? "Supabase Connected" : "Local Storage"}
                  </span>
                </div>
                <h1 className="mt-1 text-lg font-bold tracking-tight text-white sm:text-2xl">
                  {isMasterAdmin
                    ? "Admin Portal — Participants, Events & Scoring"
                    : `${admin.role} Portal — Scoring & Results`}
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
                <span>View Leaderboard</span>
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

        {/* Segmented Navigation Tabs */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setTab("participants")}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              tab === "participants"
                ? "bg-indigo-600 text-white shadow-sm"
                : "border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800"
            }`}
          >
            <Users className="h-4 w-4" />
            <span>Participants &amp; Teams ({unifiedParticipants.length})</span>
          </button>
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
            <span>Score Events ({visibleEvents.length})</span>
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
            <span>Colleges ({stats.totalColleges})</span>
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

        {tab === "participants" ? (
          <section className="space-y-4">
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/95 p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-bold text-white">
                    Participants, Teams &amp; Selected Events
                  </h2>
                  <p className="text-xs text-slate-400">
                    View participant details, team members, confirmed events, and check for time clashes when editing.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void syncAllFromSupabase();
                      if (isMasterAdmin) void fetchLiveParticipants();
                    }}
                    disabled={sheetLoading}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${sheetLoading ? "animate-spin" : ""}`} />
                    <span>{sheetLoading ? "Syncing..." : "Refresh Data"}</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: "all", label: `All (${unifiedParticipants.length})` },
                      {
                        id: "locked",
                        label: `Confirmed & Locked (${unifiedParticipants.filter((p) => p.isLocked).length})`,
                      },
                      {
                        id: "unlocked",
                        label: `Not Locked (${unifiedParticipants.filter((p) => !p.isLocked).length})`,
                      },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setParticipantFilter(f.id)}
                      className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        participantFilter === f.id
                          ? "bg-indigo-600 text-white"
                          : "border border-slate-800 bg-slate-950 text-slate-300 hover:bg-slate-800"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-80">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={participantSearch}
                    onChange={(e) => setParticipantSearch(e.target.value)}
                    placeholder="Search ID, name, college, team, or event..."
                    className="h-9 w-full rounded-lg border border-slate-700 bg-slate-950 pr-3 pl-9 text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              {sheetError ? (
                <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                  {sheetError}
                </p>
              ) : null}
              {statusNotice ? (
                <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                  {statusNotice}
                </p>
              ) : null}
            </div>

            {filteredParticipants.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-8 text-center text-sm text-slate-400">
                No participants match the current filter.
              </div>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {filteredParticipants.map((row) => {
                  const teamKey = `${row.collegeName.trim().toLowerCase()}::${row.teamName.trim().toLowerCase()}`;
                  const teammates = (teamMembersByKey.get(teamKey) ?? []).filter(
                    (m) => m.participantId !== row.participantId
                  );

                  return (
                    <article
                      key={row.participantId}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/95 p-4 sm:p-5"
                    >
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-800 pb-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-base font-bold text-white">{row.fullName}</h3>
                              <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-300">
                                {row.participantId}
                              </span>
                              {row.isLocked ? (
                                <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
                                  <Lock className="h-3 w-3" /> Confirmed &amp; Locked
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300 ring-1 ring-amber-500/30">
                                  Not Locked
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs font-medium text-indigo-300">
                              {row.collegeName}
                              {row.department ? ` · ${row.department}` : ""}
                              {row.yearOfStudy ? ` (${row.yearOfStudy})` : ""}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => openParticipantEditor(row)}
                            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/25"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>{isMasterAdmin ? "View / Edit" : "View Details"}</span>
                          </button>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 text-xs">
                          <p className="flex items-center gap-1.5 font-semibold text-sky-300">
                            <Users className="h-3.5 w-3.5" />
                            <span>Team: {row.teamName}</span>
                          </p>
                          {teammates.length > 0 ? (
                            <p className="mt-1 text-slate-400">
                              Teammates:{" "}
                              <span className="text-slate-200">
                                {teammates
                                  .map((t) => `${t.fullName} (${t.participantId})`)
                                  .join(", ")}
                              </span>
                            </p>
                          ) : (
                            <p className="mt-1 text-slate-500">Solo / no other teammates listed.</p>
                          )}
                        </div>

                        <div>
                          <p className="text-[11px] font-semibold text-slate-400 uppercase">
                            {row.isLocked
                              ? `Confirmed Events (${row.lockedSlugs.length})`
                              : `Registered Sheet Events (${row.sheetEventTitles.length})`}
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {row.lockedSlugs.length > 0 ? (
                              row.lockedSlugs.map((slug) => {
                                const ev = eventsData.find((e) => e.slug === slug);
                                return (
                                  <button
                                    key={slug}
                                    type="button"
                                    onClick={() => {
                                      setSelectedSlug(slug);
                                      setTab("score");
                                    }}
                                    className="cursor-pointer rounded-md bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-300 ring-1 ring-emerald-500/30 transition hover:bg-emerald-500/25"
                                  >
                                    {ev?.title ?? slug}
                                  </button>
                                );
                              })
                            ) : row.sheetEventTitles.length > 0 ? (
                              row.sheetEventTitles.map((title) => (
                                <span
                                  key={title}
                                  className="rounded-md bg-slate-800 px-2.5 py-1 text-[11px] text-slate-300"
                                >
                                  {title}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-slate-500">No events selected yet.</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        ) : tab === "score" ? (
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Mobile Event Dropdown */}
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

            {/* Desktop Left Event Picker Rail (Day 1 & Day 2 Format) */}
            <aside className="hidden max-h-[74vh] flex-col rounded-2xl border border-slate-800 bg-slate-900/95 p-3 lg:col-span-4 lg:flex">
              <div className="mb-2.5 flex items-center gap-1.5">
                {(
                  [
                    { id: "all", label: "All Days" },
                    { id: 1, label: "Day 1" },
                    { id: 2, label: "Day 2" },
                  ] as const
                ).map((d) => (
                  <button
                    key={String(d.id)}
                    type="button"
                    onClick={() => setScoreDayFilter(d.id)}
                    className={`flex-1 cursor-pointer rounded-lg py-1.5 text-xs font-semibold transition ${
                      scoreDayFilter === d.id
                        ? "bg-indigo-600 text-white"
                        : "border border-slate-800 bg-slate-950 text-slate-300 hover:bg-slate-800"
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>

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

              <div className="flex-1 space-y-3 overflow-y-auto pr-1">
                {[
                  { day: 1 as const, label: "Day 1 Events", items: day1ScoreEvents },
                  { day: 2 as const, label: "Day 2 Events", items: day2ScoreEvents },
                ]
                  .filter((group) => group.items.length > 0)
                  .map((group) => (
                    <div key={group.day} className="space-y-1.5">
                      <p className="px-1 text-[11px] font-bold tracking-wider text-indigo-300 uppercase">
                        {group.label} ({group.items.length})
                      </p>
                      {group.items.map((ev) => {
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
                                {formatTimeRange(ev)} · {ev.club ?? "General"} · {lockedCount} locked · {count} scored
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
                  ))}
              </div>
            </aside>

            {/* Right Scoring Workspace */}
            <section className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/95 p-4 sm:p-6 lg:col-span-8">
              <div className="flex flex-col gap-3 border-b border-slate-800 pb-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      Day {activeEvent.day} · {formatTimeRange(activeEvent)} ·{" "}
                      {activeEvent.club ?? "Event"} ·{" "}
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
                        <span className="mb-1 block text-[11px] font-medium text-slate-400">
                          Auto Place
                        </span>
                        {(() => {
                          const autoRank = liveRankMap.get(row.id) ?? null;
                          const pill =
                            autoRank === 1
                              ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                              : autoRank === 2
                                ? "border-slate-400/40 bg-slate-400/15 text-slate-200"
                                : autoRank === 3
                                  ? "border-orange-400/40 bg-orange-500/15 text-orange-300"
                                  : "border-slate-800 bg-slate-900 text-slate-500";
                          return (
                            <div
                              className={`flex h-10 w-full items-center justify-center rounded-lg border px-2 text-xs font-semibold sm:h-9 ${pill}`}
                            >
                              {autoRank === 1
                                ? "1st (+30)"
                                : autoRank === 2
                                  ? "2nd (+20)"
                                  : autoRank === 3
                                    ? "3rd (+10)"
                                    : "—"}
                            </div>
                          );
                        })()}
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
                  Confirmed &amp; Locked Colleges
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
          /* Overall College Leaderboard + Day 1 / Day 2 Publish Overview */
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

            {/* Day 1 / Day 2 Toggle + Event-wise Publish Grid */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/95 p-4">
              <div>
                <h3 className="text-base font-bold text-white">
                  Day-Wise Events &amp; Publish Status
                </h3>
                <p className="text-xs text-slate-400">
                  Select Day 1 or Day 2 to view and publish events for that day.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {([1, 2] as const).map((dayNum) => {
                  const dayCount = visibleEvents.filter((e) => e.day === dayNum).length;
                  return (
                    <button
                      key={dayNum}
                      type="button"
                      onClick={() => setOverviewDayFilter(dayNum)}
                      className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold transition ${
                        overviewDayFilter === dayNum
                          ? "bg-indigo-600 text-white shadow-sm"
                          : "border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700"
                      }`}
                    >
                      Day {dayNum} ({dayCount})
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {overviewDayEvents.map((ev) => {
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

      {/* Participant Details & Events Editor Modal (Dark Theme + Time Clash Detection) */}
      {editingParticipant && editForm ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-edit-participant-title"
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => {
            setEditingParticipant(null);
            setEditForm(null);
            setEditClashError(null);
          }}
        >
          <div
            className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
              <div>
                <p className="font-mono text-[11px] font-semibold text-indigo-300 uppercase">
                  {editingParticipant.participantId} ·{" "}
                  {editingParticipant.isLocked ? "Confirmed & Locked" : "Not Locked"}
                </p>
                <h2 id="admin-edit-participant-title" className="text-lg font-bold text-white">
                  {isMasterAdmin
                    ? "View & Edit Participant Details & Events"
                    : "Participant Details & Events"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingParticipant(null);
                  setEditForm(null);
                  setEditClashError(null);
                }}
                aria-label="Close modal"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                    Full Name
                  </label>
                  <input
                    type="text"
                    disabled={!isMasterAdmin}
                    value={editForm.fullName}
                    onChange={(e) =>
                      setEditForm((prev) => (prev ? { ...prev, fullName: e.target.value } : prev))
                    }
                    className="h-9 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 text-xs text-white focus:border-indigo-500 focus:outline-none disabled:opacity-65"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                    Team Name
                  </label>
                  <input
                    type="text"
                    disabled={!isMasterAdmin}
                    value={editForm.teamName}
                    onChange={(e) =>
                      setEditForm((prev) => (prev ? { ...prev, teamName: e.target.value } : prev))
                    }
                    className="h-9 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 text-xs text-white focus:border-indigo-500 focus:outline-none disabled:opacity-65"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                    College / Institution
                  </label>
                  <input
                    type="text"
                    disabled={!isMasterAdmin}
                    value={editForm.collegeName}
                    onChange={(e) =>
                      setEditForm((prev) =>
                        prev ? { ...prev, collegeName: e.target.value } : prev
                      )
                    }
                    className="h-9 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 text-xs text-white focus:border-indigo-500 focus:outline-none disabled:opacity-65"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                    Department
                  </label>
                  <input
                    type="text"
                    disabled={!isMasterAdmin}
                    value={editForm.department}
                    onChange={(e) =>
                      setEditForm((prev) =>
                        prev ? { ...prev, department: e.target.value } : prev
                      )
                    }
                    className="h-9 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 text-xs text-white focus:border-indigo-500 focus:outline-none disabled:opacity-65"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                    Year of Study
                  </label>
                  <input
                    type="text"
                    disabled={!isMasterAdmin}
                    value={editForm.yearOfStudy}
                    onChange={(e) =>
                      setEditForm((prev) =>
                        prev ? { ...prev, yearOfStudy: e.target.value } : prev
                      )
                    }
                    className="h-9 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 text-xs text-white focus:border-indigo-500 focus:outline-none disabled:opacity-65"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                    Date of Birth (DOB)
                  </label>
                  <input
                    type="text"
                    disabled={!isMasterAdmin}
                    value={editForm.dob}
                    onChange={(e) =>
                      setEditForm((prev) => (prev ? { ...prev, dob: e.target.value } : prev))
                    }
                    placeholder="YYYY-MM-DD"
                    className="h-9 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 text-xs text-white focus:border-indigo-500 focus:outline-none disabled:opacity-65"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                    Mobile
                  </label>
                  <input
                    type="text"
                    disabled={!isMasterAdmin}
                    value={editForm.maskedMobile}
                    onChange={(e) =>
                      setEditForm((prev) =>
                        prev ? { ...prev, maskedMobile: e.target.value } : prev
                      )
                    }
                    className="h-9 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 text-xs text-white focus:border-indigo-500 focus:outline-none disabled:opacity-65"
                  />
                </div>
              </div>

              {/* Team Members Preview */}
              {(() => {
                const key = `${editForm.collegeName.trim().toLowerCase()}::${editForm.teamName.trim().toLowerCase()}`;
                const mates = (teamMembersByKey.get(key) ?? []).filter(
                  (m) => m.participantId !== editingParticipant.participantId
                );
                return (
                  <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                    <p className="text-xs font-semibold text-sky-300">
                      Team Members in "{editForm.teamName}" ({mates.length + 1})
                    </p>
                    {mates.length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {mates.map((m) => (
                          <button
                            key={m.participantId}
                            type="button"
                            onClick={() => openParticipantEditor(m)}
                            className="cursor-pointer rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-200 hover:border-indigo-500"
                          >
                            {m.fullName} ({m.participantId})
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-1 text-xs text-slate-500">
                        No other teammates currently in this team.
                      </p>
                    )}
                  </div>
                );
              })()}

              {/* Events Selector with Time Clash Detection */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-200">
                    Confirmed Events ({editForm.lockedSlugs.length} selected)
                  </p>
                  <input
                    type="text"
                    value={editEventFilter}
                    onChange={(e) => setEditEventFilter(e.target.value)}
                    placeholder="Filter events..."
                    className="h-8 w-48 rounded-lg border border-slate-700 bg-slate-950 px-2.5 text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                {editClashError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-200"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    <span>{editClashError}</span>
                  </div>
                ) : null}

                <div className="grid max-h-60 gap-2 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/70 p-3 sm:grid-cols-2">
                  {eventsData
                    .filter((ev) =>
                      `${ev.title} ${ev.club ?? ""}`
                        .toLowerCase()
                        .includes(editEventFilter.trim().toLowerCase())
                    )
                    .map((ev) => {
                      const checked = editForm.lockedSlugs.includes(ev.slug);
                      const clash = checked
                        ? findClashingMission(
                            ev,
                            editForm.lockedSlugs.filter((s) => s !== ev.slug)
                          )
                        : findClashingMission(ev, editForm.lockedSlugs);

                      return (
                        <label
                          key={ev.slug}
                          className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 text-xs transition ${
                            checked && clash
                              ? "border-rose-500/45 bg-rose-500/12 text-rose-200"
                              : checked
                                ? "border-emerald-500/45 bg-emerald-500/12 text-emerald-200"
                                : clash
                                  ? "border-amber-500/35 bg-amber-500/10 text-amber-200"
                                  : "border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700"
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={!isMasterAdmin}
                            checked={checked}
                            onChange={() => {
                              setEditClashError(null);
                              if (!checked && clash) {
                                setEditClashError(
                                  `Cannot add "${ev.title}" — time clash with "${clash.title}" (Day ${clash.day}, ${formatTimeRange(clash)}).`
                                );
                                return;
                              }
                              setEditForm((prev) => {
                                if (!prev) return prev;
                                const next = checked
                                  ? prev.lockedSlugs.filter((s) => s !== ev.slug)
                                  : [...prev.lockedSlugs, ev.slug];
                                return { ...prev, lockedSlugs: next };
                              });
                            }}
                            className="mt-0.5 h-3.5 w-3.5 accent-emerald-500"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold">{ev.title}</p>
                            <p className="truncate text-[10px] text-slate-400">
                              Day {ev.day} · {formatTimeRange(ev)} · {ev.club ?? "General"}
                            </p>
                            {clash ? (
                              <p className="mt-0.5 flex items-center gap-1 text-[10px] font-semibold text-amber-300">
                                <AlertTriangle className="h-3 w-3 shrink-0" />
                                <span className="truncate">
                                  Clashes with {clash.title}
                                </span>
                              </p>
                            ) : null}
                          </div>
                        </label>
                      );
                    })}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 px-5 py-3.5">
              <div>
                {isMasterAdmin && editingParticipant.isLocked ? (
                  <button
                    type="button"
                    onClick={handleUnlockParticipant}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                  >
                    <Unlock className="h-3.5 w-3.5" />
                    <span>Unlock Cart</span>
                  </button>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingParticipant(null);
                    setEditForm(null);
                    setEditClashError(null);
                  }}
                  className="inline-flex h-9 cursor-pointer items-center rounded-lg border border-slate-700 bg-slate-800 px-4 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                >
                  Close
                </button>
                {isMasterAdmin ? (
                  <button
                    type="button"
                    onClick={handleSaveParticipantEdit}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-500"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Save Details &amp; Events</span>
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
