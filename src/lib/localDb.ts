import type { LoggedInParticipant, TeamMemberSummary } from "@/components/LoginModal";
import { eventsData } from "@/data/events";
import { getSupabaseClient } from "@/lib/supabase";
import { callBackendApi, getApiToken, isProtectedBackendRequired } from "@/lib/backendApi";

export interface LockedParticipantRecord {
  participantId: string;
  fullName: string;
  dob?: string;
  collegeName: string;
  teamName: string;
  teamMembers?: TeamMemberSummary[];
  department: string;
  yearOfStudy: string;
  gender?: string;
  maskedMobile: string;
  sheetEventTitles?: string[];
  lockedSlugs: string[];
  lockedAt: string;
  accommodationRequired?: string;
  paymentStatus?: string;
}

export interface SupabaseParticipantRow {
  participant_id: string;
  full_name: string;
  dob?: string | null;
  mobile?: string | null;
  gender?: string | null;
  college_name: string;
  department?: string | null;
  year_of_study?: string | null;
  team_name?: string | null;
  team_members?: TeamMemberSummary[] | null;
  sheet_event_titles?: string[] | null;
  selected_events?: string[] | null;
  is_locked: boolean;
  locked_at?: string | null;
  accommodation_required?: string | null;
  payment_status?: string | null;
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
    teamMembers: participant.teamMembers,
    department: participant.department,
    yearOfStudy: participant.yearOfStudy,
    gender: participant.gender,
    maskedMobile: participant.maskedMobile,
    sheetEventTitles: participant.eventTitles,
    lockedSlugs: [...selectedSlugs],
    lockedAt: new Date().toISOString(),
    accommodationRequired: participant.accommodationRequired,
    paymentStatus: participant.paymentStatus,
  };
  db[participant.participantId] = record;
  saveLockedDb(db);
  void upsertParticipantToSupabase(record, true);
  return record;
}

export async function upsertParticipantToSupabase(
  record: LockedParticipantRecord,
  isLocked: boolean
): Promise<void> {
  if (getApiToken()) {
    const res = await callBackendApi("participant_save_solo", {
      selectedEvents: record.lockedSlugs,
      lock: isLocked,
    });
    if (res.ok) return;
  }
  if (isProtectedBackendRequired()) return;
  const supabase = getSupabaseClient();
  if (!supabase) return;
  try {
    await supabase.from("participants").upsert(
      {
        participant_id: record.participantId.trim().toUpperCase(),
        full_name: record.fullName,
        ...(record.dob ? { dob: record.dob } : {}),
        mobile: record.maskedMobile,
        gender: record.gender ?? null,
        college_name: record.collegeName,
        department: record.department,
        year_of_study: record.yearOfStudy,
        team_name: record.teamName,
        team_members: record.teamMembers ?? [],
        sheet_event_titles: record.sheetEventTitles ?? [],
        selected_events: record.lockedSlugs,
        is_locked: isLocked,
        locked_at: isLocked ? record.lockedAt || new Date().toISOString() : null,
        accommodation_required: record.accommodationRequired ?? null,
        payment_status: record.paymentStatus ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "participant_id" }
    );
  } catch {
    // Graceful fallback to localStorage
  }
}

export async function syncSelfParticipantFromSupabase(
  participantId: string
): Promise<LockedParticipantRecord | null> {
  const pid = participantId.trim().toUpperCase();
  if (!pid) return null;
  if (getApiToken()) {
    const res = await callBackendApi<{ participant?: SupabaseParticipantRow | null }>(
      "participant_read_self"
    );
    const row = res.data?.participant;
    if (res.ok && row) {
      const db = loadLockedDb();
      const updated: LockedParticipantRecord = {
        participantId: pid,
        fullName: row.full_name,
        dob: row.dob ?? db[pid]?.dob,
        collegeName: row.college_name,
        teamName: row.team_name ?? `${row.full_name} (${pid})`,
        teamMembers: Array.isArray(row.team_members) ? row.team_members : db[pid]?.teamMembers,
        department: row.department ?? "",
        yearOfStudy: row.year_of_study ?? "",
        gender: row.gender ?? db[pid]?.gender,
        maskedMobile: row.mobile ?? db[pid]?.maskedMobile ?? "",
        sheetEventTitles: Array.isArray(row.sheet_event_titles) ? row.sheet_event_titles : db[pid]?.sheetEventTitles,
        lockedSlugs: Array.isArray(row.selected_events) ? row.selected_events : [],
        lockedAt: row.locked_at ?? new Date().toISOString(),
        accommodationRequired: row.accommodation_required ?? db[pid]?.accommodationRequired,
        paymentStatus: row.payment_status ?? db[pid]?.paymentStatus,
      };
      if (row.is_locked) {
        db[pid] = updated;
        saveLockedDb(db);
        return updated;
      }
      if (db[pid]) {
        delete db[pid];
        saveLockedDb(db);
      }
    }
    return getLockedParticipantRecord(pid);
  }
  return getLockedParticipantRecord(pid);
}

