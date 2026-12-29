import { eventsData, type EventItem } from "@/data/events";
import { teamData } from "@/data/team";
import { getSupabaseClient } from "@/lib/supabase";
import { callBackendApi, getApiToken, isProtectedBackendRequired, setApiToken } from "@/lib/backendApi";

export type AdminRole = "Admin" | "Faculty" | "Coordinator";

export const MASTER_ADMIN_ID = "imxeus@gmail.com";
const DEFAULT_MASTER_ADMIN_PASSCODE = "imxeus95";

export interface AdminSession {
  name: string;
  role: AdminRole;
  loggedInAt: string;
}

export interface TeamScoreEntry {
  id: string;
  teamName: string;
  collegeName: string;
  rubrics?: number[];
  score: number;
  rank: 1 | 2 | 3 | null;
  locked?: boolean;
  escapeStatus?: string;
  remarks?: string;
}

export interface EventScoreSheet {
  eventSlug: string;
  published: boolean;
  updatedAt: string;
  publishedAt?: string;
  updatedBy?: string;
  entries: TeamScoreEntry[];
}

export type ScoreStoreMap = Record<string, EventScoreSheet>;

const SCORES_STORAGE_KEY = "traces_scores_store_v1";
const ADMIN_SESSION_KEY = "traces_admin_session_v1";
export const SCORES_UPDATED_EVENT = "traces-scores-updated";

export const RANK_POINTS: Record<1 | 2 | 3, number> = {
  1: 30,
  2: 20,
  3: 10,
};

function normalizeAdminName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

export function verifyAdminPasscode(role: AdminRole, passcode: string): boolean {
  const clean = passcode.trim();
  if (!clean) return false;
  const envVal =
    role === "Faculty"
      ? (import.meta.env.VITE_ADMIN_FACULTY_PASSCODE as string | undefined)
      : (import.meta.env.VITE_ADMIN_COORD_PASSCODE as string | undefined);
  const devFallback = isProtectedBackendRequired() ? undefined : "00000000";
  const validCodes = [envVal?.trim(), devFallback].filter(Boolean) as string[];
  return validCodes.some((c) => c.toLowerCase() === clean.toLowerCase());
}

export function verifyMasterAdminPasscode(passcode: string): boolean {
  const clean = passcode.trim();
  if (!clean) return false;
  const envVal = (import.meta.env.VITE_MASTER_ADMIN_PASSCODE as string | undefined)?.trim();
  const devFallback = isProtectedBackendRequired() ? undefined : DEFAULT_MASTER_ADMIN_PASSCODE;
  const validCodes = [envVal, devFallback].filter(Boolean) as string[];
  return validCodes.some((c) => c === clean);
}

export function authenticateAdmin(
  role: AdminRole,
  rawName: string,
  passcode: string
): { ok: true; session: AdminSession } | { ok: false; error: string } {
  const trimmed = rawName.trim().replace(/\s+/g, " ");
  if (!trimmed) {
    return {
      ok: false,
      error:
        role === "Faculty"
          ? "Please enter a faculty name or admin ID."
          : `Please enter your ${role.toLowerCase()} name.`,
    };
  }

  if (
    (role === "Faculty" || role === "Admin") &&
    trimmed.toLowerCase() === MASTER_ADMIN_ID
  ) {
    if (!verifyMasterAdminPasscode(passcode)) {
      return { ok: false, error: "Invalid Admin password." };
    }
    return {
      ok: true,
      session: {
        name: MASTER_ADMIN_ID,
        role: "Admin",
        loggedInAt: new Date().toISOString(),
      },
    };
  }

  if (!verifyAdminPasscode(role, passcode)) {
    return { ok: false, error: `Invalid ${role} password.` };
  }

  if (role === "Coordinator") {
    const target = normalizeAdminName(trimmed);
    let canonicalName: string | null = null;
    for (const ev of eventsData) {
      const match = ev.coordinators.find(
        (c) => normalizeAdminName(c.name) === target
      );
      if (match) {
        canonicalName = match.name;
        break;
      }
    }
    if (!canonicalName) {
      return {
        ok: false,
        error: "Coordinator name not matched to any event. Check admin-credentials.txt.",
      };
    }
    return {
      ok: true,
      session: {
        name: canonicalName,
        role,
        loggedInAt: new Date().toISOString(),
      },
    };
  }

  return {
    ok: true,
    session: {
      name: trimmed,
      role,
      loggedInAt: new Date().toISOString(),
    },
  };
}

export async function authenticateAdminWithBackend(
  role: AdminRole,
  rawName: string,
  passcode: string
): Promise<{ ok: true; session: AdminSession } | { ok: false; error: string }> {
  if (!isProtectedBackendRequired()) {
    return authenticateAdmin(role, rawName, passcode);
  }
  const res = await callBackendApi<{
    token?: string;
    session?: AdminSession;
  }>("admin_login", { role, name: rawName, passcode });
  if (res.ok && res.data?.token && res.data?.session) {
    setApiToken(res.data.token);
    return { ok: true, session: res.data.session };
  }
  if (res.status === 401 || res.status === 403) {
    return { ok: false, error: res.error || "Authentication failed." };
  }
  return { ok: false, error: res.error || "Backend authentication service unavailable." };
}

