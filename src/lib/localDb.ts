import type { LoggedInParticipant } from "@/components/LoginModal";

export interface LockedParticipantRecord {
  participantId: string;
  fullName: string;
  collegeName: string;
  teamName: string;
  department: string;
  yearOfStudy: string;
  gender?: string;
  maskedMobile: string;
  lockedSlugs: string[];
  lockedAt: string;
}

export type LockedRegistrationMap = Record<string, LockedParticipantRecord>;

const LOCKED_DB_KEY = "traces_locked_registrations_v1";
export const LOCKED_DB_UPDATED_EVENT = "traces-locked-db-updated";

export function loadLockedDb(): LockedRegistrationMap {
  try {
    const raw = window.localStorage.getItem(LOCKED_DB_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as LockedRegistrationMap;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveLockedDb(db: LockedRegistrationMap): void {
  try {
    window.localStorage.setItem(LOCKED_DB_KEY, JSON.stringify(db));
    window.dispatchEvent(new Event(LOCKED_DB_UPDATED_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function lockParticipantMissions(
  participant: LoggedInParticipant,
  selectedSlugs: string[]
): LockedParticipantRecord {
  const db = loadLockedDb();
  const teamName =
    participant.teamName?.trim() || `${participant.fullName} (${participant.participantId})`;
  const record: LockedParticipantRecord = {
    participantId: participant.participantId,
    fullName: participant.fullName,
    collegeName: participant.collegeName || "Participating College",
    teamName,
    department: participant.department,
    yearOfStudy: participant.yearOfStudy,
    gender: participant.gender,
    maskedMobile: participant.maskedMobile,
    lockedSlugs: [...selectedSlugs],
    lockedAt: new Date().toISOString(),
  };
  db[participant.participantId] = record;
  saveLockedDb(db);
  return record;
}

export function getLockedParticipantRecord(
  participantId: string
): LockedParticipantRecord | null {
  const db = loadLockedDb();
  return db[participantId] ?? null;
}

export interface CollegeTeamGroup {
  teamName: string;
  members: LockedParticipantRecord[];
  allSlugs: string[];
}

export interface CollegeRegistrationGroup {
  collegeName: string;
  teams: CollegeTeamGroup[];
  totalParticipants: number;
}

/**
 * Group all locked participants by College -> Teams (each college can have 1 or more teams).
 */
export function getLockedRegistrationsByCollege(
  db: LockedRegistrationMap
): CollegeRegistrationGroup[] {
  const collegeMap = new Map<
    string,
    { collegeName: string; teams: Map<string, LockedParticipantRecord[]> }
  >();

  for (const rec of Object.values(db)) {
    const colKey = rec.collegeName.trim().toLowerCase();
    let col = collegeMap.get(colKey);
    if (!col) {
      col = { collegeName: rec.collegeName.trim(), teams: new Map() };
      collegeMap.set(colKey, col);
    }
    const teamKey = rec.teamName.trim();
    const list = col.teams.get(teamKey) ?? [];
    list.push(rec);
    col.teams.set(teamKey, list);
  }

  return Array.from(collegeMap.values())
    .map((c) => {
      const teams: CollegeTeamGroup[] = Array.from(c.teams.entries()).map(
        ([teamName, members]) => {
          const slugSet = new Set<string>();
          for (const m of members) {
            for (const s of m.lockedSlugs) slugSet.add(s);
          }
          return { teamName, members, allSlugs: Array.from(slugSet) };
        }
      );
      return {
        collegeName: c.collegeName,
        teams,
        totalParticipants: teams.reduce((acc, t) => acc + t.members.length, 0),
      };
    })
    .sort((a, b) => a.collegeName.localeCompare(b.collegeName));
}

export interface LockedEventPerformer {
  key: string;
  teamName: string;
  collegeName: string;
  participantNames: string[];
  participantIds: string[];
}

/**
 * Return unique teams/participants who locked a given mission slug.
 * Groups teammates from the same college + teamName into one team performer row.
 */
export function getLockedPerformersForEvent(
  db: LockedRegistrationMap,
  eventSlug: string
): LockedEventPerformer[] {
  const map = new Map<string, LockedEventPerformer>();

  for (const rec of Object.values(db)) {
    if (!rec.lockedSlugs.includes(eventSlug)) continue;
    const key = `${rec.collegeName.trim().toLowerCase()}::${rec.teamName.trim().toLowerCase()}`;
    let group = map.get(key);
    if (!group) {
      group = {
        key,
        teamName: rec.teamName.trim(),
        collegeName: rec.collegeName.trim(),
        participantNames: [],
        participantIds: [],
      };
      map.set(key, group);
    }
    group.participantNames.push(rec.fullName);
    group.participantIds.push(rec.participantId);
  }

  return Array.from(map.values());
}
