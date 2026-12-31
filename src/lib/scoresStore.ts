import { collegeResolver, type CollegeGroup } from "../../supabase/functions/_shared/colleges";
import { standings, type Attempt } from "./connectX";
import { eventsData, type EventItem } from "@/data/events";
import { teamData } from "@/data/team";
import { getSupabaseClient } from "@/lib/supabase";
import { callBackendApi, getApiToken, isProtectedBackendRequired, setApiToken } from "@/lib/backendApi";

export type AdminRole = "Admin" | "Faculty" | "Coordinator";

export const MASTER_ADMIN_ID = "imxeus@gmail.com";

export interface AdminSession {
  name: string;
  role: AdminRole;
  loggedInAt: string;
  assignedEvents?: string[];
}

export interface TeamScoreEntry {
  absent?: boolean;
  attempts?: Attempt[];
  suddenDeath?: number;
  verified?: boolean;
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

const ADMIN_SESSION_KEY = "traces_admin_session_v1";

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
  if (!clean || isProtectedBackendRequired()) return false;
  const envVal =
    role === "Faculty"
      ? (import.meta.env.VITE_ADMIN_FACULTY_PASSCODE as string | undefined)
      : (import.meta.env.VITE_ADMIN_COORD_PASSCODE as string | undefined);
  const expected = envVal?.trim();
  if (!expected) return false;
  return expected.toLowerCase() === clean.toLowerCase();
}

