import { getApiToken, isProtectedBackendRequired } from "@/lib/backendApi";
import { useCollegeDirectory } from "@/lib/collegeDirectory";
import { CollegeManager } from "@/components/CollegeManager";
import { ConnectXPanel } from "@/components/ConnectXPanel";
import { publicationError } from "@/lib/connectX";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  Award,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crown,
  Download,
  Edit3,
  Eraser,
  Eye,
  EyeOff,
  GraduationCap,
  History,
  Lock,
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
import type { TeamMemberSummary } from "@/components/LoginModal";
import {
  fetchAuditLogsFromSupabase,
  recordAuditLog,
  type AuditCategory,
  type AuditLogEntry,
} from "@/lib/auditLog";
import {
  adminDeleteParticipantRecord,
  adminSaveParticipantRecord,
  adminUnlockParticipantRecord,
  getLockedPerformersForEvent,
  type LockedEventPerformer,
  getLockedRegistrationsByCollege,
  lockedRegistrations,
  type LockedParticipantRecord,
  type SupabaseParticipantRow,
  syncParticipantsFromSupabase,
} from "@/lib/localDb";
import { findClashingMission, formatTimeRange } from "@/lib/missionSchedule";
import {
  addMemberToTeam,
  disbandTeam,
  fetchAllTeamsFromSupabase,
  lookupParticipantById,
  removeMemberFromTeam,
  renameTeam,
  type TeamRecord,
  unlockTeamRecord,
  memberEvents,
  eventMembers,
  isSoloEventSlug,
  updateTeamSelectedEvents,
} from "@/lib/teamDb";
import {
  type AdminSession,
  autoRankEntries,
  calcTleCumulativeTotal,
  calcTleR1Total,
  calcTleR2Total,
  getCollegeLeaderboard,
  getEventsForAdmin,
  RANK_POINTS,
  saveScoreStore,
  type ScoreStoreMap,
  syncScoresFromSupabase,
  type TeamScoreEntry,
  tleTurnPoints,
} from "@/lib/scoresStore";
import { isSupabaseConfigured } from "@/lib/supabase";
import type { PageRoute } from "@/types/navigation";