export async function syncParticipantsFromSupabase(): Promise<SupabaseParticipantRow[]> {
  if (getApiToken()) {
    const res = await callBackendApi<{ participants?: SupabaseParticipantRow[] }>(
      "admin_list_participants"
    );
    if (res.ok && Array.isArray(res.data?.participants)) {
      return res.data.participants;
    }
  }
  if (isProtectedBackendRequired()) return [];
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  try {
    const [{ data, error }, { data: teamsData }, { data: membersData }] = await Promise.all([
      supabase.from("participants").select("*").order("college_name", { ascending: true }),
      supabase.from("teams").select("*"),
      supabase.from("team_members").select("*"),
    ]);
    if (error || !Array.isArray(data)) return [];

    const teamsById = new Map<
      string,
      { teamName: string; selectedEvents: string[]; isLocked: boolean }
    >();
    if (Array.isArray(teamsData)) {
      for (const t of teamsData as Array<{
        id: string;
        team_name: string;
        selected_events?: string[] | null;
        is_locked?: boolean;
      }>) {
        teamsById.set(String(t.id), {
          teamName: String(t.team_name),
          selectedEvents: Array.isArray(t.selected_events) ? t.selected_events : [],
          isLocked: Boolean(t.is_locked),
        });
      }
    }

    const memberTeamMap = new Map<string, string>();
    if (Array.isArray(membersData)) {
      for (const m of membersData as Array<{ participant_id: string; team_id: string }>) {
        memberTeamMap.set(String(m.participant_id).trim().toUpperCase(), String(m.team_id));
      }
    }

    const rows = (data as SupabaseParticipantRow[]).map((r) => {
      const pid = r.participant_id.trim().toUpperCase();
      const teamId = memberTeamMap.get(pid);
      const teamInfo = teamId ? teamsById.get(teamId) : undefined;
      if (!teamInfo) return r;
      const personal = Array.isArray(r.selected_events) ? r.selected_events : [];
      const teamOnlyEvents = teamInfo.selectedEvents.filter((slug) => {
        const ev = eventsData.find((e) => e.slug === slug);
        return ev ? ev.mode === "team" || ev.mode === "both" : false;
      });
      const mergedEvents = Array.from(new Set([...personal, ...teamOnlyEvents]));
      return {
        ...r,
        team_name: teamInfo.teamName,
        selected_events: mergedEvents,
        is_locked: Boolean(r.is_locked),
      };
    });

    const db = loadLockedDb();
    const supabaseIds = new Set<string>();
    let changed = false;
    for (const r of rows) {
      const pid = r.participant_id.trim().toUpperCase();
      supabaseIds.add(pid);
      if (r.is_locked) {
        db[pid] = {
          participantId: pid,
          fullName: r.full_name,
          dob: r.dob ?? undefined,
          collegeName: r.college_name,
          teamName: r.team_name?.trim() || `${r.full_name} (${pid})`,
          teamMembers: Array.isArray(r.team_members) ? r.team_members : [],
          department: r.department ?? "",
          yearOfStudy: r.year_of_study ?? "",
          gender: r.gender ?? undefined,
          maskedMobile: r.mobile ?? "Not provided",
          sheetEventTitles: Array.isArray(r.sheet_event_titles) ? r.sheet_event_titles : [],
          lockedSlugs: Array.isArray(r.selected_events) ? r.selected_events : [],
          lockedAt: r.locked_at ?? new Date().toISOString(),
          accommodationRequired: r.accommodation_required ?? undefined,
          paymentStatus: r.payment_status ?? undefined,
        };
        changed = true;
      } else if (db[pid]) {
        delete db[pid];
        changed = true;
      }
    }
    for (const localPid of Object.keys(db)) {
      if (!supabaseIds.has(localPid.trim().toUpperCase())) {
        delete db[localPid];
        changed = true;
      }
    }
    if (changed) {
      saveLockedDb(db);
    }
    return rows;
  } catch {
    return [];
  }
}

