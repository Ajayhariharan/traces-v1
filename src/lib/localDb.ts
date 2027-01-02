import { collegeResolver, type CollegeGroup } from "../../supabase/functions/_shared/colleges";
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
  email?: string | null;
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

export function lockedRegistrations(rows: SupabaseParticipantRow[]): LockedRegistrationMap {
  const records: LockedRegistrationMap = {};
  for (const row of rows) {
    // Team confirmations are independent of the participant's solo cart.
    const lockedSlugs = (row.selected_events ?? []).filter(slug =>
      row.is_locked || eventsData.some(e => e.slug === slug && e.mode !== "solo")
    );
    if (!row.is_locked && !lockedSlugs.length) continue;
    const id = row.participant_id.trim().toUpperCase();
    records[id] = {
      participantId: id, fullName: row.full_name, collegeName: row.college_name,
      department: row.department ?? "", yearOfStudy: row.year_of_study ?? "",
      teamName: row.team_name || `${row.full_name} (${id})`, teamMembers: row.team_members ?? [],
      lockedSlugs, lockedAt: row.locked_at ?? "",
      maskedMobile: row.mobile ?? "", gender: row.gender ?? undefined,
      sheetEventTitles: row.sheet_event_titles ?? [],
      accommodationRequired: row.accommodation_required ?? undefined,
      paymentStatus: row.payment_status ?? undefined,
    };
  }
  return records;
}

export async function readSelf(id: string): Promise<LoggedInParticipant> {
  let row: SupabaseParticipantRow | null | undefined;
  if (getApiToken()) {
    const response = await callBackendApi<{ participant: SupabaseParticipantRow }>("participant_read_self");
    if (response.status === 401) throw new Error("SESSION_EXPIRED");
    row = response.data?.participant;
  } else if (isProtectedBackendRequired()) {
    throw new Error("SESSION_EXPIRED");
  } else {
    const result = await getSupabaseClient()?.from("participants")
      .select("participant_id,full_name,college_name,gender,department,year_of_study,mobile,team_name,team_members,sheet_event_titles,selected_events,is_locked,accommodation_required,payment_status")
      .eq("participant_id", id).maybeSingle();
    row = result?.data;
  }
  if (!row || row.participant_id !== id) throw new Error("Profile unavailable");
  return {
    participantId: id, fullName: row.full_name, collegeName: row.college_name,
    department: row.department ?? "", yearOfStudy: row.year_of_study ?? "",
    email: row.email ?? undefined,
    gender: row.gender ?? undefined, maskedMobile: row.mobile || "Not provided",
    teamName: row.team_name ?? undefined, teamMembers: row.team_members ?? [],
    eventTitles: row.sheet_event_titles ?? [], selectedEvents: row.selected_events ?? [],
    isLocked: row.is_locked, accommodationRequired: row.accommodation_required ?? "",
    paymentStatus: row.payment_status ?? "",
  };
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
  if (getApiToken() || isProtectedBackendRequired()) throw new Error("Participants unavailable");
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Database unavailable.");
  const { data, error } = await supabase.from("participants").select("*").order("college_name", { ascending: true });
  if (error || !Array.isArray(data)) throw new Error("Could not load participants.");
  return data;
}

async function updateParticipant(id: string, patch: Record<string, unknown>) {
  if (getApiToken()) {
    const result = await callBackendApi("admin_save_participant", { participantId: id, patch });
    if (result.ok) return;
  } else if (!isProtectedBackendRequired()) {
    const result = await getSupabaseClient()?.from("participants").update(patch)
      .eq("participant_id", id).select("participant_id").single();
    if (result?.data?.participant_id === id) return;
  }
  throw new Error("Could not save participant.");
}

export async function adminSaveParticipantRecord(record: LockedParticipantRecord) {
  await updateParticipant(record.participantId, {
    full_name: record.fullName, college_name: record.collegeName, mobile: record.maskedMobile,
    department: record.department, year_of_study: record.yearOfStudy, team_name: record.teamName,
    ...(record.dob ? { dob: record.dob } : {}),
    selected_events: record.lockedSlugs, is_locked: true, locked_at: record.lockedAt,
    updated_at: new Date().toISOString(),
  });
  return record;
}

export async function adminUnlockParticipantRecord(id: string) {
  await updateParticipant(id, { is_locked: false, locked_at: null, updated_at: new Date().toISOString() });
}

export async function adminDeleteParticipantRecord(id: string): Promise<{ deletedTeams: number }> {
  const cleanId = id.trim().toUpperCase();
  if (!cleanId) throw new Error("Participant ID is required.");

  if (getApiToken()) {
    const res = await callBackendApi<{ deletedTeams?: number }>("admin_delete_participant", {
      participantId: cleanId,
    });
    if (res.ok) return { deletedTeams: Number(res.data?.deletedTeams ?? 0) };
    throw new Error(res.error || "Could not delete participant.");
  }

  if (isProtectedBackendRequired()) {
    throw new Error("Master Admin session required to delete participants.");
  }

  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Database unavailable.");

  // Disband any teams led by this participant and detach teammates
  const { data: ledTeams } = await supabase
    .from("teams")
    .select("id")
    .eq("leader_id", cleanId);
  const ledTeamIds = (ledTeams ?? []).map((t) => String((t as { id: string }).id));
  for (const teamId of ledTeamIds) {
    await supabase
      .from("participants")
      .update({ team_id: null, team_role: null, team_name: null, team_members: [] })
      .eq("team_id", teamId);
    await supabase.from("team_members").delete().eq("team_id", teamId);
    await supabase.from("teams").delete().eq("id", teamId);
  }

  // Remove any remaining team memberships for this participant
  await supabase.from("team_members").delete().eq("participant_id", cleanId);

  // Delete the participant record itself
  const { error } = await supabase.from("participants").delete().eq("participant_id", cleanId);
  if (error) throw new Error(error.message || "Could not delete participant.");
  return { deletedTeams: ledTeamIds.length };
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
  db: LockedRegistrationMap, groups: CollegeGroup[] = []
): CollegeRegistrationGroup[] {
  const resolve = collegeResolver(groups);
  const collegeMap = new Map<
    string,
    { collegeName: string; teams: Map<string, LockedParticipantRecord[]> }
  >();

  for (const rec of Object.values(db)) {
    const { key: colKey, name } = resolve(rec.collegeName);
    let col = collegeMap.get(colKey);
    if (!col) {
      col = { collegeName: name, teams: new Map() };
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