export async function logoutBackendSession(): Promise<void> {
  if (getApiToken()) {
    await callBackendApi("logout");
    setApiToken(null);
  }
}

export function getEventsForAdmin(admin: AdminSession): EventItem[] {
  if (admin.role === "Admin" || admin.role === "Faculty") return eventsData;
  const target = normalizeAdminName(admin.name);
  return eventsData.filter((ev) =>
    ev.coordinators.some((c) => normalizeAdminName(c.name) === target)
  );
}

export function getFacultyAdminNames(): string[] {
  return teamData
    .filter((m) => m.group === "Faculty Coordinators")
    .map((m) => m.name);
}

export interface CoordinatorOption {
  name: string;
  eventsLabel: string;
}

export function getCoordinatorAdminOptions(): CoordinatorOption[] {
  const map = new Map<string, { name: string; events: string[] }>();
  for (const ev of eventsData) {
    for (const coord of ev.coordinators) {
      const key = normalizeAdminName(coord.name);
      const existing = map.get(key);
      if (!existing) {
        map.set(key, { name: coord.name, events: [ev.title] });
      } else if (!existing.events.includes(ev.title)) {
        existing.events.push(ev.title);
      }
    }
  }
  return Array.from(map.values()).map((c) => ({
    name: c.name,
    eventsLabel: c.events.join(", "),
  }));
}

export function readAdminSession(): AdminSession | null {
  try {
    window.localStorage.removeItem(ADMIN_SESSION_KEY);
    const raw = window.sessionStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdminSession;
    return parsed?.name && parsed?.role ? parsed : null;
  } catch {
    return null;
  }
}