export function getLockedParticipantRecord(
  participantId: string
): LockedParticipantRecord | null {
  const db = loadLockedDb();
  return db[participantId] ?? null;
}

export function adminSaveParticipantRecord(
  record: LockedParticipantRecord
): LockedParticipantRecord {
  const db = loadLockedDb();
  const normalizedId = record.participantId.trim().toUpperCase();
  const saved: LockedParticipantRecord = {
    ...record,
    participantId: normalizedId,
    fullName: record.fullName.trim() || normalizedId,
    collegeName: record.collegeName.trim() || "Participating College",
    teamName: record.teamName.trim() || `${record.fullName.trim() || normalizedId} (${normalizedId})`,
    department: record.department.trim(),
    yearOfStudy: record.yearOfStudy.trim(),
    maskedMobile: record.maskedMobile.trim() || "Not provided",
    lockedSlugs: Array.from(new Set(record.lockedSlugs)),
    lockedAt: record.lockedAt || new Date().toISOString(),
  };
  db[normalizedId] = saved;
  saveLockedDb(db);
  void upsertParticipantToSupabase(saved, true);
  try {
    window.localStorage.setItem(
      `traces_selected_missions_v2:${normalizedId}`,
      JSON.stringify(saved.lockedSlugs)
    );
  } catch {
    // Ignore storage errors
  }
  return saved;
}

export async function adminUnlockParticipantRecord(participantId: string): Promise<void> {
  const db = loadLockedDb();
  const normalizedId = participantId.trim().toUpperCase();
  if (db[normalizedId]) {
    delete db[normalizedId];
    saveLockedDb(db);
  }

  if (getApiToken()) {
    const res = await callBackendApi("admin_unlock_participant", {
      participantId: normalizedId,
    });
    if (res.ok) return;
  }
  if (isProtectedBackendRequired()) return;

  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      await supabase
        .from("participants")
        .update({
          is_locked: false,
          locked_at: null,
          updated_at: new Date().toISOString(),
        })
        .eq("participant_id", normalizedId);
    } catch {
      // Non-blocking
    }
  }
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
  members: Array<{
    participantId: string;
    fullName: string;
    collegeName: string;
  }>;
}

/**
 * Return unique teams/participants who locked a given mission slug.
 * Groups teammates sharing the same team name into one team performer row.
 */
export function getLockedPerformersForEvent(
  db: LockedRegistrationMap,
  eventSlug: string
): LockedEventPerformer[] {
  const map = new Map<string, LockedEventPerformer>();

  for (const rec of Object.values(db)) {
    if (!rec.lockedSlugs.includes(eventSlug)) continue;
    const pid = rec.participantId.trim().toUpperCase();
    const cleanTeam = rec.teamName.trim();
    const defaultSolo = `${rec.fullName.trim()} (${pid})`.toLowerCase();
    const isCustomTeam = Boolean(cleanTeam && cleanTeam.toLowerCase() !== defaultSolo);
    const key = isCustomTeam ? `team::${cleanTeam.toLowerCase()}` : `solo::${pid}`;
    let group = map.get(key);
    if (!group) {
      group = {
        key,
        teamName: cleanTeam || `${rec.fullName} (${pid})`,
        collegeName: rec.collegeName.trim(),
        participantNames: [],
        participantIds: [],
        members: [],
      };
      map.set(key, group);
    }
    if (!group.participantIds.includes(pid)) {
      group.participantNames.push(rec.fullName);
      group.participantIds.push(pid);
      group.members.push({
        participantId: pid,
        fullName: rec.fullName,
        collegeName: rec.collegeName.trim(),
      });
    }
  }

  return Array.from(map.values());
}
