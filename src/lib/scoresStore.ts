import { eventsData, type EventItem } from "@/data/events";

export type AdminRole = "Faculty" | "Coordinator";

export interface AdminSession {
  name: string;
  role: AdminRole;
  loggedInAt: string;
}

export interface TeamScoreEntry {
  id: string;
  teamName: string;
  collegeName: string;
  score: number;
  rank: 1 | 2 | 3 | null;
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

export function verifyAdminPasscode(role: AdminRole, passcode: string): boolean {
  const clean = passcode.trim();
  if (!clean) return false;
  const expected =
    role === "Faculty"
      ? (import.meta.env.VITE_ADMIN_FACULTY_PASSCODE as string | undefined)
      : (import.meta.env.VITE_ADMIN_COORD_PASSCODE as string | undefined);
  if (!expected || !expected.trim()) return false;
  return expected.trim().toLowerCase() === clean.toLowerCase();
}

export function readAdminSession(): AdminSession | null {
  try {
    const raw = window.localStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdminSession;
    return parsed?.name && parsed?.role ? parsed : null;
  } catch {
    return null;
  }
}

export function writeAdminSession(session: AdminSession | null): void {
  try {
    if (!session) {
      window.localStorage.removeItem(ADMIN_SESSION_KEY);
    } else {
      window.localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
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
}

export function autoRankEntries(entries: TeamScoreEntry[]): TeamScoreEntry[] {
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