export function writeAdminSession(session: AdminSession | null): void {
  try {
    window.localStorage.removeItem(ADMIN_SESSION_KEY);
    if (!session) {
      window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } else {
      window.sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadScoreStore(): ScoreStoreMap {
  try {
    const raw = window.localStorage.getItem(SCORES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as ScoreStoreMap;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveScoreStore(store: ScoreStoreMap): void {
  try {
    window.localStorage.setItem(SCORES_STORAGE_KEY, JSON.stringify(store));
    window.dispatchEvent(new Event(SCORES_UPDATED_EVENT));
  } catch {
    // Ignore storage errors
  }
  void pushScoreStoreToSupabase(store);
}

export async function pushScoreStoreToSupabase(store: ScoreStoreMap): Promise<void> {
  if (getApiToken()) {
    for (const sheet of Object.values(store)) {
      await callBackendApi("scores_upsert", {
        eventSlug: sheet.eventSlug,
        published: Boolean(sheet.published),
        entries: sheet.entries ?? [],
      });
    }
    return;
  }
  if (isProtectedBackendRequired()) return;
  const supabase = getSupabaseClient();
  if (!supabase) return;
  const rows = Object.values(store).map((sheet) => ({
    event_slug: sheet.eventSlug,
    published: Boolean(sheet.published),
    entries: sheet.entries ?? [],
    updated_by: sheet.updatedBy ?? null,
    updated_at: sheet.updatedAt || new Date().toISOString(),
    published_at: sheet.publishedAt ?? null,
  }));
  if (rows.length === 0) return;
  try {
    await supabase.from("event_results").upsert(rows, { onConflict: "event_slug" });
  } catch {
    // Graceful fallback to localStorage
  }
}

let lastScoreSyncAt = 0;
let inFlightScoreSync: Promise<ScoreStoreMap | null> | null = null;
const SCORE_SYNC_TTL_MS = 30_000;

export async function syncScoresFromSupabase(force = false): Promise<ScoreStoreMap | null> {
  const now = Date.now();
  if (!force && inFlightScoreSync) return inFlightScoreSync;
  if (!force && now - lastScoreSyncAt < SCORE_SYNC_TTL_MS) {
    return loadScoreStore();
  }

  const run = (async () => {
  type ScoreRow = {
    event_slug: string;
    published: boolean;
    entries: TeamScoreEntry[];
    updated_by?: string | null;
    updated_at?: string | null;
    published_at?: string | null;
  };
  const token = getApiToken();
  const apiRes = await callBackendApi<{ results?: ScoreRow[] }>(
    token ? "scores_list" : "public_published_results"
  );

  let rows: ScoreRow[] | null =
    apiRes.ok && Array.isArray(apiRes.data?.results) ? apiRes.data.results : null;

  if (!rows) {
    const supabase = getSupabaseClient();
    if (!supabase) return null;
    try {
      const { data, error } = await supabase.from("event_results").select("*");
      if (error || !Array.isArray(data)) return null;
      rows = data as ScoreRow[];
    } catch {
      return null;
    }
  }

  if (!rows) return null;
  const local = loadScoreStore();
  const merged: ScoreStoreMap = { ...local };
  for (const row of rows) {
    if (!row.event_slug) continue;
    merged[row.event_slug] = {
      eventSlug: row.event_slug,
      published: Boolean(row.published),
      entries: Array.isArray(row.entries) ? row.entries : [],
      updatedBy: row.updated_by ?? undefined,
      updatedAt: row.updated_at ?? new Date().toISOString(),
      publishedAt: row.published_at ?? undefined,
    };
  }
  window.localStorage.setItem(SCORES_STORAGE_KEY, JSON.stringify(merged));
  window.dispatchEvent(new Event(SCORES_UPDATED_EVENT));
  lastScoreSyncAt = Date.now();
  return merged;
  })();

  inFlightScoreSync = run;
  try {
    return await run;
  } finally {
    inFlightScoreSync = null;
  }
}

export function autoRankEntries(
  entries: TeamScoreEntry[],
  eventSlug?: string
): TeamScoreEntry[] {
  if (eventSlug === "the-literary-escape-room") {
    const sorted = [...entries].sort((a, b) => {
      const cluesA = Number(a.rubrics?.[0] ?? 0);
      const cluesB = Number(b.rubrics?.[0] ?? 0);
      if (cluesB !== cluesA) return cluesB - cluesA;
      const timeA = Number(a.rubrics?.[2] ?? 0) + Number(a.rubrics?.[3] ?? 0);
      const timeB = Number(b.rubrics?.[2] ?? 0) + Number(b.rubrics?.[3] ?? 0);
      const effA = timeA > 0 ? timeA : Number.POSITIVE_INFINITY;
      const effB = timeB > 0 ? timeB : Number.POSITIVE_INFINITY;
      return effA - effB;
    });
    return sorted.map((entry, idx) => {
      const clues = Number(entry.rubrics?.[0] ?? 0);
      const time = Number(entry.rubrics?.[2] ?? 0) + Number(entry.rubrics?.[3] ?? 0);
      const hasActivity = clues > 0 || time > 0;
      return {
        ...entry,
        rank:
          idx === 0 && hasActivity
            ? 1
            : idx === 1 && hasActivity
              ? 2
              : idx === 2 && hasActivity
                ? 3
                : null,
      };
    });
  }
  const sorted = [...entries].sort((a, b) => b.score - a.score);
  return sorted.map((entry, idx) => ({
    ...entry,
    rank: idx === 0 && entry.score > 0 ? 1 : idx === 1 && entry.score > 0 ? 2 : idx === 2 && entry.score > 0 ? 3 : null,
  }));
}

export interface PublishedEventResult {
  event: EventItem;
  sheet: EventScoreSheet;
  sortedEntries: TeamScoreEntry[];
}

export function getPublishedEventResults(store: ScoreStoreMap): PublishedEventResult[] {
  const results: PublishedEventResult[] = [];
  for (const ev of eventsData) {
    const sheet = store[ev.slug];
    if (!sheet || !sheet.published || sheet.entries.length === 0) continue;
    const sortedEntries = [...sheet.entries].sort((a, b) => {
      if (a.rank && b.rank) return a.rank - b.rank;
      if (a.rank) return -1;
      if (b.rank) return 1;
      return b.score - a.score;
    });
    results.push({ event: ev, sheet, sortedEntries });
  }
  return results;
}

export interface CollegeStanding {
  collegeName: string;
  trophyPoints: number;
  totalScore: number;
  firstCount: number;
  secondCount: number;
  thirdCount: number;
  eventsScored: number;
}

export function getCollegeLeaderboard(store: ScoreStoreMap): CollegeStanding[] {
  const map = new Map<string, CollegeStanding>();
  const published = getPublishedEventResults(store);

  for (const { sortedEntries } of published) {
    for (const entry of sortedEntries) {
      const key = (entry.collegeName || "Independent").trim().toLowerCase();
      let row = map.get(key);
      if (!row) {
        row = {
          collegeName: (entry.collegeName || "Independent").trim(),
          trophyPoints: 0,
          totalScore: 0,
          firstCount: 0,
          secondCount: 0,
          thirdCount: 0,
          eventsScored: 0,
        };
        map.set(key, row);
      }
      row.totalScore += Number(entry.score) || 0;
      row.eventsScored += 1;
      if (entry.rank === 1) {
        row.firstCount += 1;
        row.trophyPoints += RANK_POINTS[1];
      } else if (entry.rank === 2) {
        row.secondCount += 1;
        row.trophyPoints += RANK_POINTS[2];
      } else if (entry.rank === 3) {
        row.thirdCount += 1;
        row.trophyPoints += RANK_POINTS[3];
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    if (b.trophyPoints !== a.trophyPoints) return b.trophyPoints - a.trophyPoints;
    if (b.firstCount !== a.firstCount) return b.firstCount - a.firstCount;
    return b.totalScore - a.totalScore;
  });
}