export function verifyMasterAdminPasscode(passcode: string): boolean {
  const clean = passcode.trim();
  if (!clean || isProtectedBackendRequired()) return false;
  const expected = (import.meta.env.VITE_MASTER_ADMIN_PASSCODE as string | undefined)?.trim();
  if (!expected) return false;
  return expected === clean;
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
  if (Array.isArray(admin.assignedEvents)) {
    return eventsData.filter(ev => admin.assignedEvents!.includes(ev.slug));
  }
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

// Only save edited sheets. Unrelated events may have been changed by other juries.
export async function saveScoreStore(before: ScoreStoreMap, after: ScoreStoreMap): Promise<boolean> {
  const changes = Object.entries(after).filter(([slug, sheet]) => before[slug] !== sheet).map(([, sheet]) => sheet);
  for (const slug of Object.keys(before)) {
    if (!after[slug]) changes.push({ eventSlug: slug, entries: [], published: false, updatedAt: new Date().toISOString() });
  }
  if (getApiToken()) {
    for (const sheet of changes) {
      const result = await callBackendApi("scores_upsert", {
        eventSlug: sheet.eventSlug, published: sheet.published, entries: sheet.entries,
      });
      if (!result.ok) return false;
    }
    return true;
  }
  if (isProtectedBackendRequired()) return false;
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  const rows = changes.map(sheet => ({
    event_slug: sheet.eventSlug, published: Boolean(sheet.published), entries: sheet.entries,
    updated_by: sheet.updatedBy ?? null, updated_at: sheet.updatedAt || new Date().toISOString(),
    published_at: sheet.publishedAt ?? null,
  }));
  if (!rows.length) return true;
  const { data, error } = await supabase.from("event_results").upsert(rows, { onConflict: "event_slug" }).select("event_slug");
  return !error && data?.length === rows.length;
}

export async function syncScoresFromSupabase(assigned?: Set<string>): Promise<ScoreStoreMap | null> {
  type ScoreRow = {
    event_slug: string;
    published: boolean;
    entries: TeamScoreEntry[];
    updated_by?: string | null;
    updated_at?: string | null;
    published_at?: string | null;
  };
  let rows: ScoreRow[];
  if (isProtectedBackendRequired() || getApiToken()) {
    const result = await callBackendApi<{ results?: ScoreRow[] }>(
      assigned ? "scores_list" : "public_published_results"
    );
    if (!result.ok || !Array.isArray(result.data?.results)) return null;
    rows = result.data.results;
  } else {
    const db = getSupabaseClient();
    if (!db) return null;
    const query = db.from("event_results").select("*");
    const { data, error } = await (assigned ? query.in("event_slug", [...assigned]) : query.eq("published", true));
    if (error || !Array.isArray(data)) return null;
    rows = data;
  }
  const merged: ScoreStoreMap = {};
  for (const row of rows) {
    if (!row.event_slug || (assigned ? !assigned.has(row.event_slug) : !row.published)) continue;
    merged[row.event_slug] = {
      eventSlug: row.event_slug,
      published: Boolean(row.published),
      entries: Array.isArray(row.entries) ? row.entries : [],
      updatedBy: row.updated_by ?? undefined,
      updatedAt: row.updated_at ?? new Date().toISOString(),
      publishedAt: row.published_at ?? undefined,
    };
  }
  return merged;
}

export function calcTleR1Total(rubrics?: number[]): number {
  return (
    (Number(rubrics?.[0]) || 0) * 2 +
    (Number(rubrics?.[1]) || 0) * 10 +
    (Number(rubrics?.[2]) || 0) * 7 +
    (Number(rubrics?.[3]) || 0) * 5 +
    (Number(rubrics?.[4]) || 0) * 3
  );
}

// Encoded turn state in rubrics[5..7] (non-negative so normalizeRubrics preserves negative points):
// 0 = unset, 1 = SAFE Correct (+5), 2 = SAFE Incorrect (0),
// 3 = RISK Correct (+10), 4 = RISK Incorrect (-5),
// 5 = DANGER Correct (+20), 6 = DANGER Incorrect (-10)
export function tleTurnPoints(code?: number): number {
  switch (Number(code) || 0) {
    case 1: return 5;
    case 2: return 0;
    case 3: return 10;
    case 4: return -5;
    case 5: return 20;
    case 6: return -10;
    default: return 0;
  }
}

export function calcTleR2Total(rubrics?: number[]): number {
  return (
    tleTurnPoints(rubrics?.[5]) +
    tleTurnPoints(rubrics?.[6]) +
    tleTurnPoints(rubrics?.[7])
  );
}

export function calcTleCumulativeTotal(rubrics?: number[]): number {
  return calcTleR1Total(rubrics) + calcTleR2Total(rubrics);
}

export function autoRankEntries(
  entries: TeamScoreEntry[],
  eventSlug?: string
): TeamScoreEntry[] {
  const present = entries.filter(e => !e.absent);
  const absent = entries.filter(e => e.absent).map(e => ({ ...e, rank: null }));
  return [...rankPresentEntries(present, eventSlug), ...absent];
}

function rankPresentEntries(entries: TeamScoreEntry[], eventSlug?: string): TeamScoreEntry[] {
  if (eventSlug === "connect-x") return standings(entries).map(row => row.entry);
  if (eventSlug === "think-like-eleven") {
    const sorted = [...entries].sort((a, b) => {
      const cumDiff = calcTleCumulativeTotal(b.rubrics) - calcTleCumulativeTotal(a.rubrics);
      if (cumDiff !== 0) return cumDiff;
      return calcTleR1Total(b.rubrics) - calcTleR1Total(a.rubrics);
    });
    return sorted.map((entry, idx) => {
      const cum = calcTleCumulativeTotal(entry.rubrics);
      const hasActivity = cum !== 0 || [0,1,2,3,4,5,6,7].some((i) => (Number(entry.rubrics?.[i]) || 0) > 0);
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
  if (eventSlug === "wall-painting") {
    const r1Sum = (e: TeamScoreEntry) =>
      [0, 1, 2, 3].reduce((sum, i) => sum + (Number(e.rubrics?.[i]) || 0), 0);
    const r2Sum = (e: TeamScoreEntry) =>
      [4, 5, 6, 7, 8].reduce((sum, i) => sum + (Number(e.rubrics?.[i]) || 0), 0);
    const hasAnyR2 = entries.some((e) => r2Sum(e) > 0);
    const sorted = [...entries].sort((a, b) => {
      if (hasAnyR2) {
        const diff = r2Sum(b) - r2Sum(a);
        if (diff !== 0) return diff;
      }
      return r1Sum(b) - r1Sum(a);
    });
    return sorted.map((entry, idx) => {
      const val = hasAnyR2 ? r2Sum(entry) : r1Sum(entry);
      return {
        ...entry,
        rank:
          idx === 0 && val > 0
            ? 1
            : idx === 1 && val > 0
              ? 2
              : idx === 2 && val > 0
                ? 3
                : null,
      };
    });
  }
  if (eventSlug === "the-word-rush") {
    const stationSum = (e: TeamScoreEntry) =>
      [0, 1, 2, 3, 4].reduce((sum, i) => sum + (Number(e.rubrics?.[i]) || 0), 0);
    const totalTime = (e: TeamScoreEntry) =>
      (Number(e.rubrics?.[5]) || 0) + (Number(e.rubrics?.[6]) || 0);
    const sorted = [...entries].sort((a, b) => {
      const sa = stationSum(a);
      const sb = stationSum(b);
      if (sb !== sa) return sb - sa;
      const ta = totalTime(a);
      const tb = totalTime(b);
      const effA = ta > 0 ? ta : Number.POSITIVE_INFINITY;
      const effB = tb > 0 ? tb : Number.POSITIVE_INFINITY;
      return effA - effB;
    });
    return sorted.map((entry, idx) => {
      const hasActivity = stationSum(entry) > 0 || totalTime(entry) > 0;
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
    const sortedEntries = sheet.entries.filter(e => !e.absent).sort((a, b) => {
      if (a.rank && b.rank) return a.rank - b.rank;
      if (a.rank) return -1;
      if (b.rank) return 1;
      return b.score - a.score;
    });
    if (sortedEntries.length) results.push({ event: ev, sheet, sortedEntries });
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

export function getCollegeLeaderboard(store: ScoreStoreMap, groups: CollegeGroup[] = []): CollegeStanding[] {
  const resolve = collegeResolver(groups);
  const map = new Map<string, CollegeStanding>();
  const published = getPublishedEventResults(store);

  for (const { sortedEntries } of published) {
    // Each entry represents one solo performer or one team, regardless of roster size.
    const averages = new Map<string, { points: number; count: number }>();
    for (const entry of sortedEntries) {
      const { key, name } = resolve(entry.collegeName);
      let row = map.get(key);
      if (!row) {
        row = {
          collegeName: name,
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
      const event = averages.get(key) ?? { points: 0, count: 0 };
      event.count++;
      if (entry.rank) event.points += RANK_POINTS[entry.rank] ?? 0;
      averages.set(key, event);
      if (entry.rank === 1) {
        row.firstCount += 1;
      } else if (entry.rank === 2) {
        row.secondCount += 1;
      } else if (entry.rank === 3) {
        row.thirdCount += 1;
      }
    }
    for (const [key, event] of averages) {
      const row = map.get(key)!;
      row.eventsScored++;
      row.trophyPoints += event.points / event.count;
    }
  }

  // Round once after adding all event averages, before comparing displayed totals.
  for (const row of map.values()) row.trophyPoints = Number(row.trophyPoints.toFixed(2));
  return Array.from(map.values()).sort((a, b) => {
    if (b.trophyPoints !== a.trophyPoints) return b.trophyPoints - a.trophyPoints;
    if (b.firstCount !== a.firstCount) return b.firstCount - a.firstCount;
    return b.totalScore - a.totalScore;
  });
}