interface UnifiedParticipantRow {
  participantId: string;
  fullName: string;
  dob?: string;
  gender?: string;
  collegeName: string;
  teamName: string;
  teamMembers?: TeamMemberSummary[];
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

const RUBRIC_COUNT = 6;
const RUBRIC_LABELS = [
  "Rubric 1",
  "Rubric 2",
  "Rubric 3",
  "Rubric 4",
  "Rubric 5",
  "Rubric 6",
] as const;

const SORPOR_RUBRICS = [
  { label: "கருத்தாழமும் தலைப்புப் பொருத்தமும் (20)", max: 20 },
  { label: "தமிழ் மொழியாற்றலும் உச்சரிப்பும் (15)", max: 15 },
  { label: "தன்னம்பிக்கை, மேடைத்தோற்றம், உடல்மொழி (10)", max: 10 },
  { label: "நேர மேலாண்மை (5 நிமிடம்) (5)", max: 5 },
] as const;

const KAVIPOMA_RUBRICS = [
  { label: "தலைப்புப் பொருத்தமும் சிந்தனை ஆழமும் (15)", max: 15 },
  { label: "படைப்பாற்றலும் தனித்தன்மையும் (15)", max: 15 },
  { label: "தமிழ்ச் சொல்வளமும் இலக்கணச் சிறப்பும் (10)", max: 10 },
  { label: "இலக்கிய அழகும் உணர்வுத் தாக்கமும் (10)", max: 10 },
] as const;

const TAMILODU_RUBRICS = [
  { label: "நிலை 1 – தமிழறிவுத் தேர்வு (30)", max: 30 },
  { label: "நிலை 2 – சொல்லைக் கண்டுபிடி (8 சொற்கள் × 5) (40)", max: 40 },
] as const;

const SYMMETRY_RUBRICS = [
  { label: "Use of Symmetry (4)", max: 4 },
  { label: "Composition & Balance (4)", max: 4 },
  { label: "Creativity & Originality (4)", max: 4 },
  { label: "Technical Quality (4)", max: 4 },
] as const;

const PAPER_DRESSING_RUBRICS = [
  { label: "Creativity & Originality (20)", max: 20 },
  { label: "Adherence to Theme (15)", max: 15 },
  { label: "Design & Craftsmanship (10)", max: 10 },
  { label: "Presentation (5)", max: 5 },
] as const;

const FACE_PAINTING_RUBRICS = [
  { label: "Theme Adherence (20)", max: 20 },
  { label: "Creativity & Originality (25)", max: 25 },
  { label: "Artistic Skill & Technique (20)", max: 20 },
  { label: "Colour Combination (15)", max: 15 },
  { label: "Neatness & Finishing (10)", max: 10 },
  { label: "Overall Presentation (10)", max: 10 },
] as const;

const THREE_PIC_STORY_RUBRICS = [
  { label: "Creativity (4)", max: 4 },
  { label: "Photography Skills (4)", max: 4 },
  { label: "Relevance to Phrase (4)", max: 4 },
] as const;

const SOLO_SINGING_RUBRICS = [
  { label: "Voice (10)", max: 10 },
  { label: "Scale and pitch (25)", max: 25 },
  { label: "Tone (10)", max: 10 },
  { label: "Level of Difficulty (5)", max: 5 },
] as const;

const GROUP_SINGING_RUBRICS = [
  { label: "Tempo (10)", max: 10 },
  { label: "Scale and pitch (25)", max: 25 },
  { label: "Tone (10)", max: 10 },
  { label: "Level of Difficulty (5)", max: 5 },
] as const;

const INSTRUMENTALS_RUBRICS = [
  { label: "Presentation (10)", max: 10 },
  { label: "Level of Difficulty (10)", max: 10 },
  { label: "Sound Quality (10)", max: 10 },
  { label: "Rhythm and timing (20)", max: 20 },
] as const;

const MOVIE_VERSE_RUBRICS = [
  { label: "Accuracy of Answers (20)", max: 20 },
  { label: "Team Coordination (20)", max: 20 },
  { label: "Speed & Time Management (10)", max: 10 },
] as const;

const FRAME_BY_FRAME_RUBRICS = [
  { label: "Creativity (10)", max: 10 },
  { label: "Theme Relevance (10)", max: 10 },
  { label: "Story-telling (10)", max: 10 },
  { label: "Originality (10)", max: 10 },
  { label: "Editing (10)", max: 10 },
] as const;

const WALL_PAINTING_R1_RUBRICS = [
  { label: "Creativity & Originality (20)", max: 20, rIdx: 0 },
  { label: "Adherence to Theme (15)", max: 15, rIdx: 1 },
  { label: "Design & Composition (10)", max: 10, rIdx: 2 },
  { label: "Feasibility of Execution (5)", max: 5, rIdx: 3 },
] as const;

const WALL_PAINTING_R2_RUBRICS = [
  { label: "Creativity & Originality (15)", max: 15, rIdx: 4 },
  { label: "Visual Appeal (15)", max: 15, rIdx: 5 },
  { label: "Technical Execution & Neatness (10)", max: 10, rIdx: 6 },
  { label: "Adherence to Theme (5)", max: 5, rIdx: 7 },
  { label: "Overall Impression (5)", max: 5, rIdx: 8 },
] as const;

const WALL_PAINTING_R1_QUALIFY_MIN = 25;

const TARANG_RUBRICS = [
  { label: "Technical Proficiency (30)", max: 30 },
  { label: "Rhythm & Musicality (25)", max: 25 },
  { label: "Expressions & Abhinaya (25)", max: 25 },
  { label: "Choreography, Grace & Presentation (20)", max: 20 },
] as const;

const GROOVEX_RUBRICS = [
  { label: "Dance Technique & Execution (30)", max: 30 },
  { label: "Choreography & Creativity (25)", max: 25 },
  { label: "Musicality & Rhythm (20)", max: 20 },
  { label: "Expression, Stage Presence & Presentation (25)", max: 25 },
] as const;

const DYNAMIX_RUBRICS = [
  { label: "Synchronization & Coordination (30)", max: 30 },
  { label: "Choreography & Creativity (25)", max: 25 },
  { label: "Dance Technique & Musicality (20)", max: 20 },
  { label: "Teamwork, Stage Presence & Presentation (25)", max: 25 },
] as const;

const UNVOICED_RUBRICS = [
  { label: "Facial Expressions, Gestures & Emotional Delivery (30)", max: 30 },
  { label: "Creativity & Originality (20)", max: 20 },
  { label: "Team Coordination & Sync (20)", max: 20 },
  { label: "Stage Presence & Audience Engagement (20)", max: 20 },
  { label: "Time Management (10)", max: 10 },
] as const;

const ONE_MAN_SHOW_RUBRICS = [
  { label: "Acting and Emotional Expression (30)", max: 30 },
  { label: "Creativity and Originality (20)", max: 20 },
  { label: "Character Transformation / Voice Modulation (20)", max: 20 },
  { label: "Stage Presence and Audience Engagement (20)", max: 20 },
  { label: "Time Management (10)", max: 10 },
] as const;

const TALETRIX_RUBRICS = [
  { label: "Creativity & Originality (30)", max: 30 },
  { label: "Narrator’s Delivery & Clarity / Team Sync (20)", max: 20 },
  { label: "Integration of the Five Words (20)", max: 20 },
  { label: "Acting & Emotional Expression (20)", max: 20 },
  { label: "Time Management (10)", max: 10 },
] as const;

const THINK_LIKE_ELEVEN_R1_RUBRICS = [
  { label: "Direct Qs Correct (+2)", mult: 2 },
  { label: "Clue 1 Correct (+10)", mult: 10 },
  { label: "Clue 2 Correct (+7)", mult: 7 },
  { label: "Clue 3 Correct (+5)", mult: 5 },
  { label: "Clue 4 Correct (+3)", mult: 3 },
] as const;

function calcThinkLikeElevenR1Total(rubrics: number[]): number {
  return (
    (Number(rubrics[0]) || 0) * 2 +
    (Number(rubrics[1]) || 0) * 10 +
    (Number(rubrics[2]) || 0) * 7 +
    (Number(rubrics[3]) || 0) * 5 +
    (Number(rubrics[4]) || 0) * 3
  );
}

function normalizeRubrics(rubrics?: number[], count = RUBRIC_COUNT): number[] {
  return Array.from({ length: count }, (_, idx) => {
    const val = Number(rubrics?.[idx]);
    return Number.isFinite(val) && val >= 0 ? val : 0;
  });
}

function sumRubrics(rubrics: number[]): number {
  const total = rubrics.reduce((sum, n) => sum + (Number.isFinite(Number(n)) ? Number(n) : 0), 0);
  return Math.round(total * 100) / 100;
}

function createBlankEntry(): TeamScoreEntry {
  return {
    id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    teamName: "",
    collegeName: "",
    rubrics: Array.from({ length: RUBRIC_COUNT }, () => 0),
    score: 0,
    rank: null,
    locked: false,
    remarks: "",
  };
}

export function AdminPage({
  admin,
  onNavigatePage,
  focusMode = false,
}: {
  admin: AdminSession;
  onNavigatePage: (page: PageRoute) => void;
  onSignOut?: () => void;
  focusMode?: boolean;
}) {
  const visibleEvents = useMemo(() => getEventsForAdmin(admin), [admin]);
  const visibleSlugSet = useMemo(
    () => new Set(visibleEvents.map((e) => e.slug)),
    [visibleEvents]
  );
  const hasVisibleSoloEvents = useMemo(
    () => visibleEvents.some((ev) => ev.mode === "solo"),
    [visibleEvents]
  );
  const hasVisibleTeamEvents = useMemo(
    () => visibleEvents.some((ev) => ev.mode !== "solo"),
    [visibleEvents]
  );
  const isCoordinatorSoloOnly =
    admin.role === "Coordinator" && hasVisibleSoloEvents && !hasVisibleTeamEvents;
  const isCoordinatorTeamOnly =
    admin.role === "Coordinator" && hasVisibleTeamEvents && !hasVisibleSoloEvents;

  const [store, setStore] = useState<ScoreStoreMap>({});
  const [focusedEntryId, setFocusedEntryId] = useState<string | null>(null);
  const [autoSaveState, setAutoSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const focusDirtyRef = useRef(false);
  const focusTimerRef = useRef<number | null>(null);
  useEffect(() => {
    setFocusedEntryId(null);
    setAutoSaveState("idle");
  }, [focusMode]);
  const [wallPaintingRound, setWallPaintingRound] = useState<1 | 2>(1);
  const [tleRound, setTleRound] = useState<1 | 2>(1);
  const [selectedSlug, setSelectedSlug] = useState<string>(
    () => getEventsForAdmin(admin)[0]?.slug ?? eventsData[0]?.slug ?? ""
  );
  const [searchQuery, setSearchQuery] = useState("");
  const colleges = useCollegeDirectory();
  const { groups } = colleges.directory;
  const [collegeSearch, setCollegeSearch] = useState("");
  const [participantSearch, setParticipantSearch] = useState("");
  const [participantFilter, setParticipantFilter] = useState<"all" | "locked" | "unlocked">("all");
  const [participantModeFilter, setParticipantModeFilter] = useState<"all" | "solo" | "team">(
    () =>
      admin.role === "Coordinator" &&
      getEventsForAdmin(admin).some((e) => e.mode !== "solo") &&
      !getEventsForAdmin(admin).some((e) => e.mode === "solo")
        ? "team"
        : admin.role === "Coordinator" &&
            getEventsForAdmin(admin).some((e) => e.mode === "solo") &&
            !getEventsForAdmin(admin).some((e) => e.mode !== "solo")
          ? "solo"
          : "all"
  );
  const [expandedTeamRowKey, setExpandedTeamRowKey] = useState<string | null>(null);
  const [supabaseParticipants, setSupabaseParticipants] = useState<SupabaseParticipantRow[]>([]);
  const lockedDb = useMemo(() => lockedRegistrations(supabaseParticipants), [supabaseParticipants]);
  const syncVersion = useRef(0);
  const [loadedFor, setLoadedFor] = useState<AdminSession | null>(null);
  const hasData = loadedFor === admin;
  const [dataLoading, setDataLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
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
  const [tab, setTab] = useState<
    "score" | "participants" | "teams" | "registered" | "overview" | "logs"
  >(admin.role === "Admin" ? "participants" : "score");
  const [draftEntries, replaceDraft] = useState<TeamScoreEntry[]>([]);
  const draftEdited = useRef(false);
  const editVersion = useRef(0);
  const setDraftEntries: typeof replaceDraft = next => {
    editVersion.current++;
    draftEdited.current = true;
    replaceDraft(next);
  };
  const [tableSearch, setTableSearch] = useState("");
  const [expandedScoreEntryId, setExpandedScoreEntryId] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Master Admin: Teams & Audit Logs state
  const [allTeams, setAllTeams] = useState<TeamRecord[]>([]);
  const [teamSearch, setTeamSearch] = useState("");
  const [expandedMasterTeamId, setExpandedMasterTeamId] = useState<string | null>(null);
  const [editingTeam, setEditingTeam] = useState<TeamRecord | null>(null);
  const [teamEditName, setTeamEditName] = useState("");
  const [teamEditEvents, setTeamEditEvents] = useState<string[]>([]);
  const [teamEditMemberId, setTeamEditMemberId] = useState("");
  const [teamEditMemberEmail, setTeamEditMemberEmail] = useState("");
  const [teamEditBusy, setTeamEditBusy] = useState(false);
  const [teamEditError, setTeamEditError] = useState<string | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [logCategoryFilter, setLogCategoryFilter] = useState<"all" | AuditCategory>("all");
  const [logSearch, setLogSearch] = useState("");
  const [logsLoading, setLogsLoading] = useState(false);
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    tone?: "emerald" | "amber" | "rose";
    onConfirm: () => void | Promise<void>;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const isMasterAdmin = admin.role === "Admin";

  const requestConfirmation = (opts: {
    title: string;
    message: string;
    confirmLabel: string;
    tone?: "emerald" | "amber" | "rose";
    onConfirm: () => void | Promise<void>;
  }) => {
    setConfirmModal(opts);
  };

  const refreshLogs = async () => {
    setLogsLoading(true);
    try {
      setAuditLogs(await fetchAuditLogsFromSupabase());
    } catch {
      setDataError("Could not load activity logs.");
    } finally {
      setLogsLoading(false);
    }
  };

  const syncAllFromSupabase = async (background = false) => {
    const initialEditVersion = editVersion.current;
    void colleges.refresh();
    const version = ++syncVersion.current;
    setDataLoading(true);
    setDataError(null);
    try {
      const [rows, scores, teams] = await Promise.all([
        syncParticipantsFromSupabase(),
        syncScoresFromSupabase(visibleSlugSet),
        fetchAllTeamsFromSupabase(),
      ]);
      if (version !== syncVersion.current) return;
      // A score edit can start while the focus request is in flight.
      if (background && (draftEdited.current || editVersion.current !== initialEditVersion)) return;
      if (!scores) throw new Error("Scores unavailable");
      const visibleTeams = admin.role === "Coordinator"
        ? teams.filter(t => t.selectedEvents.some(slug => visibleSlugSet.has(slug)))
        : teams;
      const members = new Map<string, TeamRecord>();
      for (const team of visibleTeams) {
        members.set(team.leaderId.toUpperCase(), team);
        for (const member of team.members) members.set(member.participantId.toUpperCase(), team);
      }
      const registrations = rows.map(row => {
        const team = members.get(row.participant_id.toUpperCase());
        const selected = new Set([...(row.selected_events ?? []).filter(isSoloEventSlug), ...memberEvents(team, row.participant_id)]);
        return {
          ...row,
          team_name: team?.teamName ?? row.team_name,
          selected_events: [...selected].filter(slug => visibleSlugSet.has(slug)),
        };
      });
      const visibleRows = admin.role === "Coordinator" ? registrations.filter(row =>
        row.selected_events?.some(slug => visibleSlugSet.has(slug))
      ) : registrations;
      const keepIfEqual = <T,>(previous: T, next: T) =>
        background && JSON.stringify(previous) === JSON.stringify(next) ? previous : next;
      setSupabaseParticipants(previous => keepIfEqual(previous, visibleRows));
      setLoadFailed(false);
      setStore(previous => keepIfEqual(previous, scores));
      setAllTeams(previous => keepIfEqual(previous, visibleTeams));
      setLoadedFor(admin);
    } catch {
      if (version !== syncVersion.current) return;
      if (hasData && (!isProtectedBackendRequired() || getApiToken())) {
        setDataError("Refresh failed. Showing the last loaded data. Select Refresh to retry.");
        return;
      }
      setLoadedFor(null);
      setLoadFailed(true);
      setSupabaseParticipants([]);
      setStore({});
      setAllTeams([]);
      setDataError("We couldn’t load registrations and scores. Select Refresh to try again.");
    } finally {
      if (version === syncVersion.current) setDataLoading(false);
    }
  };

  useEffect(() => {
    void syncAllFromSupabase();
    if (isMasterAdmin) void refreshLogs();
    return () => { syncVersion.current++; };
  }, [admin, visibleSlugSet, isMasterAdmin]);

  useEffect(() => {
    const refresh = () => {
      if (draftEdited.current || editingParticipant || editingTeam || confirmModal || dataLoading) return;
      void syncAllFromSupabase(true);
      if (isMasterAdmin) void refreshLogs();
    };
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [admin, editingParticipant, editingTeam, confirmModal, dataLoading, hasData, isMasterAdmin]);

  const activeEvent = useMemo(
    () => visibleEvents.find((e) => e.slug === selectedSlug) ?? visibleEvents[0] ?? eventsData[0]!,
    [visibleEvents, selectedSlug]
  );

  const activeSheet = store[activeEvent.slug];
  const isCoordinatorPublishedLocked = Boolean(
    admin.role === "Coordinator" && activeSheet?.published
  );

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
    const all = getLockedRegistrationsByCollege(lockedDb, groups);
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
  }, [lockedDb, groups, collegeSearch, admin.role, visibleSlugSet]);

  const unifiedParticipants = useMemo(() => {
    const map = new Map<string, UnifiedParticipantRow>();

    for (const sb of supabaseParticipants) {
      const pid = sb.participant_id.trim().toUpperCase();
      map.set(pid, {
        participantId: pid,
        fullName: sb.full_name,
        dob: sb.dob ?? undefined,
        gender: sb.gender ?? undefined,
        collegeName: sb.college_name || "Participating College",
        teamName: sb.team_name?.trim() || `${sb.full_name} (${pid})`,
        teamMembers: Array.isArray(sb.team_members) ? sb.team_members : undefined,
        department: sb.department ?? "",
        yearOfStudy: sb.year_of_study ?? "",
        maskedMobile: sb.mobile ?? "Not provided",
        lockedSlugs: Array.isArray(sb.selected_events) ? sb.selected_events : [],
        sheetEventTitles: Array.isArray(sb.sheet_event_titles)
          ? sb.sheet_event_titles
          : [],
        isLocked: Boolean(sb.is_locked),
        lockedAt: sb.locked_at ?? undefined,
        accommodationRequired: sb.accommodation_required ?? undefined,
        paymentStatus: sb.payment_status ?? undefined,
      });
    }

    const allRows = Array.from(map.values()).sort(
      (a, b) =>
        a.collegeName.localeCompare(b.collegeName) ||
        a.teamName.localeCompare(b.teamName) ||
        a.fullName.localeCompare(b.fullName)
    );

    return allRows;
  }, [supabaseParticipants, allTeams, admin.role, visibleSlugSet]);

  const visibleTeams = useMemo(() => {
    if (admin.role !== "Coordinator") return allTeams;
    return allTeams.filter((t) =>
      t.selectedEvents.some((slug) => visibleSlugSet.has(slug))
    );
  }, [allTeams, admin.role, visibleSlugSet]);

  const teamMembersByKey = useMemo(() => {
    const groups = new Map<string, UnifiedParticipantRow[]>();
    for (const row of unifiedParticipants) {
      const cleanTeam = row.teamName.trim();
      const defaultSolo = `${row.fullName.trim()} (${row.participantId.trim().toUpperCase()})`.toLowerCase();
      if (!cleanTeam || cleanTeam.toLowerCase() === defaultSolo) continue;
      const key = cleanTeam.toLowerCase();
      const list = groups.get(key) ?? [];
      list.push(row);
      groups.set(key, list);
    }
    return groups;
  }, [unifiedParticipants]);

  const teamByParticipantId = useMemo(() => {
    const map = new Map<string, { team: TeamRecord; role: "leader" | "member" }>();
    for (const team of allTeams) {
      for (const member of team.members) {
        map.set(member.participantId.trim().toUpperCase(), {
          team,
          role: member.role,
        });
      }
    }
    return map;
  }, [allTeams]);

  const participantById = useMemo(() => {
    const map = new Map<string, UnifiedParticipantRow>();
    for (const row of unifiedParticipants) {
      map.set(row.participantId.trim().toUpperCase(), row);
    }
    return map;
  }, [unifiedParticipants]);

  const lockedPerformers = useMemo(() => {
    const map = new Map<string, LockedEventPerformer>();

    if (activeEvent.mode !== "solo") {
      for (const team of allTeams) {
        const lineup = eventMembers(team, activeEvent.slug);
        if (!lineup.length) continue;

        const key = `team::${team.teamName.trim().toLowerCase()}`;
        map.set(key, {
          key,
          teamName: team.teamName.trim(),
          collegeName: team.collegeName.trim() || "Participating College",
          participantNames: lineup.map((m) => m.fullName),
          participantIds: lineup.map((m) => m.participantId.trim().toUpperCase()),
          members: lineup.map((m) => ({
            participantId: m.participantId.trim().toUpperCase(),
            fullName: m.fullName,
            collegeName:
              participantById.get(m.participantId.trim().toUpperCase())?.collegeName ??
              team.collegeName,
          })),
        });
      }
    }

    if (activeEvent.mode === "solo") {
      for (const row of unifiedParticipants) {
        if (!row.isLocked || !row.lockedSlugs.includes(activeEvent.slug)) continue;
        const pid = row.participantId.trim().toUpperCase();
        const key = `solo::${pid}`;
        map.set(key, {
          key,
          teamName: `${row.fullName} (${pid})`,
          collegeName: row.collegeName,
          participantNames: [row.fullName],
          participantIds: [pid],
          members: [{ participantId: pid, fullName: row.fullName, collegeName: row.collegeName }],
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => a.teamName.localeCompare(b.teamName));
  }, [activeEvent.slug, activeEvent.mode, allTeams, unifiedParticipants, participantById]);

  useEffect(() => {
    draftEdited.current = false;
    const sheet = store[activeEvent.slug];
    const existing = sheet?.entries ?? [];
    if (existing.length > 0) {
      const base = existing.map((e) => ({
        ...e,
        rubrics: normalizeRubrics(
          e.rubrics,
          activeEvent.slug === "the-word-rush"
            ? 7
            : activeEvent.slug === "wall-painting" || activeEvent.slug === "think-like-eleven"
              ? 9
              : RUBRIC_COUNT
        ),
      }));
      if (!sheet?.published && lockedPerformers.length > 0) {
        const existingKeys = new Set(base.map((e) => e.teamName.trim().toLowerCase()));
        const additions: TeamScoreEntry[] = [];
        for (const lp of lockedPerformers) {
          const displayName =
            activeEvent.mode === "solo"
              ? lp.participantNames[0]
                ? `${lp.participantNames[0]} (${lp.participantIds[0]})`
                : lp.teamName
              : lp.teamName;
          if (existingKeys.has(displayName.trim().toLowerCase())) continue;
          additions.push({
            id: `locked-${activeEvent.slug}-${lp.key}`,
            teamName: displayName,
            collegeName: lp.collegeName,
            rubrics: Array.from({ length: RUBRIC_COUNT }, () => 0),
            score: 0,
            rank: null,
            remarks: "",
          });
        }
        replaceDraft([...base, ...additions]);
      } else {
        replaceDraft(base);
      }
    } else if (lockedPerformers.length > 0) {
      replaceDraft(
        lockedPerformers.map((lp, idx) => ({
          id: `locked-${activeEvent.slug}-${idx}-${lp.key}`,
          teamName:
            activeEvent.mode === "solo"
              ? lp.participantNames[0]
                ? `${lp.participantNames[0]} (${lp.participantIds[0]})`
                : lp.teamName
              : lp.teamName,
          collegeName: lp.collegeName,
          rubrics: Array.from({ length: RUBRIC_COUNT }, () => 0),
          score: 0,
          rank: null,
          remarks: "",
        }))
      );
    } else {
      replaceDraft([createBlankEntry()]);
    }
  }, [activeEvent.slug, activeEvent.mode, store, lockedPerformers]);

  useEffect(() => {
    setShowPreview(false);
    setStatusNotice(null);
    setTableSearch("");
  }, [activeEvent.slug]);

  const soloEventSlugSet = useMemo(
    () => new Set(eventsData.filter((ev) => ev.mode === "solo").map((ev) => ev.slug)),
    []
  );

  const hasSoloEventSelected = (row: UnifiedParticipantRow): boolean =>
    row.lockedSlugs.some((slug) => soloEventSlugSet.has(slug));

  const isRowInTeam = (row: UnifiedParticipantRow): boolean => {
    const pid = row.participantId.trim().toUpperCase();
    if (teamByParticipantId.has(pid)) return true;
    if ((row.teamMembers?.length ?? 0) > 1) return true;
    const cleanTeam = row.teamName.trim();
    const defaultSolo = `${row.fullName.trim()} (${pid})`.toLowerCase();
    if (cleanTeam && cleanTeam.toLowerCase() !== defaultSolo) return true;
    return (teamMembersByKey.get(cleanTeam.toLowerCase())?.length ?? 0) > 1;
  };

  const filteredParticipants = useMemo(() => {
    const q = participantSearch.trim().toLowerCase();
    return unifiedParticipants.filter((row) => {
      if (participantFilter === "locked" && !row.isLocked) return false;
      if (participantFilter === "unlocked" && row.isLocked) return false;
      if (participantModeFilter === "solo" && !hasSoloEventSelected(row)) return false;
      if (participantModeFilter === "team" && !isRowInTeam(row)) return false;
      if (!q) return true;
      const teamInfo = teamByParticipantId.get(row.participantId.trim().toUpperCase());
      const resolvedTeamName = teamInfo?.team.teamName ?? row.teamName;
      const eventNames = row.lockedSlugs
        .map((s) => eventsData.find((e) => e.slug === s)?.title ?? s)
        .join(" ");
      return `${row.participantId} ${row.fullName} ${row.collegeName} ${resolvedTeamName} ${row.department} ${eventNames}`
        .toLowerCase()
        .includes(q);
    });
  }, [
    unifiedParticipants,
    participantFilter,
    participantModeFilter,
    participantSearch,
    teamByParticipantId,
    teamMembersByKey,
  ]);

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
    requestConfirmation({
      title: "Confirm Participant Update",
      message: `Save updated details and ${editForm.lockedSlugs.length} event(s) for ${editForm.fullName} (${editingParticipant.participantId})?`,
      confirmLabel: "Confirm & Save",
      tone: "emerald",
      onConfirm: async () => {
        const pid = editingParticipant.participantId.trim().toUpperCase();
        const saved: LockedParticipantRecord = await adminSaveParticipantRecord({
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
          lockedSlugs: editForm.lockedSlugs.filter(isSoloEventSlug),
          lockedAt: editingParticipant.lockedAt || new Date().toISOString(),
          accommodationRequired: editingParticipant.accommodationRequired,
          paymentStatus: editingParticipant.paymentStatus,
        });

        await syncAllFromSupabase();
        void recordAuditLog({
          actorName: admin.name,
          actorRole: admin.role,
          action: "PARTICIPANT_EDITED",
          category: "participant",
          targetLabel: `${saved.fullName} (${saved.participantId})`,
          details: `Updated participant details (Team: ${saved.teamName || "Solo"}, College: ${saved.collegeName}). Confirmed events (${saved.lockedSlugs.length}): ${saved.lockedSlugs.join(", ") || "None"}.`,
          metadata: {
            participantId: saved.participantId,
            teamName: saved.teamName,
            lockedSlugs: saved.lockedSlugs,
          },
        });
        setStatusNotice(
          `Updated ${saved.fullName} (${saved.participantId}) — ${saved.lockedSlugs.length} confirmed event(s).`
        );
        setEditingParticipant(null);
        setEditForm(null);
        setEditClashError(null);
      },
    });
  };

  const handleUnlockParticipant = () => {
    if (!editingParticipant) return;
    const pid = editingParticipant.participantId.trim().toUpperCase();
    requestConfirmation({
      title: "Unlock Solo Cart",
      message: `Unlock confirmed solo mission cart for ${editingParticipant.fullName} (${editingParticipant.participantId}) so they can modify solo events again?`,
      confirmLabel: "Unlock Solo Cart",
      tone: "rose",
      onConfirm: async () => {
        await adminUnlockParticipantRecord(editingParticipant.participantId);
        await syncAllFromSupabase();
        void recordAuditLog({
          actorName: admin.name,
          actorRole: admin.role,
          action: "CART_UNLOCKED",
          category: "participant",
          targetLabel: `${editingParticipant.fullName} (${editingParticipant.participantId})`,
          details: `Master Admin unlocked solo mission cart for ${editingParticipant.fullName} (${editingParticipant.participantId}).`,
          metadata: { participantId: editingParticipant.participantId },
        });
        setStatusNotice(
          `Unlocked solo mission cart for ${editingParticipant.fullName} (${editingParticipant.participantId}).`
        );
        setEditingParticipant(null);
        setEditForm(null);
        setEditClashError(null);
      },
    });
  };

  const handleDeleteParticipant = (target: {
    participantId: string;
    fullName: string;
    collegeName?: string;
    teamName?: string;
  }) => {
    const pid = target.participantId.trim().toUpperCase();
    requestConfirmation({
      title: "Delete Participant Permanently",
      message: `Permanently delete ${target.fullName} (${pid}) and all their details from the database? This will remove their profile, selected events, active session, and any team membership (teams they lead will be disbanded). This cannot be undone.`,
      confirmLabel: "Delete Permanently",
      tone: "rose",
      onConfirm: async () => {
        const result = await adminDeleteParticipantRecord(pid);
        await syncAllFromSupabase();
        void recordAuditLog({
          actorName: admin.name,
          actorRole: admin.role,
          action: "PARTICIPANT_DELETED",
          category: "participant",
          targetLabel: `${target.fullName} (${pid})`,
          details: `Master Admin permanently deleted participant ${target.fullName} (${pid}) from DB (College: ${target.collegeName || "N/A"}, Team: ${target.teamName || "Solo"}, Teams disbanded: ${result.deletedTeams}).`,
          metadata: { participantId: pid, deletedTeams: result.deletedTeams },
        });
        setStatusNotice(
          `Deleted ${target.fullName} (${pid}) and all associated details from the database.`
        );
        if (editingParticipant?.participantId.trim().toUpperCase() === pid) {
          setEditingParticipant(null);
          setEditForm(null);
          setEditClashError(null);
        }
      },
    });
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

  const overallLeaderboard = useMemo(() => getCollegeLeaderboard(store, groups), [store, groups]);

  const isEscapeRoom = activeEvent.slug === "the-literary-escape-room";
  const isWordRush = activeEvent.slug === "the-word-rush";
  const isSorpor = activeEvent.slug === "சொற்போர்";
  const isKavipoma = activeEvent.slug === "கவிப்போமா";
  const isTamilodu = activeEvent.slug === "தமிழோடு விளையாடு";
  const isSymmetry = activeEvent.slug === "symmetry";
  const isPaperDressing = activeEvent.slug === "paper-dressing";
  const isFacePainting = activeEvent.slug === "face-painting";
  const isThreePicStory = activeEvent.slug === "3-pic-story";
  const isSoloSinging = activeEvent.slug === "solo-singing";
  const isGroupSinging = activeEvent.slug === "group-singing";
  const isInstrumentals = activeEvent.slug === "instrumentals";
  const isMovieVerse = activeEvent.slug === "movie-verse";
  const isFrameByFrame = activeEvent.slug === "frame-by-frame";
  const isWallPainting = activeEvent.slug === "wall-painting";
  const isTarang = activeEvent.slug === "tarang";
  const isGroovex = activeEvent.slug === "groovex";
  const isDynamix = activeEvent.slug === "dynamix";
  const isUnvoiced = activeEvent.slug === "unvoiced";
  const isOneManShow = activeEvent.slug === "one-man-show";
  const isTaletrix = activeEvent.slug === "taletrix";
  const isThinkLikeEleven = activeEvent.slug === "think-like-eleven";
  const rubricCount = isWordRush ? 7 : isWallPainting || isThinkLikeEleven ? 9 : RUBRIC_COUNT;
  const isTamil50Event = isSorpor || isKavipoma || isPaperDressing || isSoloSinging || isGroupSinging || isInstrumentals || isMovieVerse || isFrameByFrame || isWallPainting;
  const activeRubrics = useMemo(
    () =>
      isSorpor
        ? SORPOR_RUBRICS.map((r) => ({ label: r.label, max: r.max as number | undefined }))
        : isKavipoma
          ? KAVIPOMA_RUBRICS.map((r) => ({ label: r.label, max: r.max as number | undefined }))
          : isTamilodu
            ? TAMILODU_RUBRICS.map((r) => ({ label: r.label, max: r.max as number | undefined }))
            : isSymmetry
              ? SYMMETRY_RUBRICS.map((r) => ({ label: r.label, max: r.max as number | undefined }))
              : isPaperDressing
                ? PAPER_DRESSING_RUBRICS.map((r) => ({ label: r.label, max: r.max as number | undefined }))
                : isFacePainting
                  ? FACE_PAINTING_RUBRICS.map((r) => ({ label: r.label, max: r.max as number | undefined }))
                  : isThreePicStory
                    ? THREE_PIC_STORY_RUBRICS.map((r) => ({ label: r.label, max: r.max as number | undefined }))
                    : isSoloSinging
                      ? SOLO_SINGING_RUBRICS.map((r) => ({ label: r.label, max: r.max as number | undefined }))
                      : isGroupSinging
                        ? GROUP_SINGING_RUBRICS.map((r) => ({ label: r.label, max: r.max as number | undefined }))
                        : isInstrumentals
                          ? INSTRUMENTALS_RUBRICS.map((r) => ({ label: r.label, max: r.max as number | undefined }))
                          : isMovieVerse
                            ? MOVIE_VERSE_RUBRICS.map((r) => ({ label: r.label, max: r.max as number | undefined }))
                            : isFrameByFrame
                              ? FRAME_BY_FRAME_RUBRICS.map((r) => ({ label: r.label, max: r.max as number | undefined }))
                              : isWallPainting
                                ? (wallPaintingRound === 1
                                    ? WALL_PAINTING_R1_RUBRICS
                                    : WALL_PAINTING_R2_RUBRICS
                                  ).map((r) => ({ label: r.label, max: r.max as number | undefined }))
                                : isTarang
                                  ? TARANG_RUBRICS.map((r) => ({ label: r.label, max: r.max as number | undefined }))
                                  : isGroovex
                                    ? GROOVEX_RUBRICS.map((r) => ({ label: r.label, max: r.max as number | undefined }))
                                : isDynamix
                                  ? DYNAMIX_RUBRICS.map((r) => ({ label: r.label, max: r.max as number | undefined }))
                                  : isUnvoiced
                                    ? UNVOICED_RUBRICS.map((r) => ({ label: r.label, max: r.max as number | undefined }))
                                    : isOneManShow
                                      ? ONE_MAN_SHOW_RUBRICS.map((r) => ({ label: r.label, max: r.max as number | undefined }))
                                      : isTaletrix
                                        ? TALETRIX_RUBRICS.map((r) => ({ label: r.label, max: r.max as number | undefined }))
                                        : isThinkLikeEleven && tleRound === 1
                                          ? THINK_LIKE_ELEVEN_R1_RUBRICS.map((r) => ({ label: r.label, max: undefined as number | undefined }))
                                          : RUBRIC_LABELS.map((label) => ({ label, max: undefined as number | undefined })),
    [isSorpor, isKavipoma, isTamilodu, isSymmetry, isPaperDressing, isFacePainting, isThreePicStory, isSoloSinging, isGroupSinging, isInstrumentals, isMovieVerse, isFrameByFrame, isWallPainting, wallPaintingRound, isTarang, isGroovex, isDynamix, isUnvoiced, isOneManShow, isTaletrix, isThinkLikeEleven, tleRound]
  );

  const liveRankMap = useMemo(() => {
    const valid = draftEntries.filter((e) => e.teamName.trim());
    const ranked = autoRankEntries(valid, activeEvent.slug);
    const map = new Map<string, 1 | 2 | 3 | null>();
    for (const r of ranked) map.set(r.id, r.rank);
    return map;
  }, [draftEntries, activeEvent.slug]);

  const calculatedPreview = useMemo(() => {
    const valid = draftEntries.filter((e) => e.teamName.trim());
    return autoRankEntries(valid, activeEvent.slug).filter(e => !e.absent);
  }, [draftEntries, activeEvent.slug]);

  const updateEntry = <K extends keyof TeamScoreEntry>(
    id: string,
    field: K,
    value: TeamScoreEntry[K]
  ) => {
    if (focusMode && !isCoordinatorPublishedLocked && activeEvent.slug !== "connect-x") {
      focusDirtyRef.current = true;
      setAutoSaveState("saving");
    }
    setDraftEntries((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  };

  const updateRubric = (id: string, rubricIdx: number, rawValue: string) => {
    if (focusMode && !isCoordinatorPublishedLocked && activeEvent.slug !== "connect-x") {
      focusDirtyRef.current = true;
      setAutoSaveState("saving");
    }
    const wpMeta = isWallPainting
      ? (wallPaintingRound === 1 ? WALL_PAINTING_R1_RUBRICS : WALL_PAINTING_R2_RUBRICS).find(
          (r) => r.rIdx === rubricIdx
        )
      : undefined;
    const maxVal = wpMeta ? wpMeta.max : activeRubrics[rubricIdx]?.max;
    const rawParsed = rawValue === "" ? 0 : Math.max(0, Number(rawValue) || 0);
    const parsed = maxVal !== undefined ? Math.min(maxVal, rawParsed) : rawParsed;
    setDraftEntries((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const nextRubrics = normalizeRubrics(row.rubrics, rubricCount);
        nextRubrics[rubricIdx] = parsed;
        const nextScore = isEscapeRoom
          ? nextRubrics[0] ?? 0
          : isWordRush
            ? sumRubrics(nextRubrics.slice(0, 5))
            : isThinkLikeEleven
              ? calcTleCumulativeTotal(nextRubrics)
              : isWallPainting
                ? sumRubrics(nextRubrics.slice(4, 9)) > 0
                  ? sumRubrics(nextRubrics.slice(4, 9))
                  : sumRubrics(nextRubrics.slice(0, 4))
                : sumRubrics(nextRubrics);
        return {
          ...row,
          rubrics: nextRubrics,
          score: nextScore,
        };
      })
    );
  };

  const commitScores = async (nextStore: ScoreStoreMap) => {
    const connect = nextStore["connect-x"];
    if (connect?.published && connect !== store["connect-x"]) {
      const issue = publicationError(connect.entries);
      if (issue) {
        setDataError(issue);
        return false;
      }
    }
    const ok = await saveScoreStore(store, nextStore).catch(() => false);
    if (!ok) {
      setDataError("Score changes could not be saved. Refresh to check the current scores.");
      return false;
    }
    setDataError(null);
    setStore(nextStore);
    return true;
  };

  const draftRef = useRef(draftEntries);
  draftRef.current = draftEntries;
  const storeRef = useRef(store);
  storeRef.current = store;

  const flushFocusAutoSave = async () => {
    if (!focusDirtyRef.current || isCoordinatorPublishedLocked || activeEvent.slug === "connect-x") return;
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
      focusTimerRef.current = null;
    }
    focusDirtyRef.current = false;
    const currentEntries = draftRef.current.filter((e) => e.teamName.trim());
    if (currentEntries.length === 0) {
      setAutoSaveState("idle");
      return;
    }
    setAutoSaveState("saving");
    const prevStore = storeRef.current;
    const existingSheet = prevStore[activeEvent.slug];
    const now = new Date().toISOString();
    const nextStore: ScoreStoreMap = {
      ...prevStore,
      [activeEvent.slug]: {
        eventSlug: activeEvent.slug,
        published: Boolean(existingSheet?.published),
        entries: currentEntries,
        updatedBy: `${admin.name} (${admin.role})`,
        updatedAt: now,
        publishedAt: existingSheet?.published ? existingSheet.publishedAt ?? now : undefined,
      },
    };
    const ok = await saveScoreStore(prevStore, nextStore).catch(() => false);
    if (!ok) {
      focusDirtyRef.current = true;
      setAutoSaveState("error");
      setDataError("Score changes could not be auto-saved. Check your connection.");
      return;
    }
    setDataError(null);
    setStore(nextStore);
    setAutoSaveState("saved");
  };

  useEffect(() => {
    if (!focusMode || !focusDirtyRef.current || isCoordinatorPublishedLocked || activeEvent.slug === "connect-x") {
      return;
    }
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
    }
    focusTimerRef.current = window.setTimeout(() => {
      void flushFocusAutoSave();
    }, 450);
    return () => {
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
        focusTimerRef.current = null;
      }
    };
  }, [draftEntries, focusMode, isCoordinatorPublishedLocked, activeEvent.slug]);

  const handleToggleRowLock = async (rowId: string) => {
    if (isCoordinatorPublishedLocked) return;
    let toggledToLocked = false;
    const nextEntries = draftEntries.map((row) => {
      if (row.id !== rowId) return row;
      toggledToLocked = !row.locked;
      const rubrics = normalizeRubrics(row.rubrics, rubricCount);
      const hasRubricScores = rubrics.some((v) => v > 0);
      return {
        ...row,
        rubrics,
        score: isEscapeRoom
          ? Number(rubrics[0] ?? 0)
          : isWordRush
            ? sumRubrics(rubrics.slice(0, 5))
            : isThinkLikeEleven
              ? calcTleCumulativeTotal(rubrics)
              : isWallPainting
                ? sumRubrics(rubrics.slice(4, 9)) > 0
                  ? sumRubrics(rubrics.slice(4, 9))
                  : sumRubrics(rubrics.slice(0, 4))
                : hasRubricScores
                  ? sumRubrics(rubrics)
                  : row.score,
        locked: toggledToLocked,
      };
    });

    const now = new Date().toISOString();
    const cleaned = autoRankEntries(
      nextEntries
        .map((e) => {
          const rubrics = normalizeRubrics(e.rubrics, rubricCount);
          const hasRubricScores = rubrics.some((v) => v > 0);
          return {
            ...e,
            teamName: e.teamName.trim(),
            collegeName: e.collegeName.trim() || "Participating College",
            rubrics,
            score: isEscapeRoom
              ? Number(rubrics[0] ?? 0)
              : isWordRush
                ? sumRubrics(rubrics.slice(0, 5))
                : isThinkLikeEleven
                  ? calcTleCumulativeTotal(rubrics)
                  : isWallPainting
                    ? sumRubrics(rubrics.slice(4, 9)) > 0
                      ? sumRubrics(rubrics.slice(4, 9))
                      : sumRubrics(rubrics.slice(0, 4))
                    : hasRubricScores
                      ? sumRubrics(rubrics)
                      : Number.isFinite(Number(e.score))
                        ? Number(e.score)
                        : 0,
            locked: Boolean(e.locked),
            escapeStatus: e.escapeStatus?.trim() || "",
            remarks: e.remarks?.trim() || "",
          };
        })
        .filter((e) => e.teamName.length > 0),
      activeEvent.slug
    );
    const nextStore: ScoreStoreMap = {
      ...store,
      [activeEvent.slug]: {
        eventSlug: activeEvent.slug,
        published: Boolean(store[activeEvent.slug]?.published),
        updatedAt: now,
        publishedAt: store[activeEvent.slug]?.publishedAt,
        updatedBy: `${admin.name} (${admin.role})`,
        entries: cleaned,
      },
    };
    if (!(await commitScores(nextStore))) return;
    setStatusNotice(
      toggledToLocked
        ? `Row locked and saved to database for ${activeEvent.title}.`
        : `Row unlocked for editing in ${activeEvent.title}.`
    );
  };

  const handleAddRow = () => {
    setDraftEntries((prev) => [...prev, createBlankEntry()]);
  };

  const handleDownloadScoringCsv = () => {
    const headers = isEscapeRoom
      ? [
          "Index",
          "Team Name",
          "College",
          "Clues Cleared",
          "Hints Used",
          "Time Taken (m)",
          "Penalty Time (m)",
          "Final Time (m)",
          "Status",
          "Rank",
          "Remarks",
        ]
      : isWordRush
        ? [
            "Index",
            "Team Name",
            "College",
            "Stn 1",
            "Stn 2",
            "Stn 3",
            "Stn 4",
            "Stn 5",
            "Time Taken (m)",
            "Penalty Time (m)",
            "Final Time (m)",
            "Status",
            "Rank",
            "Remarks",
          ]
      : isWallPainting
        ? [
            "Index",
            "Team Name",
            "College",
            ...WALL_PAINTING_R1_RUBRICS.map((r) => `R1: ${r.label}`),
            "R1 Total (50)",
            "R2 Qualified",
            ...WALL_PAINTING_R2_RUBRICS.map((r) => `R2: ${r.label}`),
            "R2 Total (50)",
            "Rank",
          ]
      : [
          "Index",
          activeEvent.mode === "solo" ? "Participant Name" : "Team Name",
          "College",
          ...(isInstrumentals ? ["Instrument(s) Name"] : []),
          ...activeRubrics.map((r) => r.label),
          isTamil50Event ? "Total (50)" : isTamilodu ? "Total (70)" : isSymmetry ? "Total (16)" : isFacePainting || isTarang || isGroovex || isDynamix || isUnvoiced || isOneManShow || isTaletrix ? "Total (100)" : isThreePicStory ? "Total (12)" : "Total Pts",
          isTamil50Event || isTamilodu || isSymmetry || isFacePainting || isTarang || isGroovex || isDynamix || isUnvoiced || isOneManShow || isTaletrix || isThreePicStory ? "Rank" : "Auto Place",
        ];
    const escapeCsv = (v: string | number) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = draftEntries.map((row, idx) => {
      const rubrics = normalizeRubrics(row.rubrics, rubricCount);
      const rank = liveRankMap.get(row.id);
      const placeLabel =
        rank === 1 ? "1st (+30)" : rank === 2 ? "2nd (+20)" : rank === 3 ? "3rd (+10)" : "";
      if (isEscapeRoom) {
        const finalTime = Number(rubrics[2] ?? 0) + Number(rubrics[3] ?? 0);
        return [
          `#${String(idx + 1).padStart(2, "0")}`,
          row.teamName,
          row.collegeName,
          rubrics[0] ?? 0,
          rubrics[1] ?? 0,
          rubrics[2] ?? 0,
          rubrics[3] ?? 0,
          finalTime,
          row.escapeStatus ?? "",
          placeLabel,
          row.remarks ?? "",
        ]
          .map(escapeCsv)
          .join(",");
      }
      if (isWordRush) {
        const finalTime = Number(rubrics[5] ?? 0) + Number(rubrics[6] ?? 0);
        return [
          `#${String(idx + 1).padStart(2, "0")}`,
          row.teamName,
          row.collegeName,
          rubrics[0] ?? 0,
          rubrics[1] ?? 0,
          rubrics[2] ?? 0,
          rubrics[3] ?? 0,
          rubrics[4] ?? 0,
          rubrics[5] ?? 0,
          rubrics[6] ?? 0,
          finalTime,
          row.escapeStatus ?? "",
          placeLabel,
          row.remarks ?? "",
        ]
          .map(escapeCsv)
          .join(",");
      }
      if (isWallPainting) {
        const r1Total = sumRubrics(rubrics.slice(0, 4));
        const r2Total = sumRubrics(rubrics.slice(4, 9));
        const qualified = r1Total > WALL_PAINTING_R1_QUALIFY_MIN ? "Yes" : "No";
        return [
          `#${String(idx + 1).padStart(2, "0")}`,
          row.teamName,
          row.collegeName,
          rubrics[0] ?? 0,
          rubrics[1] ?? 0,
          rubrics[2] ?? 0,
          rubrics[3] ?? 0,
          r1Total,
          qualified,
          rubrics[4] ?? 0,
          rubrics[5] ?? 0,
          rubrics[6] ?? 0,
          rubrics[7] ?? 0,
          rubrics[8] ?? 0,
          r2Total,
          placeLabel,
        ]
          .map(escapeCsv)
          .join(",");
      }
      return [
        `#${String(idx + 1).padStart(2, "0")}`,
        row.teamName,
        row.collegeName,
        ...(isInstrumentals ? [row.remarks ?? ""] : []),
        ...rubrics.slice(0, activeRubrics.length),
        row.score,
        placeLabel,
      ]
        .map(escapeCsv)
        .join(",");
    });
    const csv = [headers.map(escapeCsv).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeEvent.slug}-jury-scores.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSyncLockedPerformers = () => {
    if (lockedPerformers.length === 0) {
      setStatusNotice(`No participants have locked ${activeEvent.title} yet.`);
      return;
    }
    const existingKeys = new Set(
      draftEntries
        .filter((e) => e.teamName.trim())
        .map((e) => e.teamName.trim().toLowerCase())
    );
    const additions: TeamScoreEntry[] = [];
    for (const lp of lockedPerformers) {
      const displayName =
        activeEvent.mode === "solo"
          ? lp.participantNames[0]
            ? `${lp.participantNames[0]} (${lp.participantIds[0]})`
            : lp.teamName
          : lp.teamName;
      if (existingKeys.has(displayName.trim().toLowerCase())) continue;
      additions.push({
        id: `locked-${activeEvent.slug}-${Date.now()}-${lp.key}`,
        teamName: displayName,
        collegeName: lp.collegeName,
        rubrics: Array.from({ length: RUBRIC_COUNT }, () => 0),
        score: 0,
        rank: null,
        remarks: "",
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
    const ranked = autoRankEntries(valid, activeEvent.slug);
    setDraftEntries(ranked);
    setShowPreview(true);
    setStatusNotice(
      "Auto-ranked top 3 entries (1st: +30 pts, 2nd: +20 pts, 3rd: +10 pts). Review below before publishing."
    );
  };

  const persistCurrentEvent = (published: boolean) => {
    if (activeEvent.slug === "connect-x") {
      const names = draftEntries.filter(t => !t.absent).map(t => t.teamName.trim().toLowerCase()).filter(Boolean);
      if (!names.length || new Set(names).size !== names.length) {
        setStatusNotice("Enter distinct Connect X team names.");
        return;
      }
      const issue = published && publicationError(calculatedPreview);
      if (issue) {
        setStatusNotice(issue);
        return;
      }
    }
    if (admin.role === "Coordinator" && store[activeEvent.slug]?.published) {
      setStatusNotice(
        `Scores for ${activeEvent.title} are already published and locked for Coordinators.`
      );
      return;
    }
    const cleaned = autoRankEntries(
      draftEntries
        .map((e) => {
          const rubrics = normalizeRubrics(e.rubrics, rubricCount);
          const hasRubricScores = rubrics.some((v) => v > 0);
          return {
            ...e,
            teamName: e.teamName.trim(),
            collegeName: e.collegeName.trim() || "Participating College",
            rubrics,
            score: isEscapeRoom
              ? Number(rubrics[0] ?? 0)
              : isWordRush
                ? sumRubrics(rubrics.slice(0, 5))
                : isThinkLikeEleven
                  ? calcTleCumulativeTotal(rubrics)
                  : isWallPainting
                    ? sumRubrics(rubrics.slice(4, 9)) > 0
                      ? sumRubrics(rubrics.slice(4, 9))
                      : sumRubrics(rubrics.slice(0, 4))
                    : hasRubricScores
                      ? sumRubrics(rubrics)
                      : Number.isFinite(Number(e.score))
                        ? Number(e.score)
                        : 0,
            escapeStatus: e.escapeStatus?.trim() || "",
            remarks: e.remarks?.trim() || "",
          };
        })
        .filter((e) => e.teamName.length > 0),
      activeEvent.slug
    );

    if (published && !cleaned.some(e => !e.absent)) {
      setStatusNotice("Add at least one scored team or participant before publishing.");
      return;
    }

    const executePersist = async () => {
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
      if (!(await commitScores(nextStore))) return;
      const scoreSummary = cleaned
        .map(
          (e) =>
            e.absent ? `${e.teamName} (${e.collegeName}): absent` : `${e.teamName} (${e.collegeName}): ${e.score} pts${e.rank ? ` [Rank #${e.rank}]` : ""}`
        )
        .join("; ");
      void recordAuditLog({
        actorName: admin.name,
        actorRole: admin.role,
        action: published ? "RESULTS_PUBLISHED" : "SCORE_SAVED",
        category: "scoring",
        targetLabel: activeEvent.title,
        details: `${published ? "Published" : "Saved draft"} scores for ${activeEvent.title} — ${scoreSummary}`,
        metadata: {
          eventSlug: activeEvent.slug,
          eventTitle: activeEvent.title,
          published,
          entries: cleaned.map((e) => ({
            teamName: e.teamName,
            collegeName: e.collegeName,
            score: e.score,
            rank: e.rank,
          })),
        },
      });
      setStatusNotice(
        published
          ? `Published ${cleaned.length} score(s) for ${activeEvent.title}. Live on Results page.`
          : `Saved draft for ${activeEvent.title} (${cleaned.length} entries).`
      );
    };

    if (published) {
      const topSummary = cleaned
        .slice(0, 3)
        .map((e) => `${e.rank ? `#${e.rank} ` : ""}${e.teamName} (${e.score} pts)`)
        .join(", ");
      requestConfirmation({
        title: "Confirm Score Publication",
        message: `Publish ${cleaned.length} score(s) for "${activeEvent.title}" to the live Results & Leaderboard page? (${topSummary})`,
        confirmLabel: "Publish Live",
        tone: "emerald",
        onConfirm: executePersist,
      });
      return;
    }

    executePersist();
  };

  const handleTogglePublishEvent = (slug: string, nextPublished: boolean) => {
    const sheet = store[slug];
    if (!sheet || sheet.entries.length === 0) return;
    if (nextPublished && !sheet.entries.some(e => !e.absent)) {
      setStatusNotice("Mark at least one entry present before publishing.");
      return;
    }
    if (admin.role === "Coordinator" && sheet.published) {
      setStatusNotice("Published scores are locked for Coordinators. Contact Master Admin to unpublish.");
      return;
    }
    const ev = eventsData.find((e) => e.slug === slug);
    requestConfirmation({
      title: nextPublished ? "Confirm Publish Event" : "Confirm Unpublish Event",
      message: nextPublished
        ? `Publish ${sheet.entries.length} score(s) for "${ev?.title ?? slug}" to the live Results page?`
        : `Unpublish "${ev?.title ?? slug}" from the public Results page?`,
      confirmLabel: nextPublished ? "Publish" : "Unpublish",
      tone: nextPublished ? "emerald" : "amber",
      onConfirm: async () => {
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
        if (!(await commitScores(nextStore))) return;
        void recordAuditLog({
          actorName: admin.name,
          actorRole: admin.role,
          action: nextPublished ? "RESULTS_PUBLISHED" : "RESULTS_UNPUBLISHED",
          category: "scoring",
          targetLabel: ev?.title ?? slug,
          details: `${nextPublished ? "Published" : "Unpublished"} ${sheet.entries.length} score(s) for ${ev?.title ?? slug}.`,
          metadata: { eventSlug: slug, published: nextPublished, count: sheet.entries.length },
        });
      },
    });
  };

  const handlePublishAllScored = () => {
    const pendingTitles = visibleEvents
      .filter((ev) => {
        const sheet = store[ev.slug];
        return Boolean(sheet && sheet.entries.some(e => !e.absent) && !sheet.published);
      })
      .map((ev) => ev.title);

    if (pendingTitles.length === 0) {
      setStatusNotice("All scored events are already published.");
      return;
    }

    requestConfirmation({
      title: "Publish All Scored Events",
      message: `Publish ${pendingTitles.length} scored event(s) to the live Results page? (${pendingTitles.join(", ")})`,
      confirmLabel: `Publish ${pendingTitles.length} Event(s)`,
      tone: "emerald",
      onConfirm: async () => {
        const now = new Date().toISOString();
        const nextStore: ScoreStoreMap = { ...store };
        const publishedTitles: string[] = [];
        for (const ev of visibleEvents) {
          const sheet = nextStore[ev.slug];
          if (sheet && sheet.entries.some(e => !e.absent) && !sheet.published) {
            nextStore[ev.slug] = {
              ...sheet,
              published: true,
              updatedAt: now,
              publishedAt: now,
              updatedBy: `${admin.name} (${admin.role})`,
            };
            publishedTitles.push(ev.title);
          }
        }
        if (!(await commitScores(nextStore))) return;
        void recordAuditLog({
          actorName: admin.name,
          actorRole: admin.role,
          action: "RESULTS_PUBLISHED_BULK",
          category: "scoring",
          targetLabel: `${publishedTitles.length} Event(s)`,
          details: `Bulk published ${publishedTitles.length} event(s): ${publishedTitles.join(", ")}.`,
          metadata: { events: publishedTitles },
        });
        setStatusNotice(
          `Published ${publishedTitles.length} additional scored event(s) to the live Results page.`
        );
      },
    });
  };

  const handleClearEventScores = (slug: string) => {
    if (!isMasterAdmin) return;
    const ev = eventsData.find((e) => e.slug === slug);
    requestConfirmation({
      title: "Clear Event Scores",
      message: `Clear all scores and unpublish "${ev?.title ?? slug}"? This cannot be undone.`,
      confirmLabel: "Clear All Scores",
      tone: "rose",
      onConfirm: async () => {
        const nextStore: ScoreStoreMap = { ...store };
        delete nextStore[slug];
        if (!(await commitScores(nextStore))) return;
        if (slug === activeEvent.slug) {
          setDraftEntries([createBlankEntry()]);
        }
        void recordAuditLog({
          actorName: admin.name,
          actorRole: admin.role,
          action: "SCORES_CLEARED",
          category: "scoring",
          targetLabel: ev?.title ?? slug,
          details: `Master Admin cleared all scores for ${ev?.title ?? slug}.`,
          metadata: { eventSlug: slug },
        });
        setStatusNotice(`Cleared all scores for ${ev?.title ?? slug}.`);
      },
    });
  };

  const filteredTeams = useMemo(() => {
    const q = teamSearch.trim().toLowerCase();
    if (!q) return allTeams;
    return allTeams.filter((t) => {
      const membersStr = t.members
        .map((m) => `${m.fullName} ${m.participantId}`)
        .join(" ")
        .toLowerCase();
      const eventsStr = t.selectedEvents.join(" ").toLowerCase();
      return (
        t.teamName.toLowerCase().includes(q) ||
        t.collegeName.toLowerCase().includes(q) ||
        t.leaderId.toLowerCase().includes(q) ||
        membersStr.includes(q) ||
        eventsStr.includes(q)
      );
    });
  }, [allTeams, teamSearch]);

  const filteredAuditLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return auditLogs.filter((entry) => {
      if (logCategoryFilter !== "all" && entry.category !== logCategoryFilter) return false;
      if (!q) return true;
      return `${entry.actorName} ${entry.actorRole} ${entry.action} ${entry.targetLabel} ${entry.details}`
        .toLowerCase()
        .includes(q);
    });
  }, [auditLogs, logCategoryFilter, logSearch]);

  const openTeamEditor = (team: TeamRecord) => {
    setEditingTeam(team);
    setTeamEditName(team.teamName);
    setTeamEditEvents(
      team.selectedEvents.filter((slug) =>
        eventsData.some((ev) => ev.slug === slug && ev.mode !== "solo")
      )
    );
    setTeamEditMemberId("");
    setTeamEditMemberEmail("");
    setTeamEditError(null);
  };

  const handleSaveTeamMasterEdit = () => {
    if (!editingTeam || !isMasterAdmin) return;
    requestConfirmation({
      title: "Confirm Team Modifications",
      message: `Save changes to team "${teamEditName.trim() || editingTeam.teamName}" (${teamEditEvents.length} team event(s))?`,
      confirmLabel: "Save Team Changes",
      tone: "emerald",
      onConfirm: async () => {
        setTeamEditBusy(true);
        setTeamEditError(null);
        let latest = editingTeam;

        if (teamEditName.trim() && teamEditName.trim() !== latest.teamName) {
          const res = await renameTeam(latest, teamEditName.trim());
          if (!res.ok) {
            setTeamEditError(res.error);
            setTeamEditBusy(false);
            return;
          }
          latest = res.team;
        }

        const updated = await updateTeamSelectedEvents(latest, teamEditEvents);
        setAllTeams((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
        const teamMemberIds = new Set([
          updated.leaderId.toUpperCase(),
          ...updated.members.map((m) => m.participantId.toUpperCase()),
        ]);
        const oldTeamEvents = new Set(latest.selectedEvents);
        setSupabaseParticipants((prev) =>
          prev.map((p) => {
            const rowPid = p.participant_id.trim().toUpperCase();
            if (!teamMemberIds.has(rowPid)) return p;
            const personalOnly = (p.selected_events ?? []).filter((s) => !oldTeamEvents.has(s));
            return {
              ...p,
              team_name: updated.teamName,
              selected_events: Array.from(new Set([...personalOnly, ...memberEvents(updated, p.participant_id)])),
            };
          })
        );
        setEditingTeam(updated);
        void recordAuditLog({
          actorName: admin.name,
          actorRole: admin.role,
          action: "TEAM_MASTER_UPDATED",
          category: "team",
          targetLabel: `${updated.teamName} (${updated.id})`,
          details: `Master Admin updated team "${updated.teamName}" (${updated.selectedEvents.length} team event(s): ${updated.selectedEvents.join(", ") || "None"}).`,
          metadata: {
            teamId: updated.id,
            teamName: updated.teamName,
            selectedEvents: updated.selectedEvents,
          },
        });
        setStatusNotice(`Updated team "${updated.teamName}".`);
        setTeamEditBusy(false);
        setEditingTeam(null);
      },
    });
  };

  const handleMasterAddTeamMember = async () => {
    if (!editingTeam || !isMasterAdmin) return;
    const pid = teamEditMemberId.trim().toUpperCase();
    const email = teamEditMemberEmail.trim().toLowerCase();
    if (!pid || !email) {
      setTeamEditError("Enter both TRACES Participant ID and registered Gmail ID.");
      return;
    }
    setTeamEditBusy(true);
    setTeamEditError(null);
    const lookup = await lookupParticipantById(pid, email);
    if (!lookup.ok) {
      setTeamEditError(lookup.error);
      setTeamEditBusy(false);
      return;
    }
    setTeamEditBusy(false);
    requestConfirmation({
      title: "Confirm Add Team Member",
      message: `Add ${lookup.participant.fullName} (${lookup.participant.participantId}) to team "${editingTeam.teamName}"?`,
      confirmLabel: "Add Member",
      tone: "emerald",
      onConfirm: async () => {
        setTeamEditBusy(true);
        const res = await addMemberToTeam(editingTeam, lookup.participant);
        if (!res.ok) {
          setTeamEditError(res.error);
          setTeamEditBusy(false);
          return;
        }
        setAllTeams((prev) => prev.map((t) => (t.id === res.team.id ? res.team : t)));
        setEditingTeam(res.team);
        setTeamEditMemberId("");
        setTeamEditMemberEmail("");
        void recordAuditLog({
          actorName: admin.name,
          actorRole: admin.role,
          action: "TEAM_MEMBER_ADDED",
          category: "team",
          targetLabel: `${res.team.teamName} (${res.team.id})`,
          details: `Master Admin added ${lookup.participant.fullName} (${lookup.participant.participantId}) to team "${res.team.teamName}".`,
          metadata: { teamId: res.team.id, addedMemberId: lookup.participant.participantId },
        });
        setTeamEditBusy(false);
      },
    });
  };

  const handleMasterRemoveTeamMember = (memberId: string) => {
    if (!editingTeam || !isMasterAdmin) return;
    requestConfirmation({
      title: "Confirm Remove Member",
      message: `Remove ${memberId} from team "${editingTeam.teamName}"?`,
      confirmLabel: "Remove Member",
      tone: "rose",
      onConfirm: async () => {
        setTeamEditBusy(true);
        setTeamEditError(null);
        const res = await removeMemberFromTeam(editingTeam, memberId);
        if (!res.ok) {
          setTeamEditError(res.error);
          setTeamEditBusy(false);
          return;
        }
        setAllTeams((prev) => prev.map((t) => (t.id === res.team.id ? res.team : t)));
        setEditingTeam(res.team);
        void recordAuditLog({
          actorName: admin.name,
          actorRole: admin.role,
          action: "TEAM_MEMBER_REMOVED",
          category: "team",
          targetLabel: `${res.team.teamName} (${res.team.id})`,
          details: `Master Admin removed ${memberId} from team "${res.team.teamName}".`,
          metadata: { teamId: res.team.id, removedMemberId: memberId },
        });
        setTeamEditBusy(false);
      },
    });
  };

  const handleMasterDisbandTeam = (team: TeamRecord) => {
    if (!isMasterAdmin) return;
    requestConfirmation({
      title: "Confirm Disband Team",
      message: `Disband team "${team.teamName}" (${team.members.length} member(s))? This deletes the team permanently.`,
      confirmLabel: "Disband Team",
      tone: "rose",
      onConfirm: async () => {
        const res = await disbandTeam(team);
        if (!res.ok) {
          setStatusNotice(res.error);
          return;
        }
        setAllTeams((prev) => prev.filter((t) => t.id !== team.id));
        if (editingTeam?.id === team.id) setEditingTeam(null);
        void recordAuditLog({
          actorName: admin.name,
          actorRole: admin.role,
          action: "TEAM_DISBANDED",
          category: "team",
          targetLabel: `${team.teamName} (${team.id})`,
          details: `Master Admin disbanded team "${team.teamName}" (${team.members.length} member(s)).`,
          metadata: { teamId: team.id, teamName: team.teamName },
        });
        setStatusNotice(`Disbanded team "${team.teamName}".`);
      },
    });
  };

  const handleMasterUnlockTeam = (team: TeamRecord) => {
    if (!isMasterAdmin || !team.isLocked) return;
    requestConfirmation({
      title: "Unlock Team Cart",
      message: `Unlock confirmed mission cart for team "${team.teamName}" (${team.members.length} member(s)) so they can edit their events and roster again?`,
      confirmLabel: "Unlock Cart",
      tone: "rose",
      onConfirm: async () => {
        const updated = await unlockTeamRecord(team);
        setAllTeams((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
        setEditingTeam((prev) => (prev?.id === updated.id ? updated : prev));
        void recordAuditLog({
          actorName: admin.name,
          actorRole: admin.role,
          action: "CART_UNLOCKED",
          category: "team",
          targetLabel: `${team.teamName} (${team.id})`,
          details: `Master Admin unlocked mission cart for team "${team.teamName}" (${team.members.length} member(s)).`,
          metadata: { teamId: team.id, teamName: team.teamName },
        });
        setStatusNotice(`Unlocked mission cart for team "${team.teamName}".`);
      },
    });
  };

  return (
    <>
    <main className="relative z-20 min-h-screen w-full bg-[#090d16] px-3 pt-20 pb-20 text-slate-100 antialiased sm:px-5 lg:px-6">
      {dataError && <div role="alert" className="mb-4 rounded-lg bg-slate-900 p-3 text-amber-200">
        {dataError}
        <button className="ml-3 underline" onClick={() => { void syncAllFromSupabase(); if (isMasterAdmin) void refreshLogs(); }}>Refresh</button>
      </div>}
      {dataLoading && !hasData && <p role="status">Loading...</p>}
      {dataLoading && hasData && (
        <div role="status" className="pointer-events-none fixed right-4 top-20 z-50 rounded-full border border-slate-700 bg-slate-900 p-2 text-emerald-300">
          <RefreshCw aria-hidden="true" className="h-4 w-4 motion-safe:animate-spin" />
          <span className="sr-only">Refreshing registrations and scores</span>
        </div>
      )}
      {!visibleEvents.length && <p role="status">No events assigned to this account.</p>}
      <div className="w-full space-y-3" hidden={loadFailed || !hasData || !visibleEvents.length}>
        {/* Dark SaaS Top Bar (hidden in Master Control & Coordinator — Coordinator header is inside table toolbar) */}
        {!isMasterAdmin && admin.role !== "Coordinator" ? (
        <section className="rounded-xl border border-slate-800 bg-slate-900/95 px-4 py-3 shadow-xl">
          <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/30">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold ring-1 ${
                      isMasterAdmin
                        ? "bg-amber-500/15 text-amber-300 ring-amber-500/35"
                        : "bg-indigo-500/15 text-indigo-300 ring-indigo-500/30"
                    }`}
                  >
                    {admin.role}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Signed in as <strong className="text-slate-200">{admin.name}</strong>
                  </span>
                  <span
                    className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold ring-1 ${
                      isSupabaseConfigured()
                        ? "bg-emerald-500/10 text-emerald-300 ring-emerald-500/30"
                        : "bg-slate-800 text-slate-400 ring-slate-700"
                    }`}
                  >
                    {isSupabaseConfigured() ? "Connected" : "Offline"}
                  </span>
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2">
                  <h1 className="text-base font-bold tracking-tight text-white sm:text-lg">
                    {isMasterAdmin
                      ? "Master Control"
                      : `${admin.role} Portal — Scoring & Results`}
                  </h1>
                </div>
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
            </div>
          </div>
        </section>
        ) : null}

        {/* Segmented Navigation Tabs (hidden for Coordinators — direct Score Events view) */}
        {admin.role !== "Coordinator" ? (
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
            <span>
              {isCoordinatorTeamOnly
                ? `Teams (${visibleTeams.length})`
                : `Participants (${unifiedParticipants.length})`}
            </span>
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
          {isMasterAdmin ? (
            <button
              type="button"
              onClick={async () => {
                setTab("logs");
                await refreshLogs();
              }}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                tab === "logs"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800"
              }`}
            >
              <History className="h-4 w-4" />
              <span>Activity Logs ({auditLogs.length})</span>
            </button>
          ) : null}
          </div>
        ) : null}

        {tab === "participants" ? (
          <section className="space-y-3">
            <div className="flex flex-col gap-2.5 rounded-xl border border-slate-800 bg-slate-900/95 px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                  <h2 className="text-sm font-bold text-white sm:text-base">
                    Participants &amp; Selected Events
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    All registered participants, their details, selected events &amp; time clashes.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void syncAllFromSupabase();
                  }}
                  disabled={dataLoading}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${dataLoading ? "animate-spin" : ""}`} />
                  <span>{dataLoading ? "Syncing..." : "Refresh Data"}</span>
                </button>
              </div>

              <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  {isCoordinatorSoloOnly ? (
                    <span className="inline-flex items-center rounded-lg border border-sky-500/35 bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-300">
                      Solo Event Participants ({unifiedParticipants.filter((p) => !isRowInTeam(p)).length})
                    </span>
                  ) : isCoordinatorTeamOnly ? (
                    <span className="inline-flex items-center rounded-lg border border-amber-500/35 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300">
                      Registered Teams ({visibleTeams.length})
                    </span>
                  ) : (
                    <div
                      role="group"
                      aria-label="Classify Solo or Teams"
                      className="inline-flex items-center rounded-lg border border-slate-800 bg-slate-950 p-0.5"
                    >
                      {(
                        [
                          { id: "all", label: `All (${unifiedParticipants.length})` },
                          {
                            id: "solo",
                            label: `Solo (${unifiedParticipants.filter(hasSoloEventSelected).length})`,
                          },
                          { id: "team", label: `Teams (${visibleTeams.length})` },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setParticipantModeFilter(m.id)}
                          className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold transition ${
                            participantModeFilter === m.id
                              ? m.id === "solo"
                                ? "bg-sky-600 text-white"
                                : m.id === "team"
                                  ? "bg-amber-600 text-white"
                                  : "bg-indigo-600 text-white"
                              : "text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="relative w-full lg:w-80">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={participantSearch}
                    onChange={(e) => setParticipantSearch(e.target.value)}
                    placeholder="Search ID, name, college, dept, or event..."
                    className="h-9 w-full rounded-lg border border-slate-700 bg-slate-950 pr-3 pl-9 text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              {statusNotice ? (
                <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                  {statusNotice}
                </p>
              ) : null}
            </div>

            {participantModeFilter === "team" ? (
              (() => {
                const q = participantSearch.trim().toLowerCase();
                const teamsList = visibleTeams.filter((t) => {
                  if (participantFilter === "locked" && !t.isLocked) return false;
                  if (participantFilter === "unlocked" && t.isLocked) return false;
                  if (!q) return true;
                  const membersStr = t.members
                    .map((m) => `${m.fullName} ${m.participantId}`)
                    .join(" ")
                    .toLowerCase();
                  return `${t.teamName} ${t.collegeName} ${t.leaderId} ${membersStr} ${t.selectedEvents.join(" ")}`
                    .toLowerCase()
                    .includes(q);
                });

                if (teamsList.length === 0) {
                  return (
                    <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-8 text-center text-sm text-slate-400">
                      No teams match the current filter.
                    </div>
                  );
                }

                if (admin.role === "Coordinator") {
                  return (
                    <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/95 shadow-lg">
                      <div className="admin-scrollbar overflow-x-auto">
                        <table className="w-full min-w-[720px] border-collapse text-left text-xs">
                          <thead>
                            <tr className="border-b border-slate-800 bg-slate-950/90 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                              <th className="w-10 px-3 py-2.5 text-center">#</th>
                              <th className="px-3 py-2.5">Team Name</th>
                              <th className="px-3 py-2.5">Team Members</th>
                              <th className="px-3 py-2.5">College Name</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/80">
                            {teamsList.map((team, idx) => (
                              <tr key={team.id} className="transition hover:bg-slate-800/35">
                                <td className="px-3 py-2.5 text-center font-mono text-[11px] text-slate-500">
                                  {idx + 1}
                                </td>
                                <td className="px-3 py-2.5 font-semibold text-white">
                                  {team.teamName}
                                </td>
                                <td className="px-3 py-2.5">
                                  <div className="flex flex-wrap gap-1.5">
                                    {team.members.map((m) => (
                                      <span
                                        key={m.participantId}
                                        className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-950/80 px-2 py-0.5 text-[11px] text-slate-200"
                                      >
                                        <span className="font-medium">{m.fullName}</span>
                                        <span className="font-mono text-[10px] text-slate-400">
                                          ({m.participantId})
                                        </span>
                                        {m.role === "leader" ? (
                                          <Crown className="h-3 w-3 text-amber-300" />
                                        ) : null}
                                      </span>
                                    ))}
                                  </div>
                                </td>
                                <td className="max-w-[240px] truncate px-3 py-2.5 text-indigo-300">
                                  {team.collegeName}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/95 shadow-lg">
                    <div className="admin-scrollbar overflow-x-auto">
                      <table className="w-full min-w-[920px] border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-800 bg-slate-950/90 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                            <th className="w-10 px-3 py-2.5 text-center">#</th>
                            <th className="px-3 py-2.5">Team Name</th>
                            <th className="px-3 py-2.5">College</th>
                            <th className="px-3 py-2.5">Leader</th>
                            <th className="px-3 py-2.5 text-center">Members</th>
                            <th className="px-3 py-2.5">Team Events</th>
                            {isMasterAdmin ? (
                              <th className="px-3 py-2.5 text-right">Actions</th>
                            ) : null}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/80">
                          {teamsList.map((team, idx) => (
                            <tr key={team.id} className="transition hover:bg-slate-800/40">
                              <td className="px-3 py-2.5 text-center font-mono text-[11px] text-slate-500">
                                {idx + 1}
                              </td>
                              <td className="px-3 py-2.5 font-semibold text-white">
                                {team.teamName}
                              </td>
                                  <td className="max-w-[220px] truncate px-3 py-2.5 text-indigo-300">
                                    {team.collegeName}
                                  </td>
                                  <td className="px-3 py-2.5 font-mono text-[11px] text-slate-300">
                                    {team.leaderId}
                                  </td>
                                  <td className="px-3 py-2.5 text-center">
                                    <span className="rounded bg-sky-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-300">
                                      {team.members.length}
                                    </span>
                                  </td>
                                  <td className="px-3 py-2.5">
                                    {(() => {
                                      const teamOnlySlugs = team.selectedEvents.filter((slug) => {
                                        const ev = eventsData.find((e) => e.slug === slug);
                                        return Boolean(ev && ev.mode !== "solo");
                                      });
                                      return (
                                        <div className="flex max-w-[260px] flex-wrap gap-1">
                                          {teamOnlySlugs.length > 0 ? (
                                            teamOnlySlugs.map((slug) => {
                                              const ev = eventsData.find((e) => e.slug === slug);
                                              return (
                                                <span
                                                  key={slug}
                                                  className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300 ring-1 ring-emerald-500/30"
                                                >
                                                  {ev?.title ?? slug}
                                                </span>
                                              );
                                            })
                                          ) : (
                                            <span className="text-[11px] text-slate-500">None</span>
                                          )}
                                        </div>
                                      );
                                    })()}
                                  </td>
                                  {isMasterAdmin ? (
                                    <td
                                      className="px-3 py-2.5 text-right whitespace-nowrap"
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <div className="inline-flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => openTeamEditor(team)}
                                          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-indigo-500/40 bg-indigo-500/15 px-2.5 text-[11px] font-semibold text-indigo-200 hover:bg-indigo-500/25"
                                        >
                                          <Edit3 className="h-3 w-3" />
                                          <span>Manage</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleMasterDisbandTeam(team)}
                                          title="Disband Team"
                                          className="inline-flex h-7 cursor-pointer items-center rounded-md border border-rose-500/35 bg-rose-500/10 px-2 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </button>
                                      </div>
                                    </td>
                                  ) : null}
                                </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()
            ) : filteredParticipants.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/95 p-8 text-center text-sm text-slate-400">
                No participants match the current filter.
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/95 shadow-lg">
                <div className="admin-scrollbar overflow-x-auto">
                  <table className="w-full min-w-[700px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 bg-slate-950/90 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                        <th className="w-10 px-3 py-3 text-center">#</th>
                        <th className="px-3 py-3">TRACES ID</th>
                        <th className="px-3 py-3">Participant Name</th>
                        <th className="px-3 py-3">College Name</th>
                        {admin.role !== "Coordinator" ? (
                          <>
                            <th className="px-3 py-3">Mobile</th>
                            <th className="px-3 py-3">Selected Events</th>
                          </>
                        ) : null}
                        <th className="px-3 py-3">Status</th>
                        {admin.role !== "Coordinator" ? (
                          <th className="px-3 py-3 text-right">Actions</th>
                        ) : null}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {filteredParticipants.map((row, idx) => (
                        <tr key={row.participantId} className="transition hover:bg-slate-800/35">
                          <td className="px-3 py-2.5 text-center font-mono text-[11px] text-slate-500">
                            {idx + 1}
                          </td>
                          <td className="px-3 py-2.5 whitespace-nowrap">
                            <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-200">
                              {row.participantId}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 font-semibold text-white">
                            {row.fullName}
                          </td>
                          <td className="px-3 py-2.5">
                            <p className="max-w-[260px] truncate font-medium text-indigo-300">
                              {row.collegeName}
                            </p>
                            {(row.department || row.yearOfStudy) && (
                              <p className="text-[11px] text-slate-400">
                                {row.department}
                                {row.yearOfStudy ? ` · ${row.yearOfStudy}` : ""}
                              </p>
                            )}
                          </td>
                          {admin.role !== "Coordinator" ? (
                            <>
                              <td className="px-3 py-2.5 font-mono text-[11px] text-slate-300 whitespace-nowrap">
                                {row.maskedMobile}
                              </td>
                              <td className="px-3 py-2.5">
                                {(() => {
                                  const displayedSlugs =
                                    participantModeFilter === "solo"
                                      ? row.lockedSlugs.filter((s) => soloEventSlugSet.has(s))
                                      : row.lockedSlugs;
                                  return (
                                <div className="flex max-w-[280px] flex-wrap gap-1">
                                  {displayedSlugs.length > 0 ? (
                                    displayedSlugs.map((slug) => {
                                      const ev = eventsData.find((e) => e.slug === slug);
                                      const isSoloEv = ev?.mode === "solo";
                                      return (
                                        <button
                                          key={slug}
                                          type="button"
                                          onClick={() => {
                                            setSelectedSlug(slug);
                                            setTab("score");
                                          }}
                                          className="inline-flex cursor-pointer items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-300 ring-1 ring-emerald-500/30 hover:bg-emerald-500/25"
                                        >
                                          <span className="max-w-[120px] truncate">
                                            {ev?.title ?? slug}
                                          </span>
                                          <span
                                            className={`rounded px-1 text-[9px] font-bold uppercase ${
                                              isSoloEv
                                                ? "bg-sky-500/20 text-sky-300"
                                                : "bg-amber-500/20 text-amber-300"
                                            }`}
                                          >
                                            {isSoloEv ? "S" : "T"}
                                          </span>
                                        </button>
                                      );
                                    })
                                  ) : (
                                    <span className="text-[11px] text-slate-500">None</span>
                                  )}
                                </div>
                                  );
                                })()}
                              </td>
                            </>
                          ) : null}
                          <td className="px-3 py-2.5 whitespace-nowrap">
                            {row.isLocked ? (
                              <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
                                <Lock className="h-3 w-3" /> Locked
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300 ring-1 ring-amber-500/30">
                                Not Locked
                              </span>
                            )}
                          </td>
                          {admin.role !== "Coordinator" ? (
                            <td className="px-3 py-2.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openParticipantEditor(row)}
                                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-2.5 text-[11px] font-semibold text-indigo-200 transition hover:bg-indigo-500/25"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                  <span>{isMasterAdmin ? "View / Edit" : "View"}</span>
                                </button>
                                {isMasterAdmin ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDeleteParticipant({
                                        participantId: row.participantId,
                                        fullName: row.fullName,
                                        collegeName: row.collegeName,
                                        teamName: row.teamName,
                                      })
                                    }
                                    title={`Delete ${row.fullName} (${row.participantId})`}
                                    aria-label={`Delete ${row.fullName} (${row.participantId})`}
                                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-rose-500/35 bg-rose-500/10 text-rose-300 transition hover:bg-rose-500/25 hover:text-rose-200"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                ) : null}
                              </div>
                            </td>
                          ) : null}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        ) : tab === "score" ? (
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Event Picker Rail (hidden when Coordinator has only 1 assigned event) */}
            {!(admin.role === "Coordinator" && visibleEvents.length <= 1) ? (
            <>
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

              <div className="admin-scrollbar flex-1 space-y-3 overflow-y-auto pr-1">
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
            </>
            ) : null}

            {/* Right Scoring Workspace */}
            <section
              className={`flex flex-col gap-4 ${
                admin.role === "Coordinator" && visibleEvents.length <= 1
                  ? "lg:col-span-12"
                  : "rounded-2xl border border-slate-800 bg-slate-900/95 p-4 sm:p-6 lg:col-span-8"
              }`}
            >
              {admin.role !== "Coordinator" ? (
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

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isCoordinatorPublishedLocked}
                      onClick={handleAddRow}
                      hidden={activeEvent.slug === "connect-x"}
                      className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <Plus className="h-3.5 w-3.5 shrink-0" />
                      <span>Add Row</span>
                    </button>
                  </div>
                </div>
              ) : null}

              {isCoordinatorPublishedLocked ? (
                <div className="flex items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs font-medium text-amber-200">
                  <Lock className="h-4 w-4 shrink-0 text-amber-300" />
                  <span>
                    Published &amp; Locked: Scores for {activeEvent.title} have been published. Coordinators cannot edit or unpublish published scores — contact Master Admin for changes.
                  </span>
                </div>
              ) : null}

              {statusNotice ? (
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-300">
                  {statusNotice}
                </div>
              ) : null}

              {/* Excel-like Jury Entry Data Table or Focus List/Rubric View */}
              {focusMode ? (
                (() => {
                  const focusRows = draftEntries.filter(
                    (r) => r.teamName.trim() || draftEntries.length === 1
                  );
                  const absentTotal = focusRows.filter((r) => r.absent).length;
                  const presentTotal = focusRows.length - absentTotal;
                  const selectedIdx = focusedEntryId
                    ? focusRows.findIndex((r) => r.id === focusedEntryId)
                    : -1;
                  const selectedRow = selectedIdx >= 0 ? focusRows[selectedIdx] : null;
                  const totalLabel = isThinkLikeEleven
                    ? tleRound === 2
                      ? "Cumulative Total"
                      : "Round 1 Total"
                    : isTamil50Event
                      ? "Total (50)"
                      : isTamilodu
                        ? "Total (70)"
                        : isSymmetry
                          ? "Total (16)"
                          : isFacePainting || isTarang || isGroovex || isDynamix || isUnvoiced || isOneManShow || isTaletrix
                            ? "Total (100)"
                            : isThreePicStory
                              ? "Total (12)"
                              : "Total Pts";

                  if (!selectedRow) {
                    return (
                      <div className="overflow-hidden rounded-xl border border-slate-700/80 bg-slate-950/95 text-slate-100 shadow-inner">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900/95 px-4 py-3 sm:px-5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-extrabold tracking-wide text-amber-200 sm:text-sm">
                              {admin.name}
                            </span>
                            <span className="text-slate-600">|</span>
                            <span className="text-sm font-extrabold tracking-wide text-white uppercase">
                              {activeEvent.title}
                            </span>
                            <span className="rounded border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-bold text-indigo-300">
                              Day {activeEvent.day} · {formatTimeRange(activeEvent)}
                            </span>
                            <span
                              className={`rounded border px-2 py-0.5 text-[10.5px] font-bold uppercase ${
                                activeEvent.mode === "solo"
                                  ? "border-sky-500/40 bg-sky-500/15 text-sky-300"
                                  : "border-amber-500/40 bg-amber-500/15 text-amber-300"
                              }`}
                            >
                              {activeEvent.mode === "solo" ? "Solo Event" : "Team Event"}
                            </span>
                            {activeEvent.mode !== "solo" ? (
                              <span className="rounded border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10.5px] font-bold text-emerald-300">
                                Team Size:{" "}
                                {activeEvent.teamSize.min === activeEvent.teamSize.max
                                  ? activeEvent.teamSize.min
                                  : `${activeEvent.teamSize.min}–${activeEvent.teamSize.max}`}
                              </span>
                            ) : null}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                            <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-emerald-300">
                              {activeEvent.mode === "solo" ? "Participants" : "Teams"}: {focusRows.length}
                            </span>
                            {absentTotal > 0 ? (
                              <span className="rounded-full border border-rose-500/40 bg-rose-500/15 px-3 py-1 text-rose-300">
                                Present: {presentTotal} · Absent: {absentTotal}
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <div className="divide-y divide-slate-800/80">
                          {focusRows.length === 0 ? (
                            <p className="px-5 py-10 text-center text-sm text-slate-400">
                              No {activeEvent.mode === "solo" ? "participants" : "teams"} registered for this event yet.
                            </p>
                          ) : (
                            focusRows.map((row, idx) => {
                              const rank = liveRankMap.get(row.id) ?? null;
                              return (
                                <div
                                  key={row.id}
                                  className={`flex items-center gap-3 px-4 py-3.5 transition hover:bg-slate-900/80 sm:px-5 ${
                                    row.absent ? "bg-rose-950/10 opacity-65" : ""
                                  }`}
                                >
                                  <span className="w-8 shrink-0 font-mono text-xs font-bold text-indigo-300">
                                    #{String(idx + 1).padStart(2, "0")}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={isCoordinatorPublishedLocked}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      updateEntry(row.id, "absent", !row.absent);
                                    }}
                                    aria-pressed={!row.absent}
                                    title={row.absent ? "Absent — click to mark Present" : "Present — click to mark Absent"}
                                    className={`inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border transition disabled:cursor-not-allowed disabled:opacity-45 ${
                                      row.absent
                                        ? "border-rose-500/45 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
                                        : "border-emerald-500/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                                    }`}
                                  >
                                    {row.absent ? (
                                      <X className="h-4 w-4 stroke-[2.5]" />
                                    ) : (
                                      <Check className="h-4 w-4 stroke-[2.5]" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setFocusedEntryId(row.id)}
                                    className="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-3 text-left"
                                  >
                                    <div className="min-w-0">
                                      <p className="truncate text-sm font-bold text-white sm:text-base">
                                        {row.teamName || (activeEvent.mode === "solo" ? "Unnamed Participant" : "Unnamed Team")}
                                      </p>
                                      {row.collegeName ? (
                                        <p className="truncate text-xs text-slate-400">
                                          {row.collegeName}
                                        </p>
                                      ) : null}
                                    </div>
                                    <div className="flex shrink-0 items-center gap-2.5">
                                      {row.absent ? (
                                        <span className="rounded border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[11px] font-bold text-rose-300 uppercase">
                                          Absent
                                        </span>
                                      ) : (
                                        <span className="font-mono text-sm font-bold text-amber-300 tabular-nums">
                                          {row.score}
                                        </span>
                                      )}
                                      {rank ? (
                                        <span className="rounded border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10.5px] font-bold text-emerald-300">
                                          #{rank}
                                        </span>
                                      ) : null}
                                      {row.locked ? (
                                        <Lock className="h-3.5 w-3.5 text-emerald-400" />
                                      ) : null}
                                      <ChevronRight className="h-4 w-4 text-slate-500" />
                                    </div>
                                  </button>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    );
                  }

                  const rubrics = normalizeRubrics(selectedRow.rubrics, rubricCount);
                  const autoRank = liveRankMap.get(selectedRow.id) ?? null;
                  const inputsDisabled =
                    isCoordinatorPublishedLocked ||
                    Boolean(selectedRow.locked) ||
                    Boolean(selectedRow.absent);

                  return (
                    <div className="overflow-hidden rounded-xl border border-slate-700/80 bg-slate-950/95 text-slate-100 shadow-inner">
                      {/* Top navigation bar for single selected team */}
                      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-800 bg-slate-900/95 px-4 py-3 sm:px-5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              void flushFocusAutoSave();
                              setFocusedEntryId(null);
                            }}
                            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                          >
                            <ChevronLeft className="h-4 w-4" />
                            <span>Back to List</span>
                          </button>
                          <span className="font-mono text-xs font-semibold text-slate-400">
                            {selectedIdx + 1} / {focusRows.length}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {isWallPainting ? (
                            <div className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-950 p-0.5">
                              {([1, 2] as const).map((r) => (
                                <button
                                  key={r}
                                  type="button"
                                  onClick={() => setWallPaintingRound(r)}
                                  className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                                    wallPaintingRound === r
                                      ? "bg-indigo-600 text-white"
                                      : "text-slate-400 hover:text-slate-200"
                                  }`}
                                >
                                  R{r}
                                </button>
                              ))}
                            </div>
                          ) : null}
                          {isThinkLikeEleven ? (
                            <div className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-950 p-0.5">
                              {([1, 2] as const).map((r) => (
                                <button
                                  key={r}
                                  type="button"
                                  onClick={() => setTleRound(r)}
                                  className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                                    tleRound === r
                                      ? "bg-indigo-600 text-white"
                                      : "text-slate-400 hover:text-slate-200"
                                  }`}
                                >
                                  R{r}
                                </button>
                              ))}
                            </div>
                          ) : null}
                          <button
                            type="button"
                            disabled={selectedIdx <= 0}
                            onClick={() => {
                              void flushFocusAutoSave();
                              setFocusedEntryId(focusRows[selectedIdx - 1]?.id ?? null);
                            }}
                            aria-label="Previous team"
                            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-3 text-xs font-semibold text-white transition hover:border-sky-400/60 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <ChevronLeft className="h-3.5 w-3.5" />
                            <span>Previous</span>
                          </button>
                          <button
                            type="button"
                            disabled={selectedIdx >= focusRows.length - 1}
                            onClick={() => {
                              void flushFocusAutoSave();
                              setFocusedEntryId(focusRows[selectedIdx + 1]?.id ?? null);
                            }}
                            aria-label="Next team"
                            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-3 text-xs font-semibold text-white transition hover:border-sky-400/60 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <span>Next</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Selected team heading + attendance toggle */}
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 px-5 py-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-indigo-500/40 bg-indigo-500/15 font-mono text-sm font-bold text-indigo-300">
                            #{String(selectedIdx + 1).padStart(2, "0")}
                          </span>
                          <div className="min-w-0">
                            <h3 className="truncate text-lg font-extrabold text-white sm:text-xl">
                              {selectedRow.teamName || "Unnamed"}
                            </h3>
                            <p className="truncate text-xs text-slate-400">
                              {selectedRow.collegeName || activeEvent.title}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isCoordinatorPublishedLocked}
                          onClick={() => updateEntry(selectedRow.id, "absent", !selectedRow.absent)}
                          aria-pressed={!selectedRow.absent}
                          className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border px-3.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-45 ${
                            selectedRow.absent
                              ? "border-rose-500/45 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
                              : "border-emerald-500/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                          }`}
                        >
                          {selectedRow.absent ? (
                            <>
                              <X className="h-4 w-4 stroke-[2.5]" />
                              <span>Absent</span>
                            </>
                          ) : (
                            <>
                              <Check className="h-4 w-4 stroke-[2.5]" />
                              <span>Present</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Event-specific rubrics for the selected team */}
                      <div className="space-y-5 p-5">
                        {activeEvent.slug === "connect-x" ? (
                          <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-sm">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-slate-300">Current XP Balance</span>
                              <span className="font-mono text-2xl font-extrabold text-emerald-300 tabular-nums">
                                {selectedRow.score} XP
                              </span>
                            </div>
                            <p className="text-xs text-slate-400">
                              Attempts recorded: {selectedRow.attempts?.length ?? 0}. Use{" "}
                              <strong className="text-slate-200">Full Table</strong> in the header to record new auction bids.
                            </p>
                          </div>
                        ) : isEscapeRoom ? (
                          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            {[
                              { label: "Clues Cleared", rIdx: 0 },
                              { label: "Hints Used", rIdx: 1 },
                              { label: "Time Taken (min)", rIdx: 2 },
                              { label: "Penalty Time (min)", rIdx: 3 },
                            ].map((item) => (
                              <label
                                key={item.label}
                                className="flex flex-col gap-1.5 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5"
                              >
                                <span className="text-xs font-bold tracking-wide text-sky-300 uppercase">
                                  {item.label}
                                </span>
                                <input
                                  type="number"
                                  min={0}
                                  disabled={inputsDisabled}
                                  value={rubrics[item.rIdx] || ""}
                                  placeholder="0"
                                  onChange={(e) => updateRubric(selectedRow.id, item.rIdx, e.target.value)}
                                  className="h-11 rounded-lg border border-slate-700 bg-slate-950 px-3 text-center font-mono text-lg font-bold text-white focus:border-sky-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                                />
                              </label>
                            ))}
                          </div>
                        ) : isWordRush ? (
                          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            {["Stn 1", "Stn 2", "Stn 3", "Stn 4", "Stn 5", "Time Taken", "Penalty Time"].map((label, rIdx) => (
                              <label
                                key={label}
                                className="flex flex-col gap-1.5 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5"
                              >
                                <span className="text-xs font-bold tracking-wide text-sky-300 uppercase">
                                  {label}
                                </span>
                                <input
                                  type="number"
                                  min={0}
                                  disabled={inputsDisabled}
                                  value={rubrics[rIdx] || ""}
                                  placeholder="0"
                                  onChange={(e) => updateRubric(selectedRow.id, rIdx, e.target.value)}
                                  className="h-11 rounded-lg border border-slate-700 bg-slate-950 px-3 text-center font-mono text-lg font-bold text-white focus:border-sky-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                                />
                              </label>
                            ))}
                          </div>
                        ) : isThinkLikeEleven && tleRound === 2 ? (
                          <div className="grid gap-3 sm:grid-cols-3">
                            {[5, 6, 7].map((tIdx, turnNum) => (
                              <label
                                key={tIdx}
                                className="flex flex-col gap-1.5 rounded-xl border border-slate-800 bg-slate-900/70 p-3.5"
                              >
                                <span className="text-xs font-bold tracking-wide text-indigo-300 uppercase">
                                  Turn {turnNum + 1} Result
                                </span>
                                <select
                                  disabled={inputsDisabled}
                                  value={Number(rubrics[tIdx]) || 0}
                                  onChange={(e) => updateRubric(selectedRow.id, tIdx, e.target.value)}
                                  className="h-11 rounded-lg border border-slate-700 bg-slate-950 px-3 text-sm font-semibold text-white focus:border-indigo-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  <option value={0}>— Not played —</option>
                                  <option value={1}>SAFE · Correct (+5)</option>
                                  <option value={2}>SAFE · Incorrect (0)</option>
                                  <option value={3}>RISK · Correct (+10)</option>
                                  <option value={4}>RISK · Incorrect (-5)</option>
                                  <option value={5}>DANGER · Correct (+20)</option>
                                  <option value={6}>DANGER · Incorrect (-10)</option>
                                </select>
                              </label>
                            ))}
                          </div>
                        ) : (
                          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            {activeRubrics.map((col, idx) => {
                              const rIdx = isWallPainting
                                ? (wallPaintingRound === 1
                                    ? WALL_PAINTING_R1_RUBRICS
                                    : WALL_PAINTING_R2_RUBRICS)[idx]?.rIdx ?? idx
                                : idx;
                              return (
                                <label
                                  key={col.label}
                                  className="flex flex-col justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-4"
                                >
                                  <span className="text-xs font-bold leading-snug tracking-wide text-sky-300 uppercase">
                                    {col.label}
                                  </span>
                                  <input
                                    type="number"
                                    min={0}
                                    max={col.max}
                                    disabled={inputsDisabled}
                                    value={rubrics[rIdx] || ""}
                                    placeholder="0"
                                    onChange={(e) => updateRubric(selectedRow.id, rIdx, e.target.value)}
                                    className="h-12 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 text-center font-mono text-xl font-bold text-white focus:border-sky-400 focus:ring-1 focus:ring-sky-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                                  />
                                </label>
                              );
                            })}
                          </div>
                        )}

                        {isInstrumentals || isEscapeRoom || isWordRush || (isThinkLikeEleven && tleRound === 1) || (isThinkLikeEleven && tleRound === 2) || isUnvoiced || isOneManShow || isTaletrix ? (
                          <label className="flex flex-col gap-1.5">
                            <span className="text-xs font-semibold text-slate-400 uppercase">
                              {isInstrumentals ? "Instrument(s) Name" : "Remarks"}
                            </span>
                            <input
                              type="text"
                              disabled={inputsDisabled}
                              value={selectedRow.remarks ?? ""}
                              placeholder={isInstrumentals ? "e.g. Violin, Flute" : "Optional judge remarks"}
                              onChange={(e) => updateEntry(selectedRow.id, "remarks", e.target.value)}
                              className="h-10 rounded-lg border border-slate-700 bg-slate-900 px-3 text-sm text-white placeholder:text-slate-600 focus:border-indigo-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                            />
                          </label>
                        ) : null}

                        {/* Summary & Actions Footer */}
                        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-5 py-4">
                          <div className="flex flex-wrap items-center gap-4">
                            <div>
                              <p className="text-[10.5px] font-bold tracking-wider text-amber-300/90 uppercase">
                                {totalLabel}
                              </p>
                              <p className="font-mono text-3xl font-extrabold text-amber-300 tabular-nums">
                                {selectedRow.score}
                              </p>
                            </div>
                            <span
                              className={`rounded-md border px-2.5 py-1 text-xs font-bold ${
                                selectedRow.absent
                                  ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                                  : autoRank === 1
                                    ? "border-amber-500/40 bg-amber-500/20 text-amber-200"
                                    : autoRank === 2
                                      ? "border-slate-400/40 bg-slate-400/20 text-slate-100"
                                      : autoRank === 3
                                        ? "border-orange-400/40 bg-orange-500/20 text-orange-200"
                                        : "border-slate-700 bg-slate-900 text-slate-400"
                              }`}
                            >
                              {selectedRow.absent
                                ? "Absent"
                                : autoRank === 1
                                  ? "1st (+30)"
                                  : autoRank === 2
                                    ? "2nd (+20)"
                                    : autoRank === 3
                                      ? "3rd (+10)"
                                      : "Unranked"}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            {autoSaveState === "saving" ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/40 bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-300">
                                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                                Saving…
                              </span>
                            ) : autoSaveState === "error" ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-300">
                                <AlertTriangle className="h-3.5 w-3.5" />
                                Save failed
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                {autoSaveState === "saved" ? "Saved to DB" : "Auto-save on"}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()
              ) : activeEvent.slug === "connect-x" ? (
                <ConnectXPanel teams={draftEntries} change={next => { setStatusNotice(null); setDraftEntries(next); }}
                  dirty={draftEdited.current}
                  locked={isCoordinatorPublishedLocked} published={!!activeSheet?.published}
                  save={persistCurrentEvent} add={handleAddRow} />
              ) : (() => {
                const q = tableSearch.trim().toLowerCase();
                // Compute Top 10 & sudden-death tie status for Think Like Eleven Round 1
                const tleQualifyMap = new Map<string, "qualified" | "tie" | "not">();
                if (isThinkLikeEleven) {
                  const scored = draftEntries
                    .filter((r) => !r.absent && r.teamName.trim())
                    .map((r) => ({
                      id: r.id,
                      r1: calcThinkLikeElevenR1Total(normalizeRubrics(r.rubrics, 9)),
                      override: r.escapeStatus ?? "",
                    }))
                    .sort((a, b) => b.r1 - a.r1);
                  const cutoff = scored.length >= 10 ? scored[9].r1 : -1;
                  const countAbove = cutoff > 0 ? scored.filter((s) => s.r1 > cutoff).length : 0;
                  const countAtCutoff = cutoff > 0 ? scored.filter((s) => s.r1 === cutoff).length : 0;
                  const hasTieAt10 = cutoff > 0 && countAbove + countAtCutoff > 10;
                  scored.forEach((s, i) => {
                    if (s.override === "Qualified") {
                      tleQualifyMap.set(s.id, "qualified");
                    } else if (s.override === "Not Qualified") {
                      tleQualifyMap.set(s.id, "not");
                    } else if (s.r1 <= 0) {
                      tleQualifyMap.set(s.id, "not");
                    } else if (hasTieAt10 && s.r1 === cutoff) {
                      tleQualifyMap.set(s.id, "tie");
                    } else if (i < 10) {
                      tleQualifyMap.set(s.id, "qualified");
                    } else {
                      tleQualifyMap.set(s.id, "not");
                    }
                  });
                }
                const presentRows = draftEntries;
                const absentCount = draftEntries.filter((r) => r.absent).length;
                const baseRows =
                  isWallPainting && wallPaintingRound === 2
                    ? presentRows.filter((r) => {
                        const wpRubrics = normalizeRubrics(r.rubrics, 9);
                        return sumRubrics(wpRubrics.slice(0, 4)) > WALL_PAINTING_R1_QUALIFY_MIN;
                      })
                    : isThinkLikeEleven && tleRound === 2
                      ? presentRows.filter((r) => tleQualifyMap.get(r.id) === "qualified")
                      : presentRows;
                const visibleRows = q
                  ? baseRows.filter(
                      (r) =>
                        r.teamName.toLowerCase().includes(q) ||
                        r.collegeName.toLowerCase().includes(q)
                    )
                  : baseRows;
                return (
                  <div className="overflow-hidden rounded-xl border border-slate-700/80 bg-slate-950/90 text-slate-100 shadow-inner">
                    {/* Top Data-Table Toolbar */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-800 bg-slate-900/95 px-4 py-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-extrabold tracking-wide text-amber-200">
                          {admin.name}
                        </span>
                        <span className="text-slate-600">|</span>
                        {admin.role === "Coordinator" ? (
                          <span className="inline-flex flex-wrap items-center gap-1.5 rounded border border-indigo-500/35 bg-indigo-500/15 px-2 py-0.5 text-[11px] font-semibold text-indigo-200">
                            <span className="font-bold text-white uppercase">
                              {activeEvent.title}
                            </span>
                            <span className="text-slate-400">·</span>
                            <span>Day {activeEvent.day}</span>
                            <span className="text-slate-400">·</span>
                            <span className="text-sky-300">{formatTimeRange(activeEvent)}</span>
                            <span
                              className={`rounded px-1.5 py-0 text-[9.5px] font-bold uppercase ${
                                activeEvent.mode === "solo"
                                  ? "bg-sky-500/20 text-sky-300"
                                  : "bg-amber-500/20 text-amber-300"
                              }`}
                            >
                              {activeEvent.mode === "solo" ? "Solo Event" : "Team Event"}
                            </span>
                            {activeEvent.mode !== "solo" ? (
                              <span className="rounded bg-emerald-500/20 px-1.5 py-0 text-[9.5px] font-bold text-emerald-300">
                                Team Size:{" "}
                                {activeEvent.teamSize.min === activeEvent.teamSize.max
                                  ? activeEvent.teamSize.min
                                  : `${activeEvent.teamSize.min}–${activeEvent.teamSize.max}`}
                              </span>
                            ) : null}
                          </span>
                        ) : (
                          <>
                            <span className="text-xs font-extrabold tracking-wide text-white uppercase">
                              {activeEvent.title}
                            </span>
                            <span
                              className={`rounded border px-2 py-0.5 text-[10.5px] font-bold uppercase ${
                                activeEvent.mode === "solo"
                                  ? "border-sky-500/40 bg-sky-500/15 text-sky-300"
                                  : "border-amber-500/40 bg-amber-500/15 text-amber-300"
                              }`}
                            >
                              {activeEvent.mode === "solo" ? "Solo Event" : "Team Event"}
                            </span>
                            {activeEvent.mode !== "solo" ? (
                              <span className="rounded border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10.5px] font-bold text-emerald-300">
                                Team Size:{" "}
                                {activeEvent.teamSize.min === activeEvent.teamSize.max
                                  ? activeEvent.teamSize.min
                                  : `${activeEvent.teamSize.min}–${activeEvent.teamSize.max}`}
                              </span>
                            ) : null}
                          </>
                        )}
                        <span className="rounded border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-bold text-indigo-300">
                          {absentCount > 0
                            ? `Present: ${visibleRows.filter((r) => !r.absent).length} · Absent: ${absentCount}`
                            : `Total Records: ${visibleRows.length}`}
                        </span>
                        {isWallPainting ? (
                          <div
                            role="group"
                            aria-label="Wall Painting round selector"
                            className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-950 p-0.5"
                          >
                            {([1, 2] as const).map((r) => (
                              <button
                                key={r}
                                type="button"
                                onClick={() => setWallPaintingRound(r)}
                                className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                                  wallPaintingRound === r
                                    ? "bg-indigo-600 text-white shadow-sm"
                                    : "text-slate-400 hover:text-slate-200"
                                }`}
                              >
                                Round {r}
                              </button>
                            ))}
                          </div>
                        ) : null}
                        {isThinkLikeEleven ? (
                          <div
                            role="group"
                            aria-label="Think Like Eleven round selector"
                            className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-950 p-0.5"
                          >
                            {([1, 2] as const).map((r) => (
                              <button
                                key={r}
                                type="button"
                                onClick={() => setTleRound(r)}
                                className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                                  tleRound === r
                                    ? "bg-indigo-600 text-white shadow-sm"
                                    : "text-slate-400 hover:text-slate-200"
                                }`}
                              >
                                Round {r}
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="relative">
                          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            value={tableSearch}
                            onChange={(e) => setTableSearch(e.target.value)}
                            placeholder="Search..."
                            aria-label="Search jury table"
                            className="h-7 w-40 rounded-full border border-slate-700 bg-slate-950 pr-3 pl-8 text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none sm:w-52"
                          />
                        </div>
                        {admin.role !== "Coordinator" ? (
                          <button
                            type="button"
                            disabled={isCoordinatorPublishedLocked}
                            onClick={handleSyncLockedPerformers}
                            title="Refresh / Sync Locked Performers"
                            aria-label="Refresh locked performers"
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-slate-700 bg-slate-950 text-slate-300 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={handleDownloadScoringCsv}
                          title="Export CSV"
                          aria-label="Export scoring CSV"
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-slate-700 bg-slate-950 text-sky-300 transition hover:bg-sky-500/15"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                        {admin.role === "Coordinator" ? (
                          <>
                            <button
                              type="button"
                              disabled={isCoordinatorPublishedLocked}
                              onClick={() => persistCurrentEvent(true)}
                              className="inline-flex h-7 cursor-pointer items-center justify-center gap-1 rounded-md bg-emerald-600 px-2.5 text-[11px] font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              <Send className="h-3 w-3" />
                              <span>
                                {isCoordinatorPublishedLocked
                                  ? "Published & Locked"
                                  : "Publish Results"}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onNavigatePage("results")}
                              className="inline-flex h-7 cursor-pointer items-center justify-center gap-1 rounded-md border border-slate-700 bg-slate-800 px-2.5 text-[11px] font-semibold text-slate-200 transition hover:bg-slate-700"
                            >
                              <Trophy className="h-3 w-3 text-amber-400" />
                              <span>View Leaderboard</span>
                            </button>
                          </>
                        ) : null}
                        {admin.role !== "Coordinator" ? (
                          <button
                            type="button"
                            disabled={isCoordinatorPublishedLocked}
                            onClick={() => {
                              requestConfirmation({
                                title: "Clear All Draft Rows",
                                message: `Clear all draft rows for ${activeEvent.title}? This resets all entered rubric scores and removes the saved draft.`,
                                confirmLabel: "Clear All",
                                tone: "rose",
                                onConfirm: async () => {
                                  if (store[activeEvent.slug]) {
                                    const nextStore: ScoreStoreMap = { ...store };
                                    delete nextStore[activeEvent.slug];
                                    if (!(await commitScores(nextStore))) return;
                                    void recordAuditLog({
                                      actorName: admin.name,
                                      actorRole: admin.role,
                                      action: "SCORES_CLEARED",
                                      category: "scoring",
                                      targetLabel: activeEvent.title,
                                      details: `${admin.name} cleared all draft rows for ${activeEvent.title}.`,
                                      metadata: { eventSlug: activeEvent.slug },
                                    });
                                  }
                                  setDraftEntries([createBlankEntry()]);
                                  setTableSearch("");
                                  setShowPreview(false);
                                  setStatusNotice(`Cleared all draft rows for ${activeEvent.title}.`);
                                },
                              });
                            }}
                            title="Clear All Draft Rows"
                            aria-label="Clear all draft rows"
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-slate-700 bg-slate-950 text-rose-400 transition hover:bg-rose-500/15 disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                      </div>
                    </div>

                    <div className="admin-scrollbar max-h-[480px] overflow-auto">
                      <table className="w-full min-w-[1100px] border-collapse text-left text-xs">
                        <thead className="sticky top-0 z-10 bg-slate-900">
                          <tr className="border-b border-slate-700 text-[11px] font-bold tracking-wider text-slate-300 uppercase">
                            <th className="w-16 border-r border-slate-800 px-3 py-2.5 text-center whitespace-nowrap">
                              Index
                            </th>
                            <th
                              className="w-16 border-r border-slate-800 px-2 py-2.5 text-center whitespace-nowrap"
                              title="Tick for Present, untick for Absent"
                            >
                              Attend
                            </th>
                            <th className="min-w-[180px] border-r border-slate-800 px-3 py-2.5">
                              {activeEvent.mode === "solo" ? "Participant Name" : "Team Name"}
                            </th>
                            <th className="min-w-[170px] border-r border-slate-800 px-3 py-2.5">
                              College
                            </th>
                            {isTamil50Event ? (
                              <th className="min-w-[120px] border-r border-slate-800 px-3 py-2.5 text-center">
                                Year / Dept
                              </th>
                            ) : null}
                            {activeEvent.mode !== "solo" ? (
                              <th className="w-24 border-r border-slate-800 px-3 py-2.5 text-center">
                                Members
                              </th>
                            ) : null}
                            {isEscapeRoom ? (
                              <>
                                <th className="w-24 border-r border-slate-800 bg-slate-900 px-2 py-2.5 text-center text-[10.5px] font-bold text-sky-300">
                                  Clues Cleared
                                </th>
                                <th className="w-24 border-r border-slate-800 bg-slate-900 px-2 py-2.5 text-center text-[10.5px] font-bold text-sky-300">
                                  Hints Used
                                </th>
                                <th className="w-24 border-r border-slate-800 bg-slate-900 px-2 py-2.5 text-center text-[10.5px] font-bold text-sky-300">
                                  Time Taken
                                </th>
                                <th className="w-24 border-r border-slate-800 bg-slate-900 px-2 py-2.5 text-center text-[10.5px] font-bold text-sky-300">
                                  Penalty Time
                                </th>
                                <th className="w-24 border-r border-slate-800 bg-amber-500/10 px-2.5 py-2.5 text-center font-bold text-amber-300">
                                  Final Time
                                </th>
                                <th className="w-28 border-r border-slate-800 px-2 py-2.5 text-center">
                                  Status
                                </th>
                                <th className="w-24 border-r border-slate-800 px-2.5 py-2.5 text-center">
                                  Rank
                                </th>
                                <th className="min-w-[140px] border-r border-slate-800 px-2.5 py-2.5 text-center">
                                  Remarks
                                </th>
                              </>
                            ) : isWordRush ? (
                              <>
                                {["Stn 1", "Stn 2", "Stn 3", "Stn 4", "Stn 5"].map((lbl) => (
                                  <th
                                    key={lbl}
                                    className="w-16 border-r border-slate-800 bg-slate-900 px-2 py-2.5 text-center text-[10.5px] font-bold text-sky-300"
                                  >
                                    {lbl}
                                  </th>
                                ))}
                                <th className="w-24 border-r border-slate-800 bg-slate-900 px-2 py-2.5 text-center text-[10.5px] font-bold text-sky-300">
                                  Time Taken
                                </th>
                                <th className="w-24 border-r border-slate-800 bg-slate-900 px-2 py-2.5 text-center text-[10.5px] font-bold text-sky-300">
                                  Penalty Time
                                </th>
                                <th className="w-24 border-r border-slate-800 bg-amber-500/10 px-2.5 py-2.5 text-center font-bold text-amber-300">
                                  Final Time
                                </th>
                                <th className="w-28 border-r border-slate-800 px-2 py-2.5 text-center">
                                  Status
                                </th>
                                <th className="w-24 border-r border-slate-800 px-2.5 py-2.5 text-center">
                                  Rank
                                </th>
                                <th className="min-w-[140px] border-r border-slate-800 px-2.5 py-2.5 text-center">
                                  Remarks
                                </th>
                              </>
                            ) : isThinkLikeEleven && tleRound === 2 ? (
                              <>
                                <th className="w-24 border-r border-slate-800 bg-sky-500/10 px-2 py-2.5 text-center text-[10.5px] font-bold text-sky-300">
                                  Round 1 Carry
                                </th>
                                {[1, 2, 3].map((t) => (
                                  <Fragment key={t}>
                                    <th className="min-w-[138px] border-r border-slate-800 bg-slate-900 px-2 py-2.5 text-center text-[10.5px] font-bold text-indigo-300">
                                      Turn {t} Level
                                    </th>
                                    <th className="w-20 border-r border-slate-800 bg-slate-900 px-2 py-2.5 text-center text-[10.5px] font-bold text-sky-300">
                                      Turn {t} Score
                                    </th>
                                  </Fragment>
                                ))}
                                <th className="w-24 border-r border-slate-800 bg-indigo-500/10 px-2 py-2.5 text-center font-bold text-indigo-300">
                                  Round 2 Total
                                </th>
                                <th className="w-28 border-r border-slate-800 bg-amber-500/10 px-2.5 py-2.5 text-center font-bold text-amber-300">
                                  Cumulative Total
                                </th>
                                <th className="w-24 border-r border-slate-800 px-2.5 py-2.5 text-center">
                                  Rank
                                </th>
                                <th className="min-w-[140px] border-r border-slate-800 px-2.5 py-2.5 text-center">
                                  Remarks
                                </th>
                              </>
                            ) : (
                              <>
                                {isInstrumentals ? (
                                  <th className="min-w-[140px] border-r border-slate-800 bg-slate-900 px-2.5 py-2.5 text-center text-[10.5px] font-bold text-sky-300">
                                    Instrument(s) Name
                                  </th>
                                ) : null}
                                {activeRubrics.map((col) => (
                                  <th
                                    key={col.label}
                                    className="min-w-[96px] border-r border-slate-800 bg-slate-900 px-2 py-2.5 text-center text-[10.5px] font-bold text-sky-300"
                                  >
                                    {col.label}
                                  </th>
                                ))}
                                <th className="w-24 border-r border-slate-800 bg-amber-500/10 px-2.5 py-2.5 text-center font-bold text-amber-300">
                                  {isThinkLikeEleven
                                    ? "Round 1 Total"
                                    : isTamil50Event
                                      ? "Total (50)"
                                      : isTamilodu
                                        ? "Total (70)"
                                        : isSymmetry
                                          ? "Total (16)"
                                          : isFacePainting || isTarang || isGroovex || isDynamix || isUnvoiced || isOneManShow || isTaletrix
                                            ? "Total (100)"
                                            : isThreePicStory
                                              ? "Total (12)"
                                              : "Total Pts"}
                                </th>
                                <th className="w-32 border-r border-slate-800 px-2.5 py-2.5 text-center">
                                  {isThinkLikeEleven && tleRound === 1
                                    ? "Status (Qualified / Not)"
                                    : isTamil50Event || isTamilodu || isSymmetry || isFacePainting || isTarang || isGroovex || isDynamix || isUnvoiced || isOneManShow || isTaletrix || isThreePicStory || isThinkLikeEleven
                                      ? "Rank"
                                      : "Position"}
                                </th>
                                {(isThinkLikeEleven && tleRound === 1) || isUnvoiced || isOneManShow || isTaletrix ? (
                                  <th className="min-w-[140px] border-r border-slate-800 px-2.5 py-2.5 text-center">
                                    Remarks
                                  </th>
                                ) : null}
                              </>
                            )}
                            <th className="w-20 px-2 py-2.5 text-center">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800 bg-slate-950/80">
                          {visibleRows.map((row, idx) => {
                            const cleanName = row.teamName.trim().toLowerCase();
                            const matchedTeam = activeEvent.mode !== "solo" && allTeams.find(
                              (t) => t.teamName.trim().toLowerCase() === cleanName
                            );
                            const matchedPerformer = lockedPerformers.find(
                              (lp) =>
                                lp.teamName.trim().toLowerCase() === cleanName ||
                                (lp.participantNames[0] &&
                                  `${lp.participantNames[0]} (${lp.participantIds[0]})`.toLowerCase() ===
                                    cleanName)
                            );
                            const rowMembers: Array<{
                              participantId: string;
                              name: string;
                              role: "leader" | "member";
                              collegeName: string;
                              department: string;
                              yearOfStudy: string;
                              mobile: string;
                            }> = matchedTeam
                              ? eventMembers(matchedTeam, activeEvent.slug)
                                  .sort((a, b) =>
                                    a.role === "leader" ? -1 : b.role === "leader" ? 1 : 0
                                  )
                                  .map((m) => {
                                    const pid = m.participantId.trim().toUpperCase();
                                    const info = participantById.get(pid);
                                    return {
                                      participantId: pid,
                                      name: m.fullName,
                                      role: m.role === "leader" ? "leader" : "member",
                                      collegeName: info?.collegeName ?? matchedTeam.collegeName,
                                      department: info?.department ?? m.department ?? "",
                                      yearOfStudy: info?.yearOfStudy ?? m.yearOfStudy ?? "",
                                      mobile: info?.maskedMobile ?? "",
                                    };
                                  })
                              : (matchedPerformer?.members ?? []).map((m, idx) => {
                                  const pid = m.participantId.trim().toUpperCase();
                                  const info = participantById.get(pid);
                                  return {
                                    participantId: pid,
                                    name: m.fullName,
                                    role: idx === 0 ? "leader" : "member",
                                    collegeName: info?.collegeName ?? m.collegeName,
                                    department: info?.department ?? "",
                                    yearOfStudy: info?.yearOfStudy ?? "",
                                    mobile: info?.maskedMobile ?? "",
                                  };
                                });
                            const isExpanded = expandedScoreEntryId === row.id;
                            const autoRank = liveRankMap.get(row.id) ?? null;
                            const rubrics = normalizeRubrics(row.rubrics, rubricCount);
                            const pill = row.absent
                              ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                              : autoRank === 1
                                ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                                : autoRank === 2
                                  ? "border-slate-400/40 bg-slate-400/15 text-slate-200"
                                  : autoRank === 3
                                    ? "border-orange-400/40 bg-orange-500/15 text-orange-300"
                                    : "border-slate-800 bg-slate-900 text-slate-500";

                            return (
                              <Fragment key={row.id}>
                                <tr
                                  className={`transition hover:bg-slate-900/60 ${
                                    row.absent ? "bg-rose-950/10 opacity-60" : ""
                                  }`}
                                >
                                  <td className="border-r border-slate-800 bg-slate-900/50 px-2.5 py-1.5 text-center font-mono text-[11px] font-bold text-indigo-300">
                                    #{String(idx + 1).padStart(2, "0")}
                                  </td>
                                  <td className="border-r border-slate-800 px-2 py-1.5 text-center">
                                    <button
                                      type="button"
                                      disabled={isCoordinatorPublishedLocked}
                                      onClick={() => updateEntry(row.id, "absent", !row.absent)}
                                      aria-pressed={!row.absent}
                                      aria-label={
                                        row.absent
                                          ? `Mark ${row.teamName || "team"} present`
                                          : `Mark ${row.teamName || "team"} absent`
                                      }
                                      title={
                                        row.absent
                                          ? "Absent — click to mark Present"
                                          : "Present — click to mark Absent"
                                      }
                                      className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border transition disabled:cursor-not-allowed disabled:opacity-45 ${
                                        row.absent
                                          ? "border-rose-500/45 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
                                          : "border-emerald-500/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                                      }`}
                                    >
                                      {row.absent ? (
                                        <X className="h-3.5 w-3.5 stroke-[2.5]" />
                                      ) : (
                                        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                                      )}
                                    </button>
                                  </td>
                                  <td className="border-r border-slate-800 p-0">
                                    {admin.role === "Coordinator" ? (
                                      <div className="flex h-9 items-center px-3 text-xs font-medium text-white select-none">
                                        {row.teamName || "—"}
                                      </div>
                                    ) : (
                                      <input
                                        type="text"
                                        disabled={isCoordinatorPublishedLocked}
                                        value={row.teamName}
                                        onChange={(e) => updateEntry(row.id, "teamName", e.target.value)}
                                        placeholder={
                                          activeEvent.mode === "solo" ? "Participant name" : "Team name"
                                        }
                                        className="h-9 w-full bg-transparent px-3 text-xs font-medium text-white placeholder:text-slate-600 focus:bg-indigo-500/10 focus:ring-1 focus:ring-indigo-400 focus:outline-none focus:ring-inset disabled:cursor-not-allowed disabled:opacity-60"
                                      />
                                    )}
                                  </td>
                                  <td className="border-r border-slate-800 p-0">
                                    {admin.role === "Coordinator" ? (
                                      <div className="flex h-9 items-center px-3 text-xs text-slate-200 select-none">
                                        {row.collegeName || "—"}
                                      </div>
                                    ) : (
                                      <input
                                        type="text"
                                        disabled={isCoordinatorPublishedLocked}
                                        value={row.collegeName}
                                        onChange={(e) =>
                                          updateEntry(row.id, "collegeName", e.target.value)
                                        }
                                        placeholder="College name"
                                        className="h-9 w-full bg-transparent px-3 text-xs text-slate-200 placeholder:text-slate-600 focus:bg-indigo-500/10 focus:ring-1 focus:ring-indigo-400 focus:outline-none focus:ring-inset disabled:cursor-not-allowed disabled:opacity-60"
                                      />
                                    )}
                                  </td>
                                  {isTamil50Event ? (
                                    <td className="border-r border-slate-800 px-2.5 py-1.5 text-center text-xs text-slate-300">
                                      {(() => {
                                        const firstId =
                                          rowMembers[0]?.participantId ??
                                          matchedPerformer?.participantIds[0] ??
                                          "";
                                        const info = firstId
                                          ? participantById.get(firstId.trim().toUpperCase())
                                          : undefined;
                                        const yr = info?.yearOfStudy?.trim();
                                        const dept = info?.department?.trim();
                                        return yr || dept
                                          ? [yr, dept].filter(Boolean).join(" / ")
                                          : "—";
                                      })()}
                                    </td>
                                  ) : null}
                                  {activeEvent.mode !== "solo" ? (
                                    <td className="border-r border-slate-800 px-2.5 py-1.5 text-center whitespace-nowrap">
                                      {rowMembers.length > 0 ? (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setExpandedScoreEntryId((prev) =>
                                              prev === row.id ? null : row.id
                                            )
                                          }
                                          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-sky-500/35 bg-sky-500/10 px-2 text-[11px] font-semibold text-sky-300 transition hover:bg-sky-500/20"
                                        >
                                          {isExpanded ? (
                                            <ChevronDown className="h-3 w-3 shrink-0" />
                                          ) : (
                                            <ChevronRight className="h-3 w-3 shrink-0" />
                                          )}
                                          <span>{rowMembers.length}</span>
                                        </button>
                                      ) : (
                                        <span className="text-[11px] text-slate-600">—</span>
                                      )}
                                    </td>
                                  ) : null}
                                  {isEscapeRoom ? (
                                    <>
                                      {[0, 1, 2, 3].map((rIdx) => (
                                        <td key={rIdx} className="border-r border-slate-800 p-0">
                                          <input
                                            type="number"
                                            min={0}
                                            step={rIdx >= 2 ? 0.5 : 1}
                                            data-rubric-cell={`${idx}-${rIdx}`}
                                            disabled={isCoordinatorPublishedLocked || Boolean(row.locked) || Boolean(row.absent)}
                                            value={(rubrics[rIdx] ?? 0) === 0 ? "" : rubrics[rIdx]}
                                            placeholder="0"
                                            onChange={(e) => updateRubric(row.id, rIdx, e.target.value)}
                                            onKeyDown={(e) => {
                                              if (e.key === "Enter" || e.key === "ArrowDown") {
                                                e.preventDefault();
                                                document
                                                  .querySelector<HTMLInputElement>(
                                                    `[data-rubric-cell="${idx + 1}-${rIdx}"]`
                                                  )
                                                  ?.focus();
                                              } else if (e.key === "ArrowUp") {
                                                e.preventDefault();
                                                document
                                                  .querySelector<HTMLInputElement>(
                                                    `[data-rubric-cell="${idx - 1}-${rIdx}"]`
                                                  )
                                                  ?.focus();
                                              }
                                            }}
                                            className="h-9 w-full bg-transparent px-1.5 text-center font-mono text-xs text-white tabular-nums placeholder:text-slate-600 focus:bg-sky-500/15 focus:ring-1 focus:ring-sky-400 focus:outline-none focus:ring-inset disabled:cursor-not-allowed disabled:opacity-60"
                                          />
                                        </td>
                                      ))}
                                      <td className="border-r border-slate-800 bg-amber-500/5 px-2.5 py-1.5 text-center font-mono text-xs font-bold text-amber-300 tabular-nums">
                                        {Number(rubrics[2] ?? 0) + Number(rubrics[3] ?? 0)} min
                                      </td>
                                      <td className="border-r border-slate-800 p-0">
                                        <select
                                          disabled={isCoordinatorPublishedLocked || Boolean(row.locked) || Boolean(row.absent)}
                                          value={row.escapeStatus ?? ""}
                                          onChange={(e) =>
                                            updateEntry(row.id, "escapeStatus", e.target.value)
                                          }
                                          style={{ colorScheme: "dark" }}
                                          className="h-9 w-full bg-slate-950 px-2 text-center text-xs text-white focus:bg-sky-500/15 focus:ring-1 focus:ring-sky-400 focus:outline-none focus:ring-inset disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                          <option value="" className="bg-slate-900 text-white">—</option>
                                          <option value="Escaped" className="bg-slate-900 text-emerald-300">Escaped</option>
                                          <option value="Time Up" className="bg-slate-900 text-amber-300">Time Up</option>
                                          <option value="Disqualified" className="bg-slate-900 text-rose-300">Disqualified</option>
                                        </select>
                                      </td>
                                      <td className="border-r border-slate-800 px-2 py-1.5 text-center">
                                        <div
                                          className={`inline-flex h-6 min-w-[70px] items-center justify-center rounded border px-1.5 text-[10.5px] font-semibold ${pill}`}
                                        >
                                          {row.absent
                                            ? "Absent"
                                            : autoRank === 1
                                              ? "1st (+30)"
                                              : autoRank === 2
                                                ? "2nd (+20)"
                                                : autoRank === 3
                                                  ? "3rd (+10)"
                                                  : "—"}
                                        </div>
                                      </td>
                                      <td className="border-r border-slate-800 p-0">
                                        <input
                                          type="text"
                                          disabled={isCoordinatorPublishedLocked || Boolean(row.locked) || Boolean(row.absent)}
                                          value={row.remarks ?? ""}
                                          placeholder="Remarks"
                                          onChange={(e) =>
                                            updateEntry(row.id, "remarks", e.target.value)
                                          }
                                          className="h-9 w-full bg-transparent px-2.5 text-xs text-slate-200 placeholder:text-slate-600 focus:bg-indigo-500/10 focus:ring-1 focus:ring-indigo-400 focus:outline-none focus:ring-inset disabled:cursor-not-allowed disabled:opacity-60"
                                        />
                                      </td>
                                    </>
                                  ) : isWordRush ? (
                                    <>
                                      {[0, 1, 2, 3, 4, 5, 6].map((rIdx) => (
                                        <td key={rIdx} className="border-r border-slate-800 p-0">
                                          <input
                                            type="number"
                                            min={0}
                                            step={rIdx >= 5 ? 0.5 : 1}
                                            data-rubric-cell={`${idx}-${rIdx}`}
                                            disabled={isCoordinatorPublishedLocked || Boolean(row.locked) || Boolean(row.absent)}
                                            value={(rubrics[rIdx] ?? 0) === 0 ? "" : rubrics[rIdx]}
                                            placeholder="0"
                                            onChange={(e) => updateRubric(row.id, rIdx, e.target.value)}
                                            onKeyDown={(e) => {
                                              if (e.key === "Enter" || e.key === "ArrowDown") {
                                                e.preventDefault();
                                                document
                                                  .querySelector<HTMLInputElement>(
                                                    `[data-rubric-cell="${idx + 1}-${rIdx}"]`
                                                  )
                                                  ?.focus();
                                              } else if (e.key === "ArrowUp") {
                                                e.preventDefault();
                                                document
                                                  .querySelector<HTMLInputElement>(
                                                    `[data-rubric-cell="${idx - 1}-${rIdx}"]`
                                                  )
                                                  ?.focus();
                                              }
                                            }}
                                            className="h-9 w-full bg-transparent px-1.5 text-center font-mono text-xs text-white tabular-nums placeholder:text-slate-600 focus:bg-sky-500/15 focus:ring-1 focus:ring-sky-400 focus:outline-none focus:ring-inset disabled:cursor-not-allowed disabled:opacity-60"
                                          />
                                        </td>
                                      ))}
                                      <td className="border-r border-slate-800 bg-amber-500/5 px-2.5 py-1.5 text-center font-mono text-xs font-bold text-amber-300 tabular-nums">
                                        {Number(rubrics[5] ?? 0) + Number(rubrics[6] ?? 0)} min
                                      </td>
                                      <td className="border-r border-slate-800 p-0">
                                        <select
                                          disabled={isCoordinatorPublishedLocked || Boolean(row.locked) || Boolean(row.absent)}
                                          value={row.escapeStatus ?? ""}
                                          onChange={(e) =>
                                            updateEntry(row.id, "escapeStatus", e.target.value)
                                          }
                                          style={{ colorScheme: "dark" }}
                                          className="h-9 w-full bg-slate-950 px-2 text-center text-xs text-white focus:bg-sky-500/15 focus:ring-1 focus:ring-sky-400 focus:outline-none focus:ring-inset disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                          <option value="" className="bg-slate-900 text-white">—</option>
                                          <option value="Completed" className="bg-slate-900 text-emerald-300">Completed</option>
                                          <option value="Time Up" className="bg-slate-900 text-amber-300">Time Up</option>
                                          <option value="Disqualified" className="bg-slate-900 text-rose-300">Disqualified</option>
                                        </select>
                                      </td>
                                      <td className="border-r border-slate-800 px-2 py-1.5 text-center">
                                        <div
                                          className={`inline-flex h-6 min-w-[70px] items-center justify-center rounded border px-1.5 text-[10.5px] font-semibold ${pill}`}
                                        >
                                          {row.absent
                                            ? "Absent"
                                            : autoRank === 1
                                              ? "1st (+30)"
                                              : autoRank === 2
                                                ? "2nd (+20)"
                                                : autoRank === 3
                                                  ? "3rd (+10)"
                                                  : "—"}
                                        </div>
                                      </td>
                                      <td className="border-r border-slate-800 p-0">
                                        <input
                                          type="text"
                                          disabled={isCoordinatorPublishedLocked || Boolean(row.locked) || Boolean(row.absent)}
                                          value={row.remarks ?? ""}
                                          placeholder="Remarks"
                                          onChange={(e) =>
                                            updateEntry(row.id, "remarks", e.target.value)
                                          }
                                          className="h-9 w-full bg-transparent px-2.5 text-xs text-slate-200 placeholder:text-slate-600 focus:bg-indigo-500/10 focus:ring-1 focus:ring-indigo-400 focus:outline-none focus:ring-inset disabled:cursor-not-allowed disabled:opacity-60"
                                        />
                                      </td>
                                    </>
                                  ) : isThinkLikeEleven && tleRound === 2 ? (
                                    (() => {
                                      const r1Carry = calcTleR1Total(rubrics);
                                      const r2Total = calcTleR2Total(rubrics);
                                      const cumTotal = r1Carry + r2Total;
                                      return (
                                        <>
                                          <td className="border-r border-slate-800 bg-sky-500/5 px-2.5 py-1.5 text-center font-mono text-xs font-bold text-sky-300 tabular-nums">
                                            {r1Carry}
                                          </td>
                                          {[5, 6, 7].map((tIdx) => {
                                            const code = Number(rubrics[tIdx]) || 0;
                                            const pts = tleTurnPoints(code);
                                            const ptsCls =
                                              pts > 0
                                                ? "text-emerald-300"
                                                : pts < 0
                                                  ? "text-rose-300"
                                                  : "text-slate-400";
                                            return (
                                              <Fragment key={tIdx}>
                                                <td className="border-r border-slate-800 p-0">
                                                  <select
                                                    disabled={isCoordinatorPublishedLocked || Boolean(row.locked) || Boolean(row.absent)}
                                                    value={code}
                                                    onChange={(e) =>
                                                      updateRubric(row.id, tIdx, e.target.value)
                                                    }
                                                    style={{ colorScheme: "dark" }}
                                                    className="h-9 w-full bg-slate-950 px-1.5 text-center text-[10.5px] font-semibold text-white focus:bg-sky-500/15 focus:ring-1 focus:ring-sky-400 focus:outline-none focus:ring-inset disabled:cursor-not-allowed disabled:opacity-60"
                                                  >
                                                    <option value={0} className="bg-slate-900 text-slate-400">—</option>
                                                    <option value={1} className="bg-slate-900 text-emerald-300">SAFE · Correct (+5)</option>
                                                    <option value={2} className="bg-slate-900 text-slate-300">SAFE · Wrong (0)</option>
                                                    <option value={3} className="bg-slate-900 text-emerald-300">RISK · Correct (+10)</option>
                                                    <option value={4} className="bg-slate-900 text-rose-300">RISK · Wrong (-5)</option>
                                                    <option value={5} className="bg-slate-900 text-emerald-300">DANGER · Correct (+20)</option>
                                                    <option value={6} className="bg-slate-900 text-rose-300">DANGER · Wrong (-10)</option>
                                                  </select>
                                                </td>
                                                <td className={`border-r border-slate-800 px-2 py-1.5 text-center font-mono text-xs font-bold tabular-nums ${ptsCls}`}>
                                                  {code === 0 ? "—" : pts > 0 ? `+${pts}` : pts}
                                                </td>
                                              </Fragment>
                                            );
                                          })}
                                          <td className="border-r border-slate-800 bg-indigo-500/5 px-2.5 py-1.5 text-center font-mono text-xs font-bold text-indigo-300 tabular-nums">
                                            {r2Total > 0 ? `+${r2Total}` : r2Total}
                                          </td>
                                          <td className="border-r border-slate-800 bg-amber-500/5 px-2.5 py-1.5 text-center font-mono text-xs font-bold text-amber-300 tabular-nums">
                                            {cumTotal}
                                          </td>
                                          <td className="border-r border-slate-800 px-2 py-1.5 text-center">
                                            <div
                                              className={`inline-flex h-6 min-w-[70px] items-center justify-center rounded border px-1.5 text-[10.5px] font-semibold ${pill}`}
                                            >
                                              {row.absent
                                                ? "Absent"
                                                : autoRank === 1
                                                  ? "1st (+30)"
                                                  : autoRank === 2
                                                    ? "2nd (+20)"
                                                    : autoRank === 3
                                                      ? "3rd (+10)"
                                                      : "—"}
                                            </div>
                                          </td>
                                          <td className="border-r border-slate-800 p-0">
                                            <input
                                              type="text"
                                              disabled={isCoordinatorPublishedLocked || Boolean(row.locked) || Boolean(row.absent)}
                                              value={row.remarks ?? ""}
                                              placeholder="Remarks"
                                              onChange={(e) =>
                                                updateEntry(row.id, "remarks", e.target.value)
                                              }
                                              className="h-9 w-full bg-transparent px-2.5 text-xs text-slate-200 placeholder:text-slate-600 focus:bg-indigo-500/10 focus:ring-1 focus:ring-indigo-400 focus:outline-none focus:ring-inset disabled:cursor-not-allowed disabled:opacity-60"
                                            />
                                          </td>
                                        </>
                                      );
                                    })()
                                  ) : (
                                    <>
                                      {isInstrumentals ? (
                                        <td className="border-r border-slate-800 p-0">
                                          <input
                                            type="text"
                                            disabled={isCoordinatorPublishedLocked || Boolean(row.locked) || Boolean(row.absent)}
                                            value={row.remarks ?? ""}
                                            placeholder="e.g. Guitar, Flute"
                                            onChange={(e) =>
                                              updateEntry(row.id, "remarks", e.target.value)
                                            }
                                            className="h-9 w-full bg-transparent px-2.5 text-xs text-slate-200 placeholder:text-slate-600 focus:bg-indigo-500/10 focus:ring-1 focus:ring-indigo-400 focus:outline-none focus:ring-inset disabled:cursor-not-allowed disabled:opacity-60"
                                          />
                                        </td>
                                      ) : null}
                                      {activeRubrics.map((col, rIdx) => {
                                        const targetIdx = isWallPainting
                                          ? wallPaintingRound === 1
                                            ? rIdx
                                            : rIdx + 4
                                          : rIdx;
                                        const val = rubrics[targetIdx] ?? 0;
                                        return (
                                          <td key={col.label} className="border-r border-slate-800 p-0">
                                            <input
                                              type="number"
                                              min={0}
                                              max={col.max}
                                              step={0.5}
                                              data-rubric-cell={`${idx}-${targetIdx}`}
                                              disabled={isCoordinatorPublishedLocked || Boolean(row.locked) || Boolean(row.absent)}
                                              value={val === 0 ? "" : val}
                                              placeholder="0"
                                              onChange={(e) => updateRubric(row.id, targetIdx, e.target.value)}
                                              onKeyDown={(e) => {
                                                if (e.key === "Enter" || e.key === "ArrowDown") {
                                                  e.preventDefault();
                                                  document
                                                    .querySelector<HTMLInputElement>(
                                                      `[data-rubric-cell="${idx + 1}-${targetIdx}"]`
                                                    )
                                                    ?.focus();
                                                } else if (e.key === "ArrowUp") {
                                                  e.preventDefault();
                                                  document
                                                    .querySelector<HTMLInputElement>(
                                                      `[data-rubric-cell="${idx - 1}-${targetIdx}"]`
                                                    )
                                                    ?.focus();
                                                }
                                              }}
                                              className="h-9 w-full bg-transparent px-1.5 text-center font-mono text-xs text-white tabular-nums placeholder:text-slate-600 focus:bg-sky-500/15 focus:ring-1 focus:ring-sky-400 focus:outline-none focus:ring-inset disabled:cursor-not-allowed disabled:opacity-60"
                                            />
                                          </td>
                                        );
                                      })}
                                      <td className="border-r border-slate-800 bg-amber-500/5 px-2.5 py-1.5 text-center font-mono text-xs font-bold text-amber-300 tabular-nums">
                                        {isThinkLikeEleven
                                          ? calcThinkLikeElevenR1Total(rubrics)
                                          : isWallPainting
                                            ? wallPaintingRound === 1
                                              ? sumRubrics(rubrics.slice(0, 4))
                                              : sumRubrics(rubrics.slice(4, 9))
                                            : row.score}
                                      </td>
                                      <td className="border-r border-slate-800 px-2 py-1.5 text-center">
                                        {isThinkLikeEleven && tleRound === 1 ? (
                                          (() => {
                                            const qState = tleQualifyMap.get(row.id) ?? "not";
                                            const autoLabel =
                                              qState === "qualified"
                                                ? "Auto: Qualified"
                                                : qState === "tie"
                                                  ? "Auto: Tie (SD)"
                                                  : "Auto: Not";
                                            const toneCls =
                                              qState === "qualified"
                                                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                                                : qState === "tie"
                                                  ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                                                  : "border-rose-500/35 bg-rose-500/10 text-rose-300";
                                            return (
                                              <select
                                                disabled={isCoordinatorPublishedLocked || Boolean(row.locked) || Boolean(row.absent)}
                                                value={row.escapeStatus ?? ""}
                                                onChange={(e) =>
                                                  updateEntry(row.id, "escapeStatus", e.target.value)
                                                }
                                                style={{ colorScheme: "dark" }}
                                                className={`h-7 w-full rounded border px-1.5 text-center text-[10px] font-semibold focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${toneCls}`}
                                              >
                                                <option value="" className="bg-slate-900 text-slate-200">
                                                  {autoLabel}
                                                </option>
                                                <option value="Qualified" className="bg-slate-900 text-emerald-300">
                                                  Qualified
                                                </option>
                                                <option value="Not Qualified" className="bg-slate-900 text-rose-300">
                                                  Not Qualified
                                                </option>
                                              </select>
                                            );
                                          })()
                                        ) : isWallPainting && wallPaintingRound === 1 ? (
                                          (() => {
                                            const r1Total = sumRubrics(rubrics.slice(0, 4));
                                            if (r1Total > WALL_PAINTING_R1_QUALIFY_MIN) {
                                              return (
                                                <div className="inline-flex h-6 min-w-[78px] items-center justify-center rounded border border-emerald-500/40 bg-emerald-500/15 px-1.5 text-[10.5px] font-semibold text-emerald-300">
                                                  R2 Qualified
                                                </div>
                                              );
                                            }
                                            if (r1Total > 0) {
                                              return (
                                                <div className="inline-flex h-6 min-w-[78px] items-center justify-center rounded border border-rose-500/35 bg-rose-500/10 px-1.5 text-[10.5px] font-semibold text-rose-300">
                                                  Not Qualified
                                                </div>
                                              );
                                            }
                                            return (
                                              <div className={`inline-flex h-6 min-w-[70px] items-center justify-center rounded border px-1.5 text-[10.5px] font-semibold ${pill}`}>
                                                —
                                              </div>
                                            );
                                          })()
                                        ) : (
                                          <div
                                            className={`inline-flex h-6 min-w-[70px] items-center justify-center rounded border px-1.5 text-[10.5px] font-semibold ${pill}`}
                                          >
                                            {row.absent
                                              ? "Absent"
                                              : autoRank === 1
                                                ? "1st (+30)"
                                                : autoRank === 2
                                                  ? "2nd (+20)"
                                                  : autoRank === 3
                                                    ? "3rd (+10)"
                                                    : "—"}
                                          </div>
                                        )}
                                      </td>
                                      {(isThinkLikeEleven && tleRound === 1) || isUnvoiced || isOneManShow || isTaletrix ? (
                                        <td className="border-r border-slate-800 p-0">
                                          <input
                                            type="text"
                                            disabled={isCoordinatorPublishedLocked || Boolean(row.locked) || Boolean(row.absent)}
                                            value={row.remarks ?? ""}
                                            placeholder="Remarks"
                                            onChange={(e) =>
                                              updateEntry(row.id, "remarks", e.target.value)
                                            }
                                            className="h-9 w-full bg-transparent px-2.5 text-xs text-slate-200 placeholder:text-slate-600 focus:bg-indigo-500/10 focus:ring-1 focus:ring-indigo-400 focus:outline-none focus:ring-inset disabled:cursor-not-allowed disabled:opacity-60"
                                          />
                                        </td>
                                      ) : null}
                                    </>
                                  )}
                                  <td className="px-1.5 py-1.5 text-center">
                                    <div className="inline-flex items-center justify-center gap-1">
                                      <button
                                        type="button"
                                        disabled={isCoordinatorPublishedLocked}
                                        onClick={() => handleToggleRowLock(row.id)}
                                        title={
                                          row.locked
                                            ? "Unlock row to edit"
                                            : "Lock & save row scores to database"
                                        }
                                        aria-label={row.locked ? "Unlock row" : "Lock row"}
                                        className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border transition disabled:cursor-not-allowed disabled:opacity-45 ${
                                          row.locked
                                            ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                                            : "border-slate-700 bg-slate-900 text-slate-400 hover:border-sky-500/50 hover:text-sky-300"
                                        }`}
                                      >
                                        {row.locked ? (
                                          <Lock className="h-3.5 w-3.5" />
                                        ) : (
                                          <Unlock className="h-3.5 w-3.5" />
                                        )}
                                      </button>
                                      <button
                                        type="button"
                                        disabled={isCoordinatorPublishedLocked || Boolean(row.locked) || Boolean(row.absent)}
                                        onClick={() => {
                                          const label = row.teamName.trim() || "this row";
                                          requestConfirmation({
                                            title: "Clear Row Scores",
                                            message: `Clear all 6 rubric scores and total points for "${label}"?`,
                                            confirmLabel: "Clear Scores",
                                            tone: "rose",
                                            onConfirm: async () => {
                                              const nextEntries = draftEntries.map((item) =>
                                                item.id === row.id
                                                  ? {
                                                      ...item,
                                                      rubrics: Array.from(
                                                        { length: RUBRIC_COUNT },
                                                        () => 0
                                                      ),
                                                      score: 0,
                                                      rank: null,
                                                      escapeStatus: "",
                                                      remarks: "",
                                                    }
                                                  : item
                                              );
                                              setDraftEntries(nextEntries);
                                              if (store[activeEvent.slug]) {
                                                const remaining = nextEntries.filter((e) => e.teamName.trim());
                                                const nextStore: ScoreStoreMap = { ...store };
                                                if (remaining.length === 0) {
                                                  delete nextStore[activeEvent.slug];
                                                } else {
                                                  nextStore[activeEvent.slug] = {
                                                    ...store[activeEvent.slug],
                                                    entries: remaining,
                                                    updatedBy: `${admin.name} (${admin.role})`,
                                                    updatedAt: new Date().toISOString(),
                                                  };
                                                }
                                                await commitScores(nextStore);
                                              }
                                            },
                                          });
                                        }}
                                        title={
                                          row.locked
                                            ? "Unlock row before clearing"
                                            : "Clear row scores"
                                        }
                                        aria-label="Clear row scores"
                                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded border border-slate-700 bg-slate-900 text-slate-400 transition hover:border-amber-500/50 hover:text-amber-300 disabled:cursor-not-allowed disabled:opacity-45"
                                      >
                                        <Eraser className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>

                                {isExpanded && rowMembers.length > 0 ? (
                                  <tr className="bg-slate-900/75">
                                    <td
                                      colSpan={17}
                                      className="border-b border-slate-800 px-4 py-3"
                                    >
                                      <p className="mb-2 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                                        Team Roster ({rowMembers.length}{" "}
                                        {rowMembers.length === 1 ? "Member" : "Members"})
                                      </p>
                                      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                        {rowMembers.map((m, mIdx) => (
                                          <div
                                            key={`${row.id}-m-${mIdx}`}
                                            className={`flex flex-col gap-1 rounded-lg border px-3 py-2 text-xs ${
                                              m.role === "leader"
                                                ? "border-amber-500/40 bg-amber-500/10"
                                                : "border-slate-800 bg-slate-950/90"
                                            }`}
                                          >
                                            <div className="flex items-center justify-between gap-2">
                                              <span className="truncate font-semibold text-white">
                                                {m.name}
                                              </span>
                                              <span
                                                className={`inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[9.5px] font-bold uppercase ${
                                                  m.role === "leader"
                                                    ? "bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40"
                                                    : "bg-slate-800 text-slate-300"
                                                }`}
                                              >
                                                {m.role === "leader" ? (
                                                  <Crown className="h-2.5 w-2.5" />
                                                ) : null}
                                                {m.role === "leader" ? "Leader" : "Member"}
                                              </span>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-slate-400">
                                              {m.participantId ? (
                                                <span className="font-mono font-semibold text-sky-300">
                                                  {m.participantId}
                                                </span>
                                              ) : null}
                                              {m.collegeName ? (
                                                <span className="text-indigo-300">
                                                  {m.collegeName}
                                                </span>
                                              ) : null}
                                            </div>
                                            {m.department || m.yearOfStudy || m.mobile ? (
                                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-slate-400">
                                                {m.department || m.yearOfStudy ? (
                                                  <span>
                                                    {[m.department, m.yearOfStudy]
                                                      .filter(Boolean)
                                                      .join(" · ")}
                                                  </span>
                                                ) : null}
                                                {m.mobile ? (
                                                  <span className="font-mono text-emerald-300/90">
                                                    {m.mobile}
                                                  </span>
                                                ) : null}
                                              </div>
                                            ) : null}
                                          </div>
                                        ))}
                                      </div>
                                    </td>
                                  </tr>
                                ) : null}
                              </Fragment>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()}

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

              {/* Action Bar (hidden for Coordinators — Publish Results is on the Welcome Card) */}
              {admin.role !== "Coordinator" && activeEvent.slug !== "connect-x" ? (
                <div className="flex flex-col gap-3 border-t border-slate-800 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-slate-400">
                    {activeSheet?.updatedBy
                      ? `Last updated by ${activeSheet.updatedBy}`
                      : "Not saved yet — enter scores, preview, and publish."}
                  </p>

                  <div className="flex flex-wrap items-center gap-2">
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
                      disabled={isCoordinatorPublishedLocked}
                      onClick={() => persistCurrentEvent(true)}
                      className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <Send className="h-4 w-4" />
                      <span>
                        {activeSheet?.published ? "Update Live" : "Publish Results"}
                      </span>
                    </button>
                  </div>
                </div>
              ) : null}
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

            {isMasterAdmin && <CollegeManager {...colleges} adminName={admin.name} names={[
              ...supabaseParticipants.map(p => p.college_name || ""),
              ...allTeams.map(t => t.collegeName),
              ...Object.values(store).flatMap(sheet => sheet.entries.map(entry => entry.collegeName)),
            ]} />}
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
        ) : tab === "overview" ? (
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
                      Sum of event averages per college. Present entries outside the top three count as zero. 1st = 30 · 2nd = 20 · 3rd = 10
                    </p>
                  </div>
                </div>
              </div>

              {overallLeaderboard.length === 0 ? (
                <p className="py-4 text-sm text-slate-400">
                  Publish at least one scored event to compute the overall college leaderboard.
                </p>
              ) : (
                <div className="admin-scrollbar overflow-x-auto">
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
                            {row.trophyPoints.toFixed(2)}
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
                        {admin.role === "Coordinator" && sheet?.published
                          ? "View Scores"
                          : "Score / Edit"}
                      </button>
                      {count > 0 ? (
                        admin.role === "Coordinator" && sheet?.published ? (
                          <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300">
                            <Lock className="h-3.5 w-3.5" /> Locked
                          </span>
                        ) : (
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
                        )
                      ) : null}
                      {isMasterAdmin && sheet && sheet.entries.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => handleClearEventScores(ev.slug)}
                          title="Master Admin: Clear all scores for this event"
                          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        ) : tab === "logs" && isMasterAdmin ? (
          <section className="space-y-3">
            <div className="flex flex-col gap-2.5 rounded-xl border border-slate-800 bg-slate-900/95 px-4 py-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                  <h2 className="text-sm font-bold text-white sm:text-base">
                    Master Activity &amp; Audit Logs ({filteredAuditLogs.length})
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Chronological terminal log of scoring, publishing, team changes &amp; cart edits.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={logsLoading}
                  onClick={async () => {
                    await refreshLogs();
                  }}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${logsLoading ? "animate-spin" : ""}`} />
                  <span>{logsLoading ? "Refreshing..." : "Refresh Logs"}</span>
                </button>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      ["all", "All"],
                      ["scoring", "Scoring & Publish"],
                      ["team", "Teams"],
                      ["participant", "Participants"],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setLogCategoryFilter(key)}
                      className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        logCategoryFilter === key
                          ? "bg-indigo-600 text-white"
                          : "border border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-80">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    placeholder="grep actor, event, team, action..."
                    className="h-8 w-full rounded-lg border border-slate-700 bg-slate-950 pr-3 pl-9 font-mono text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#05080f] shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800/90 bg-slate-950/90 px-4 py-2 font-mono text-[11px] text-slate-400">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
                  <span className="ml-1.5 text-slate-300">traces-master-audit.log</span>
                </div>
                <span>{filteredAuditLogs.length} line(s)</span>
              </div>

              {filteredAuditLogs.length === 0 ? (
                <div className="px-4 py-8 font-mono text-xs text-slate-500">
                  $ tail -f traces-master-audit.log — no matching log entries yet.
                </div>
              ) : (
                <div className="admin-scrollbar max-h-[65vh] divide-y divide-slate-800/40 overflow-y-auto px-4 py-2 font-mono text-[12px] leading-relaxed">
                  {filteredAuditLogs.map((log) => {
                    const catColor =
                      log.category === "scoring"
                        ? "text-amber-400"
                        : log.category === "team"
                          ? "text-sky-400"
                          : "text-emerald-400";
                    return (
                      <div
                        key={log.id}
                        className="py-1.5 break-words transition hover:bg-slate-900/50"
                      >
                        <span className="text-slate-500">
                          [{new Date(log.createdAt).toLocaleString()}]
                        </span>{" "}
                        <span className={`font-bold uppercase ${catColor}`}>
                          [{log.category}]
                        </span>{" "}
                        <span className="font-semibold text-indigo-300">{log.action}</span>{" "}
                        <span className="text-slate-500">|</span>{" "}
                        <span className="font-semibold text-white">{log.actorName}</span>{" "}
                        <span className="text-slate-400">({log.actorRole})</span>{" "}
                        <span className="text-slate-500">-&gt;</span>{" "}
                        <span className="text-cyan-300">{log.targetLabel}</span>{" "}
                        <span className="text-slate-500">|</span>{" "}
                        <span className="text-slate-300">{log.details}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        ) : null}
      </div>
    </main>

      {/* Master Admin: Manage Team Modal */}
      {editingTeam && isMasterAdmin && typeof document !== "undefined"
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="admin-edit-team-title"
              className="fixed inset-0 z-[125] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
              onClick={() => setEditingTeam(null)}
            >
          <div
            className="relative flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
              <div>
                <p className="font-mono text-[11px] font-semibold text-indigo-300 uppercase">
                  Leader: {editingTeam.leaderId} · {editingTeam.collegeName}
                </p>
                <h2 id="admin-edit-team-title" className="text-lg font-bold text-white">
                  Master Control — Manage Team
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingTeam(null)}
                aria-label="Close team modal"
                className="relative z-10 inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="admin-scrollbar flex-1 space-y-5 overflow-y-auto px-5 py-4">
              {teamEditError ? (
                <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                  {teamEditError}
                </div>
              ) : null}

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-400">
                  Team Name
                </label>
                <input
                  type="text"
                  value={teamEditName}
                  onChange={(e) => setTeamEditName(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                <p className="text-xs font-semibold text-sky-300">
                  Team Members ({editingTeam.members.length})
                </p>
                <div className="space-y-1.5">
                  {editingTeam.members.map((m) => (
                    <div
                      key={m.participantId}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="truncate font-semibold text-white">{m.fullName}</span>
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                          {m.participantId}
                        </span>
                        {m.role === "leader" ? (
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                            Leader
                          </span>
                        ) : null}
                      </div>
                      {m.role !== "leader" ? (
                        <button
                          type="button"
                          disabled={teamEditBusy}
                          onClick={() => handleMasterRemoveTeamMember(m.participantId)}
                          className="cursor-pointer rounded border border-rose-500/35 bg-rose-500/10 px-2 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50"
                        >
                          Remove
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>

                <div className="flex flex-col gap-2 pt-2 sm:flex-row">
                  <input
                    type="text"
                    value={teamEditMemberId}
                    onChange={(e) => setTeamEditMemberId(e.target.value)}
                    placeholder="TRACES ID (e.g. TX00000)"
                    className="h-9 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                  <input
                    type="email"
                    value={teamEditMemberEmail}
                    onChange={(e) => setTeamEditMemberEmail(e.target.value)}
                    placeholder="Registered Gmail ID"
                    className="h-9 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={teamEditBusy}
                    onClick={handleMasterAddTeamMember}
                    className="inline-flex h-9 cursor-pointer items-center justify-center gap-1 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-200">
                  Team Events ({teamEditEvents.length} selected)
                </p>
                <div className="admin-scrollbar grid max-h-56 gap-2 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/70 p-3 sm:grid-cols-2 lg:grid-cols-3">
                  {eventsData
                    .filter((ev) => ev.mode !== "solo")
                    .map((ev) => {
                      const checked = teamEditEvents.includes(ev.slug);
                      const lineup = checked ? eventMembers(editingTeam, ev.slug) : [];
                      const clash = checked
                        ? findClashingMission(
                            ev,
                            teamEditEvents.filter((s) => s !== ev.slug)
                          )
                        : findClashingMission(ev, teamEditEvents);
                      return (
                        <label
                          key={ev.slug}
                          className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 text-xs transition ${
                            checked
                              ? "border-emerald-500/45 bg-emerald-500/12 text-emerald-200"
                              : clash
                                ? "border-amber-500/35 bg-amber-500/10 text-amber-200"
                                : "border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {
                              setTeamEditError(null);
                              if (!checked && clash) {
                                setTeamEditError(
                                  `Cannot add "${ev.title}" — time clash with "${clash.title}" (Day ${clash.day}, ${formatTimeRange(clash)}).`
                                );
                                return;
                              }
                              setTeamEditEvents((prev) =>
                                checked
                                  ? prev.filter((s) => s !== ev.slug)
                                  : [...prev, ev.slug]
                              );
                            }}
                            className="mt-0.5 h-3.5 w-3.5 accent-emerald-500"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold">{ev.title}</p>
                            <p className="truncate text-[10px] text-slate-400">
                              Day {ev.day} · {formatTimeRange(ev)}
                            </p>
                            {checked && (
                              <p className="mt-1 break-words text-[11px] leading-relaxed text-slate-200">
                                {lineup.length
                                  ? lineup.map(member => member.fullName).join(", ")
                                  : "Awaiting lineup"}
                              </p>
                            )}
                          </div>
                        </label>
                      );
                    })}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 px-5 py-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleMasterDisbandTeam(editingTeam)}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Disband Team</span>
                </button>
                <button
                  type="button"
                  disabled={!editingTeam.isLocked}
                  onClick={() => handleMasterUnlockTeam(editingTeam)}
                  title={editingTeam.isLocked ? "Unlock team mission cart" : "Team cart is already unlocked"}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Unlock className="h-3.5 w-3.5" />
                  <span>{editingTeam.isLocked ? "Unlock Cart" : "Cart Unlocked"}</span>
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingTeam(null)}
                  className="inline-flex h-9 cursor-pointer items-center rounded-lg border border-slate-700 bg-slate-800 px-4 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={teamEditBusy}
                  onClick={handleSaveTeamMasterEdit}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{teamEditBusy ? "Saving..." : "Save Team"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>,
            document.body
          )
        : null}

      {/* Participant Details & Events Editor Modal (Dark Theme + Time Clash Detection) */}
      {editingParticipant && editForm && typeof document !== "undefined"
        ? createPortal(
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
            className="relative flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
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
                className="relative z-10 inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
              >
                <X className="pointer-events-none h-4 w-4" />
              </button>
            </div>

            <div className="admin-scrollbar flex-1 space-y-5 overflow-y-auto px-5 py-4">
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
                const pid = editingParticipant.participantId.trim().toUpperCase();
                const teamEntry = teamByParticipantId.get(pid);
                const key = editForm.teamName.trim().toLowerCase();
                const byNameMates = (teamMembersByKey.get(key) ?? []).filter(
                  (m) => m.participantId.trim().toUpperCase() !== pid
                );
                const matesMap = new Map<string, UnifiedParticipantRow>();
                for (const m of byNameMates) {
                  matesMap.set(m.participantId.trim().toUpperCase(), m);
                }
                if (teamEntry) {
                  for (const tm of teamEntry.team.members) {
                    const tpid = tm.participantId.trim().toUpperCase();
                    if (tpid === pid || matesMap.has(tpid)) continue;
                    matesMap.set(
                      tpid,
                      participantById.get(tpid) ?? {
                        participantId: tm.participantId,
                        fullName: tm.fullName,
                        collegeName: teamEntry.team.collegeName,
                        teamName: teamEntry.team.teamName,
                        department: tm.department ?? "",
                        yearOfStudy: tm.yearOfStudy ?? "",
                        maskedMobile: "Not provided",
                        lockedSlugs: memberEvents(teamEntry.team, tpid),
                        sheetEventTitles: [],
                        isLocked: teamEntry.team.isLocked,
                      }
                    );
                  }
                }
                for (const rm of editingParticipant.teamMembers ?? []) {
                  const rpid = rm.participantId.trim().toUpperCase();
                  if (rpid === pid || matesMap.has(rpid)) continue;
                  matesMap.set(
                    rpid,
                    participantById.get(rpid) ?? {
                      participantId: rm.participantId,
                      fullName: rm.fullName,
                      collegeName: editingParticipant.collegeName,
                      teamName: editForm.teamName,
                      department: rm.department ?? "",
                      yearOfStudy: rm.yearOfStudy ?? "",
                      maskedMobile: "Not provided",
                      lockedSlugs: [],
                      sheetEventTitles: [],
                      isLocked: false,
                    }
                  );
                }
                const mates = Array.from(matesMap.values());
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

                <div className="admin-scrollbar grid max-h-60 gap-2 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/70 p-3 sm:grid-cols-2">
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
                            disabled={!isMasterAdmin || ev.mode !== "solo"}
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
              <div className="flex flex-wrap items-center gap-2">
                {isMasterAdmin && editingParticipant.isLocked ? (
                  <button
                    type="button"
                    onClick={handleUnlockParticipant}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 text-xs font-semibold text-amber-300 hover:bg-amber-500/20"
                  >
                    <Unlock className="h-3.5 w-3.5" />
                    <span>Unlock Solo Cart</span>
                  </button>
                ) : null}
                {isMasterAdmin ? (
                  <button
                    type="button"
                    onClick={() =>
                      handleDeleteParticipant({
                        participantId: editingParticipant.participantId,
                        fullName: editingParticipant.fullName,
                        collegeName: editingParticipant.collegeName,
                        teamName: editingParticipant.teamName,
                      })
                    }
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 text-xs font-semibold text-rose-300 hover:bg-rose-500/25 hover:text-rose-200"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete Participant</span>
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
        </div>,
            document.body
          )
        : null}

      {/* Global Confirmation Modal for Master Edits & Score Publishing */}
      {confirmModal && typeof document !== "undefined"
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="admin-confirm-title"
              className="fixed inset-0 z-[140] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
              onClick={() => {
                if (!confirmBusy) setConfirmModal(null);
              }}
            >
          <div
            className="profile-celtic-card w-full max-w-md p-5 text-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    confirmModal.tone === "rose"
                      ? "bg-rose-500/15 text-rose-400"
                      : confirmModal.tone === "amber"
                        ? "bg-amber-500/15 text-amber-400"
                        : "bg-emerald-500/15 text-emerald-400"
                  }`}
                >
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <h3 id="admin-confirm-title" className="text-base font-bold text-white">
                  {confirmModal.title}
                </h3>
              </div>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmModal(null)}
                aria-label="Cancel confirmation"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-white disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-300">
              {confirmModal.message}
            </p>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmModal(null)}
                className="inline-flex h-9 cursor-pointer items-center rounded-lg border border-slate-700 bg-slate-800 px-4 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={async () => {
                  setConfirmBusy(true);
                  try {
                    await confirmModal.onConfirm();
                  } catch {
                    setDataError("Could not confirm this change. Refresh and try again.");
                  } finally {
                    setConfirmBusy(false);
                    setConfirmModal(null);
                  }
                }}
                className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-white disabled:opacity-50 ${
                  confirmModal.tone === "rose"
                    ? "bg-rose-600 hover:bg-rose-500"
                    : confirmModal.tone === "amber"
                      ? "bg-amber-600 hover:bg-amber-500"
                      : "bg-emerald-600 hover:bg-emerald-500"
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{confirmBusy ? "Processing..." : confirmModal.confirmLabel}</span>
              </button>
            </div>
          </div>
        </div>,
            document.body
          )
        : null}
    </>
  );
}
