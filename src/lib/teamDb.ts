import type { LoggedInParticipant } from "@/components/LoginModal";
import { eventsData } from "@/data/events";
import { recordAuditLog } from "@/lib/auditLog";
import { getSupabaseClient } from "@/lib/supabase";
import { callBackendApi, getApiToken, isProtectedBackendRequired } from "@/lib/backendApi";

export interface TeamMemberRecord {
  participantId: string;
  fullName: string;
  department?: string;
  yearOfStudy?: string;
  role: "leader" | "member";
  addedAt?: string;
}

export interface TeamRecord {
  id: string;
  teamName: string;
  leaderId: string;
  collegeName: string;
  selectedEvents: string[];
  isLocked: boolean;
  lockedAt?: string;
  members: TeamMemberRecord[];
}

export interface ResolvedParticipantInfo {
  participantId: string;
  fullName: string;
  collegeName: string;
  department?: string;
  yearOfStudy?: string;
}

const TEAM_CACHE_KEY = "traces_team_records_v1";
export const TEAM_UPDATED_EVENT = "traces-team-updated";

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value.trim()
  );
}

function readTeamCache(): Record<string, TeamRecord> {
  try {
    const raw = window.localStorage.getItem(TEAM_CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, TeamRecord>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeTeamCache(map: Record<string, TeamRecord>): void {
  try {
    window.localStorage.setItem(TEAM_CACHE_KEY, JSON.stringify(map));
    window.dispatchEvent(new Event(TEAM_UPDATED_EVENT));
  } catch {
    // Ignore storage errors
  }
}

function saveTeamToCache(team: TeamRecord): void {
  const cache = readTeamCache();
  cache[team.id] = team;
  writeTeamCache(cache);
}

function findCachedTeamForParticipant(participantId: string): TeamRecord | null {
  const pid = participantId.trim().toUpperCase();
  const cache = readTeamCache();
  for (const team of Object.values(cache)) {
    if (
      team.leaderId.toUpperCase() === pid ||
      team.members.some((m) => m.participantId.toUpperCase() === pid)
    ) {
      return team;
    }
  }
  return null;
}

export function isTeamEventSlug(slug: string): boolean {
  const ev = eventsData.find((e) => e.slug === slug);
  return Boolean(ev && ev.mode !== "solo");
}

export function isSoloEventSlug(slug: string): boolean {
  const ev = eventsData.find((e) => e.slug === slug);
  return ev?.mode === "solo";
}

/**
 * Combine the logged-in user's personal solo events with the team's team events.
 */
export function mergeSoloAndTeamSlugs(
  personalSlugs: string[],
  team: TeamRecord | null
): string[] {
  const soloOnly = personalSlugs.filter((slug) => isSoloEventSlug(slug));
  const teamOnly = (team?.selectedEvents ?? []).filter((slug) => isTeamEventSlug(slug));
  return Array.from(new Set([...soloOnly, ...teamOnly]));
}

/**
 * Check if a participant is already in ANY team (as leader or member).
 */
async function checkParticipantTeamConflict(
  rawPid: string
): Promise<{ ok: true; conflictTeamName: string | null } | { ok: false; error: string }> {
  const pid = rawPid.trim().toUpperCase();
  if (getApiToken()) {
    const res = await callBackendApi<{ conflictTeamName?: string | null }>(
      "team_check_conflict",
      { participantId: pid }
    );
    if (!res.ok) {
      return { ok: false, error: res.error || "Could not verify team membership status." };
    }
    return { ok: true, conflictTeamName: res.data?.conflictTeamName ?? null };
  }
  if (isProtectedBackendRequired()) {
    return { ok: false, error: "Sign in to verify team membership status." };
  }

  const supabase = getSupabaseClient();

  if (!supabase) {
    const cached = findCachedTeamForParticipant(pid);
    return { ok: true, conflictTeamName: cached ? cached.teamName : null };
  }

  try {
    const [{ data: memRows, error: memErr }, { data: leadRows, error: leadErr }] =
      await Promise.all([
        supabase.from("team_members").select("team_id").eq("participant_id", pid).limit(1),
        supabase.from("teams").select("id, team_name").eq("leader_id", pid).limit(1),
      ]);

    if (memErr || leadErr) {
      return { ok: false, error: "Could not verify team membership status. Please try again." };
    }

    if (Array.isArray(leadRows) && leadRows.length > 0) {
      return { ok: true, conflictTeamName: String(leadRows[0]!.team_name || "another team") };
    }

    if (Array.isArray(memRows) && memRows.length > 0) {
      const teamId = String(memRows[0]!.team_id);
      const { data: teamRow } = await supabase
        .from("teams")
        .select("team_name")
        .eq("id", teamId)
        .limit(1);
      const name =
        Array.isArray(teamRow) && teamRow[0]?.team_name
          ? String(teamRow[0].team_name)
          : "another team";
      return { ok: true, conflictTeamName: name };
    }

    return { ok: true, conflictTeamName: null };
  } catch {
    return { ok: false, error: "Could not verify team membership status. Please try again." };
  }
}

/**
 * Verify and look up a participant by BOTH TRACES ID and registered Gmail ID.
 */
export async function lookupParticipantById(
  rawParticipantId: string,
  rawEmail: string
): Promise<{ ok: true; participant: ResolvedParticipantInfo } | { ok: false; error: string }> {
  const pid = rawParticipantId.trim().toUpperCase();
  const email = rawEmail.trim().toLowerCase();
  if (!pid) {
    return { ok: false, error: "Enter the teammate's Participant TRACES ID." };
  }
  if (!email || !email.includes("@")) {
    return { ok: false, error: "Enter the teammate's registered Gmail ID." };
  }

  try {
    const res = await fetch("/api/lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "participant_info", participantId: pid, email }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      found?: boolean;
      participant?: ResolvedParticipantInfo;
      error?: string;
    };
    if (!res.ok || !json.found || !json.participant) {
      return {
        ok: false,
        error: json.error || "TRACES ID and Gmail ID do not match our registration records.",
      };
    }

    const conflict = await checkParticipantTeamConflict(pid);
    if (!conflict.ok) {
      return { ok: false, error: conflict.error };
    }
    if (conflict.conflictTeamName) {
      return {
        ok: false,
        error: `${json.participant.fullName} (${pid}) is already in team "${conflict.conflictTeamName}".`,
      };
    }

    return { ok: true, participant: json.participant };
  } catch {
    return {
      ok: false,
      error: `Could not verify "${pid}". Check your connection.`,
    };
  }
}

async function syncParticipantTeamColumnsInSupabase(
  team: TeamRecord,
  removedParticipantId?: string
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  const summaryMembers = team.members.map((m) => ({
    participantId: m.participantId,
    fullName: m.fullName,
    department: m.department,
    yearOfStudy: m.yearOfStudy,
    role: m.role,
  }));

  try {
    for (const m of team.members) {
      await supabase
        .from("participants")
        .update({
          team_id: team.id,
          team_name: team.teamName,
          team_role: m.role,
          team_members: summaryMembers,
          updated_at: new Date().toISOString(),
        })
        .eq("participant_id", m.participantId.toUpperCase());
    }
    if (removedParticipantId) {
      await supabase
        .from("participants")
        .update({
          team_id: null,
          team_name: null,
          team_role: null,
          team_members: [],
          updated_at: new Date().toISOString(),
        })
        .eq("participant_id", removedParticipantId.toUpperCase());
    }
  } catch {
    // Non-blocking sync
  }
}

/**
 * Fetch the active team for any participant (leader or member) from Supabase (with cache fallback).
 */
export async function fetchTeamForParticipant(
  participantId: string
): Promise<TeamRecord | null> {
  const pid = participantId.trim().toUpperCase();
  if (getApiToken()) {
    const res = await callBackendApi<{
      team?: (Record<string, unknown> & { team_members?: Array<Record<string, unknown>> }) | null;
    }>("team_read_self");
    if (res.ok) {
      const t = res.data?.team;
      if (!t) return null;
      return {
        id: String(t.id ?? ""),
        teamName: String(t.team_name ?? ""),
        leaderId: String(t.leader_id ?? ""),
        collegeName: String(t.college_name ?? ""),
        selectedEvents: Array.isArray(t.selected_events) ? (t.selected_events as string[]) : [],
        isLocked: Boolean(t.is_locked),
        lockedAt: typeof t.locked_at === "string" ? t.locked_at : undefined,
        members: Array.isArray(t.team_members)
          ? t.team_members.map((m) => ({
              participantId: String(m.participant_id ?? ""),
              fullName: String(m.full_name ?? "Participant"),
              department: typeof m.department === "string" ? m.department : undefined,
              yearOfStudy: typeof m.year_of_study === "string" ? m.year_of_study : undefined,
              role: m.role === "leader" ? "leader" : "member",
              addedAt: typeof m.added_at === "string" ? m.added_at : undefined,
            }))
          : [],
      };
    }
  }
  if (isProtectedBackendRequired()) {
    return findCachedTeamForParticipant(pid);
  }
  const supabase = getSupabaseClient();
  if (!supabase) {
    return findCachedTeamForParticipant(pid);
  }

  try {
    const { data: memberRow } = await supabase
      .from("team_members")
      .select("team_id")
      .eq("participant_id", pid)
      .maybeSingle();

    let teamId = memberRow?.team_id as string | undefined;

    if (!teamId) {
      const { data: leaderTeam } = await supabase
        .from("teams")
        .select("id")
        .eq("leader_id", pid)
        .maybeSingle();
      teamId = leaderTeam?.id as string | undefined;
    }

    if (!teamId) {
      // Supabase is online and confirmed this participant is not in any team — clear stale cache
      const cache = readTeamCache();
      let changed = false;
      for (const [id, t] of Object.entries(cache)) {
        if (
          t.leaderId.toUpperCase() === pid ||
          t.members.some((m) => m.participantId.toUpperCase() === pid)
        ) {
          delete cache[id];
          changed = true;
        }
      }
      if (changed) writeTeamCache(cache);
      return null;
    }

    const [{ data: teamRow }, { data: memberRows }] = await Promise.all([
      supabase.from("teams").select("*").eq("id", teamId).single(),
      supabase
        .from("team_members")
        .select("*")
        .eq("team_id", teamId)
        .order("added_at", { ascending: true }),
    ]);

    if (!teamRow) return findCachedTeamForParticipant(pid);

    const members: TeamMemberRecord[] = Array.isArray(memberRows)
      ? memberRows.map((m) => ({
          participantId: String(m.participant_id).toUpperCase(),
          fullName: String(m.full_name || m.participant_id),
          department: m.department ? String(m.department) : undefined,
          yearOfStudy: m.year_of_study ? String(m.year_of_study) : undefined,
          role: m.role === "leader" ? "leader" : "member",
          addedAt: m.added_at ? String(m.added_at) : undefined,
        }))
      : [];

    const team: TeamRecord = {
      id: String(teamRow.id),
      teamName: String(teamRow.team_name),
      leaderId: String(teamRow.leader_id).toUpperCase(),
      collegeName: String(teamRow.college_name || "Participating College"),
      selectedEvents: Array.isArray(teamRow.selected_events)
        ? (teamRow.selected_events as string[])
        : [],
      isLocked: Boolean(teamRow.is_locked),
      lockedAt: teamRow.locked_at ? String(teamRow.locked_at) : undefined,
      members,
    };

    saveTeamToCache(team);
    return team;
  } catch {
    return findCachedTeamForParticipant(pid);
  }
}

/**
 * Create a new team with the signed-in participant as Team Leader.
 */
export async function createTeamWithMembers(
  leader: LoggedInParticipant,
  teamName: string,
  initialMembers: ResolvedParticipantInfo[]
): Promise<{ ok: true; team: TeamRecord } | { ok: false; error: string }> {
  const cleanName = teamName.trim();
  if (!cleanName) {
    return { ok: false, error: "Please enter a Team Name." };
  }

  const leaderId = leader.participantId.trim().toUpperCase();
  const existing = await fetchTeamForParticipant(leaderId);
  if (existing) {
    return { ok: false, error: `You are already in team "${existing.teamName}".` };
  }

  const dedupedMembers = initialMembers.filter(
    (m) => m.participantId.trim().toUpperCase() !== leaderId
  );

  const leaderMember: TeamMemberRecord = {
    participantId: leaderId,
    fullName: leader.fullName,
    department: leader.department,
    yearOfStudy: leader.yearOfStudy,
    role: "leader",
    addedAt: new Date().toISOString(),
  };

  const otherMembers: TeamMemberRecord[] = dedupedMembers.map((m) => ({
    participantId: m.participantId.trim().toUpperCase(),
    fullName: m.fullName,
    department: m.department,
    yearOfStudy: m.yearOfStudy,
    role: "member",
    addedAt: new Date().toISOString(),
  }));

  const allMembers = [leaderMember, ...otherMembers];
  for (const m of allMembers) {
    const conflict = await checkParticipantTeamConflict(m.participantId);
    if (!conflict.ok) {
      return { ok: false, error: conflict.error };
    }
    if (conflict.conflictTeamName) {
      return {
        ok: false,
        error: `${m.fullName} (${m.participantId}) is already in team "${conflict.conflictTeamName}".`,
      };
    }
  }

  if (getApiToken()) {
    const res = await callBackendApi<{ team?: { id: string } }>("team_create", {
      teamName: cleanName,
      collegeName: leader.collegeName || "Participating College",
      members: allMembers,
    });
    if (!res.ok || !res.data?.team) {
      return { ok: false, error: res.error || "Failed to create team in database." };
    }
    const created: TeamRecord = {
      id: String(res.data.team.id),
      teamName: cleanName,
      leaderId,
      collegeName: leader.collegeName || "Participating College",
      selectedEvents: [],
      isLocked: false,
      members: allMembers,
    };
    saveTeamToCache(created);
    void recordAuditLog({
      actorName: `${leader.fullName} (${leaderId})`,
      actorRole: "Team Leader",
      action: "TEAM_CREATED",
      category: "team",
      targetLabel: `${cleanName} (${created.id})`,
      details: `Created team "${cleanName}" (${leader.collegeName || "Participating College"}) with ${allMembers.length} member(s): ${allMembers.map((m) => `${m.fullName} (${m.participantId})`).join(", ")}.`,
      metadata: {
        teamId: created.id,
        teamName: cleanName,
        leaderId,
        memberIds: allMembers.map((m) => m.participantId),
      },
    });
    return { ok: true, team: created };
  }
  if (isProtectedBackendRequired()) {
    return { ok: false, error: "Sign in to create a team." };
  }

  const supabase = getSupabaseClient();
  if (supabase) {
    try {

      const { data: insertedTeam, error: teamErr } = await supabase
        .from("teams")
        .insert({
          team_name: cleanName,
          leader_id: leaderId,
          college_name: leader.collegeName || "Participating College",
          selected_events: [],
          is_locked: false,
        })
        .select("*")
        .single();

      if (teamErr || !insertedTeam) {
        return { ok: false, error: teamErr?.message || "Failed to create team in database." };
      }

      const teamId = String(insertedTeam.id);
      const { error: memErr } = await supabase.from("team_members").insert(
        allMembers.map((m) => ({
          team_id: teamId,
          participant_id: m.participantId,
          full_name: m.fullName,
          department: m.department ?? null,
          year_of_study: m.yearOfStudy ?? null,
          role: m.role,
        }))
      );

      if (memErr) {
        await supabase.from("teams").delete().eq("id", teamId);
        return { ok: false, error: memErr.message || "Failed to add team members." };
      }

      const created: TeamRecord = {
        id: teamId,
        teamName: cleanName,
        leaderId,
        collegeName: leader.collegeName || "Participating College",
        selectedEvents: [],
        isLocked: false,
        members: allMembers,
      };
      saveTeamToCache(created);
      await syncParticipantTeamColumnsInSupabase(created);
      void recordAuditLog({
        actorName: `${leader.fullName} (${leaderId})`,
        actorRole: "Team Leader",
        action: "TEAM_CREATED",
        category: "team",
        targetLabel: `${cleanName} (${created.id})`,
        details: `Created team "${cleanName}" (${leader.collegeName || "Participating College"}) with ${allMembers.length} member(s): ${allMembers.map((m) => `${m.fullName} (${m.participantId})`).join(", ")}.`,
        metadata: {
          teamId: created.id,
          teamName: cleanName,
          leaderId,
          memberIds: allMembers.map((m) => m.participantId),
        },
      });
      return { ok: true, team: created };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Failed to create team.",
      };
    }
  }

  const localTeam: TeamRecord = {
    id: `local-team-${Date.now()}`,
    teamName: cleanName,
    leaderId,
    collegeName: leader.collegeName || "Participating College",
    selectedEvents: [],
    isLocked: false,
    members: allMembers,
  };
  saveTeamToCache(localTeam);
  void recordAuditLog({
    actorName: `${leader.fullName} (${leaderId})`,
    actorRole: "Team Leader",
    action: "TEAM_CREATED",
    category: "team",
    targetLabel: `${cleanName} (${localTeam.id})`,
    details: `Created team "${cleanName}" locally with ${allMembers.length} member(s).`,
    metadata: {
      teamId: localTeam.id,
      teamName: cleanName,
      leaderId,
      memberIds: allMembers.map((m) => m.participantId),
    },
  });
  return { ok: true, team: localTeam };
}

/**
 * Team Leader: add a new member by TRACES ID.
 */
export async function addMemberToTeam(
  team: TeamRecord,
  member: ResolvedParticipantInfo
): Promise<{ ok: true; team: TeamRecord } | { ok: false; error: string }> {
  const pid = member.participantId.trim().toUpperCase();
  if (team.members.some((m) => m.participantId.toUpperCase() === pid)) {
    return { ok: false, error: `${member.fullName} (${pid}) is already in your team.` };
  }

  const conflict = await checkParticipantTeamConflict(pid);
  if (!conflict.ok) {
    return { ok: false, error: conflict.error };
  }
  if (conflict.conflictTeamName) {
    return {
      ok: false,
      error: `${member.fullName} (${pid}) is already in team "${conflict.conflictTeamName}".`,
    };
  }

  const newMember: TeamMemberRecord = {
    participantId: pid,
    fullName: member.fullName,
    department: member.department,
    yearOfStudy: member.yearOfStudy,
    role: "member",
    addedAt: new Date().toISOString(),
  };

  if (getApiToken() && isUuid(team.id)) {
    const res = await callBackendApi("team_add_member", {
      teamId: team.id,
      member: newMember,
    });
    if (!res.ok) {
      return { ok: false, error: res.error || "Could not add teammate." };
    }
  } else if (isProtectedBackendRequired() && isUuid(team.id)) {
    return { ok: false, error: "Sign in as Team Leader to add teammates." };
  } else {
    const supabase = getSupabaseClient();
    if (supabase && isUuid(team.id)) {
      try {
        const { error } = await supabase.from("team_members").insert({
          team_id: team.id,
          participant_id: pid,
          full_name: member.fullName,
          department: member.department ?? null,
          year_of_study: member.yearOfStudy ?? null,
          role: "member",
        });
        if (error) {
          return { ok: false, error: error.message || "Could not add teammate." };
        }
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Could not add teammate.",
        };
      }
    }
  }

  const updated: TeamRecord = {
    ...team,
    members: [...team.members, newMember],
  };
  saveTeamToCache(updated);
  await syncParticipantTeamColumnsInSupabase(updated);
  void recordAuditLog({
    actorName: team.leaderId,
    actorRole: "Team Leader",
    action: "TEAM_MEMBER_ADDED",
    category: "team",
    targetLabel: `${team.teamName} (${team.id})`,
    details: `Added ${member.fullName} (${pid}) to team "${team.teamName}".`,
    metadata: { teamId: team.id, teamName: team.teamName, addedMemberId: pid },
  });
  return { ok: true, team: updated };
}

/**
 * Team Leader: remove a non-leader member from the team.
 */
export async function removeMemberFromTeam(
  team: TeamRecord,
  participantId: string
): Promise<{ ok: true; team: TeamRecord } | { ok: false; error: string }> {
  const pid = participantId.trim().toUpperCase();
  if (pid === team.leaderId.trim().toUpperCase()) {
    return { ok: false, error: "Team Leader cannot be removed from the team." };
  }

  if (getApiToken() && isUuid(team.id)) {
    const res = await callBackendApi("team_remove_member", {
      teamId: team.id,
      participantId: pid,
    });
    if (!res.ok) {
      return { ok: false, error: res.error || "Could not remove teammate." };
    }
  } else if (isProtectedBackendRequired() && isUuid(team.id)) {
    return { ok: false, error: "Sign in as Team Leader to remove teammates." };
  } else {
    const supabase = getSupabaseClient();
    if (supabase && isUuid(team.id)) {
      try {
        const { error } = await supabase
          .from("team_members")
          .delete()
          .eq("team_id", team.id)
          .eq("participant_id", pid);
        if (error) {
          return { ok: false, error: error.message || "Could not remove teammate." };
        }
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Could not remove teammate.",
        };
      }
    }
  }

  const updated: TeamRecord = {
    ...team,
    members: team.members.filter((m) => m.participantId.toUpperCase() !== pid),
  };
  saveTeamToCache(updated);
  await syncParticipantTeamColumnsInSupabase(updated, pid);
  void recordAuditLog({
    actorName: team.leaderId,
    actorRole: "Team Leader",
    action: "TEAM_MEMBER_REMOVED",
    category: "team",
    targetLabel: `${team.teamName} (${team.id})`,
    details: `Removed participant ${pid} from team "${team.teamName}".`,
    metadata: { teamId: team.id, teamName: team.teamName, removedMemberId: pid },
  });
  return { ok: true, team: updated };
}

/**
 * Team Leader: rename the team.
 */
export async function renameTeam(
  team: TeamRecord,
  newTeamName: string
): Promise<{ ok: true; team: TeamRecord } | { ok: false; error: string }> {
  const cleanName = newTeamName.trim();
  if (!cleanName) return { ok: false, error: "Team name cannot be empty." };

  if (getApiToken() && isUuid(team.id)) {
    const res = await callBackendApi("team_rename", {
      teamId: team.id,
      teamName: cleanName,
    });
    if (!res.ok) {
      return { ok: false, error: res.error || "Could not rename team." };
    }
  } else if (isProtectedBackendRequired() && isUuid(team.id)) {
    return { ok: false, error: "Sign in as Team Leader to rename the team." };
  } else {
    const supabase = getSupabaseClient();
    if (supabase && isUuid(team.id)) {
      try {
        const { error } = await supabase
          .from("teams")
          .update({ team_name: cleanName, updated_at: new Date().toISOString() })
          .eq("id", team.id);
        if (error) return { ok: false, error: error.message || "Could not rename team." };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Could not rename team.",
        };
      }
    }
  }

  const updated: TeamRecord = { ...team, teamName: cleanName };
  saveTeamToCache(updated);
  await syncParticipantTeamColumnsInSupabase(updated);
  void recordAuditLog({
    actorName: team.leaderId,
    actorRole: "Team Leader",
    action: "TEAM_RENAMED",
    category: "team",
    targetLabel: `${cleanName} (${team.id})`,
    details: `Renamed team "${team.teamName}" to "${cleanName}".`,
    metadata: { teamId: team.id, oldName: team.teamName, newName: cleanName },
  });
  return { ok: true, team: updated };
}

/**
 * Team Leader: update the team's selected team events in Supabase & cache.
 */
export async function updateTeamSelectedEvents(
  team: TeamRecord,
  teamEventSlugs: string[]
): Promise<TeamRecord> {
  const cleanSlugs = Array.from(new Set(teamEventSlugs.filter(isTeamEventSlug)));
  const updated: TeamRecord = { ...team, selectedEvents: cleanSlugs };
  saveTeamToCache(updated);

  if (getApiToken() && isUuid(team.id)) {
    const res = await callBackendApi("team_update_events", {
      teamId: team.id,
      selectedEvents: cleanSlugs,
    });
    if (res.ok) return updated;
  }
  if (isProtectedBackendRequired()) return updated;

  const supabase = getSupabaseClient();
  if (supabase && isUuid(team.id)) {
    try {
      await supabase
        .from("teams")
        .update({
          selected_events: cleanSlugs,
          updated_at: new Date().toISOString(),
        })
        .eq("id", team.id);
    } catch {
      // Cache still preserves changes
    }
  }
  return updated;
}

/**
 * Mark a team's selected events as locked in Supabase when the Team Leader locks the cart.
 */
export async function lockTeamRecord(team: TeamRecord): Promise<TeamRecord> {
  const now = new Date().toISOString();
  const updated: TeamRecord = { ...team, isLocked: true, lockedAt: now };
  saveTeamToCache(updated);

  if (getApiToken() && isUuid(team.id)) {
    const res = await callBackendApi("team_lock", { teamId: team.id });
    if (res.ok) return updated;
  }
  if (isProtectedBackendRequired()) return updated;

  const supabase = getSupabaseClient();
  if (supabase && isUuid(team.id)) {
    try {
      await supabase
        .from("teams")
        .update({
          is_locked: true,
          locked_at: now,
          updated_at: now,
        })
        .eq("id", team.id);
    } catch {
      // Cache preserves lock
    }
  }
  return updated;
}

/**
 * Team Leader: disband (delete) the entire team and clear all members' team links.
 */
export async function disbandTeam(
  team: TeamRecord
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (getApiToken() && isUuid(team.id)) {
    const res = await callBackendApi("admin_disband_team", { teamId: team.id });
    if (!res.ok) {
      return { ok: false, error: res.error || "Could not disband team." };
    }
  } else {
    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        for (const m of team.members) {
          await supabase
            .from("participants")
            .update({
              team_id: null,
              team_name: null,
              team_role: null,
              team_members: [],
              updated_at: new Date().toISOString(),
            })
            .eq("participant_id", m.participantId.toUpperCase());
        }
        if (isUuid(team.id)) {
          await supabase.from("team_members").delete().eq("team_id", team.id);
          const { error } = await supabase.from("teams").delete().eq("id", team.id);
          if (error) {
            return { ok: false, error: error.message || "Could not disband team." };
          }
        }
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Could not disband team.",
        };
      }
    }
  }

  const cache = readTeamCache();
  const leaderUpper = team.leaderId.trim().toUpperCase();
  for (const [id, t] of Object.entries(cache)) {
    if (id === team.id || t.leaderId.trim().toUpperCase() === leaderUpper) {
      delete cache[id];
    }
  }
  writeTeamCache(cache);
  void recordAuditLog({
    actorName: team.leaderId,
    actorRole: "Team Leader",
    action: "TEAM_DISBANDED",
    category: "team",
    targetLabel: `${team.teamName} (${team.id})`,
    details: `Disbanded team "${team.teamName}" (${team.members.length} member(s)).`,
    metadata: {
      teamId: team.id,
      teamName: team.teamName,
      memberIds: team.members.map((m) => m.participantId),
    },
  });
  return { ok: true };
}

/**
 * Master Admin: unlock a locked team so events/roster can be edited again.
 */
export async function unlockTeamRecord(team: TeamRecord): Promise<TeamRecord> {
  const updated: TeamRecord = { ...team, isLocked: false, lockedAt: undefined };
  saveTeamToCache(updated);

  if (getApiToken() && isUuid(team.id)) {
    const res = await callBackendApi("admin_unlock_team", { teamId: team.id });
    if (res.ok) return updated;
  }
  if (isProtectedBackendRequired()) return updated;

  const supabase = getSupabaseClient();
  if (supabase && isUuid(team.id)) {
    try {
      await supabase
        .from("teams")
        .update({
          is_locked: false,
          locked_at: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", team.id);
    } catch {
      // Cache updated
    }
  }
  return updated;
}

/**
 * Master Admin: fetch every team and its members from Supabase (with local cache fallback).
 */
export async function fetchAllTeamsFromSupabase(): Promise<TeamRecord[]> {
  if (getApiToken()) {
    const res = await callBackendApi<{
      teams?: Array<Record<string, unknown> & { team_members?: Array<Record<string, unknown>> }>;
    }>("admin_list_teams");
    if (res.ok && Array.isArray(res.data?.teams)) {
      return res.data.teams.map((t) => ({
        id: String(t.id ?? ""),
        teamName: String(t.team_name ?? ""),
        leaderId: String(t.leader_id ?? ""),
        collegeName: String(t.college_name ?? ""),
        selectedEvents: Array.isArray(t.selected_events) ? (t.selected_events as string[]) : [],
        isLocked: Boolean(t.is_locked),
        lockedAt: typeof t.locked_at === "string" ? t.locked_at : undefined,
        members: Array.isArray(t.team_members)
          ? t.team_members.map((m) => ({
              participantId: String(m.participant_id ?? ""),
              fullName: String(m.full_name ?? "Participant"),
              department: typeof m.department === "string" ? m.department : undefined,
              yearOfStudy: typeof m.year_of_study === "string" ? m.year_of_study : undefined,
              role: m.role === "leader" ? "leader" : "member",
              addedAt: typeof m.added_at === "string" ? m.added_at : undefined,
            }))
          : [],
      }));
    }
  }
  if (isProtectedBackendRequired()) {
    return Object.values(readTeamCache());
  }
  const supabase = getSupabaseClient();
  if (!supabase) {
    return Object.values(readTeamCache());
  }

  try {
    const { data: teamRows, error: teamErr } = await supabase
      .from("teams")
      .select("*")
      .order("created_at", { ascending: false });

    if (teamErr || !Array.isArray(teamRows)) {
      return Object.values(readTeamCache());
    }

    const { data: memberRows } = await supabase
      .from("team_members")
      .select("*")
      .order("added_at", { ascending: true });

    const membersByTeam = new Map<string, TeamMemberRecord[]>();
    for (const m of (memberRows ?? []) as Array<Record<string, unknown>>) {
      const tid = String(m.team_id ?? "");
      if (!tid) continue;
      const list = membersByTeam.get(tid) ?? [];
      list.push({
        participantId: String(m.participant_id ?? ""),
        fullName: String(m.full_name ?? "Participant"),
        department: typeof m.department === "string" ? m.department : undefined,
        yearOfStudy: typeof m.year_of_study === "string" ? m.year_of_study : undefined,
        role: m.role === "leader" ? "leader" : "member",
        addedAt: typeof m.added_at === "string" ? m.added_at : undefined,
      });
      membersByTeam.set(tid, list);
    }

    const result: TeamRecord[] = (teamRows as Array<Record<string, unknown>>).map((row) => {
      const id = String(row.id ?? "");
      const rawEvents = Array.isArray(row.selected_events)
        ? row.selected_events.map((s) => String(s))
        : [];
      return {
        id,
        teamName: String(row.team_name ?? "Team"),
        leaderId: String(row.leader_id ?? ""),
        collegeName: String(row.college_name ?? "Participating College"),
        selectedEvents: rawEvents.filter((slug) =>
          eventsData.some((e) => e.slug === slug && e.mode !== "solo")
        ),
        isLocked: Boolean(row.is_locked),
        lockedAt: typeof row.locked_at === "string" ? row.locked_at : undefined,
        members: membersByTeam.get(id) ?? [],
      };
    });

    const nextCache: Record<string, TeamRecord> = {};
    for (const t of result) nextCache[t.id] = t;

    // Also synthesize teams from participants table if any team exists via team_members/team_name
    // without a corresponding row in public.teams (e.g. legacy or Master Admin team-name edits).
    const coveredPids = new Set<string>();
    for (const t of result) {
      for (const m of t.members) {
        coveredPids.add(m.participantId.trim().toUpperCase());
      }
    }

    try {
      const { data: partRows } = await supabase
        .from("participants")
        .select("participant_id, full_name, college_name, department, year_of_study, team_id, team_name, team_members, selected_events, is_locked, locked_at");

      if (Array.isArray(partRows)) {
        const byTeamName = new Map<string, Array<Record<string, unknown>>>();
        for (const p of partRows as Array<Record<string, unknown>>) {
          const pid = String(p.participant_id ?? "").trim().toUpperCase();
          if (!pid || coveredPids.has(pid)) continue;
          const fullName = String(p.full_name ?? "").trim();
          const tName = typeof p.team_name === "string" ? p.team_name.trim() : "";
          const tMembers = Array.isArray(p.team_members) ? p.team_members : [];
          const defaultSoloLabel = `${fullName} (${pid})`.toLowerCase();
          if (tMembers.length > 1 || (tName && tName.toLowerCase() !== defaultSoloLabel)) {
            const key = (tName || `team-${pid}`).toLowerCase();
            const list = byTeamName.get(key) ?? [];
            list.push(p);
            byTeamName.set(key, list);
          }
        }

        for (const [, rows] of byTeamName) {
          const first = rows[0]!;
          const firstPid = String(first.participant_id ?? "").trim().toUpperCase();
          const teamName = String(first.team_name ?? "").trim() || `Team ${firstPid}`;
          const synthId =
            typeof first.team_id === "string" && first.team_id.trim()
              ? first.team_id.trim()
              : `synth-${teamName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
          const memberMap = new Map<string, TeamMemberRecord>();
          for (const r of rows) {
            const pid = String(r.participant_id ?? "").trim().toUpperCase();
            memberMap.set(pid, {
              participantId: pid,
              fullName: String(r.full_name ?? "Participant"),
              department: typeof r.department === "string" ? r.department : undefined,
              yearOfStudy: typeof r.year_of_study === "string" ? r.year_of_study : undefined,
              role: pid === firstPid ? "leader" : "member",
            });
            const rawMembers = Array.isArray(r.team_members) ? r.team_members : [];
            for (const rm of rawMembers as Array<Record<string, unknown>>) {
              const rpid = String(rm.participantId ?? rm.participant_id ?? "").trim().toUpperCase();
              if (!rpid || memberMap.has(rpid)) continue;
              memberMap.set(rpid, {
                participantId: rpid,
                fullName: String(rm.fullName ?? rm.full_name ?? "Participant"),
                department: typeof rm.department === "string" ? rm.department : undefined,
                yearOfStudy: typeof rm.yearOfStudy === "string" ? rm.yearOfStudy : undefined,
                role: rm.role === "leader" ? "leader" : "member",
              });
            }
          }
          const teamEventsSet = new Set<string>();
          for (const r of rows) {
            const evs = Array.isArray(r.selected_events) ? r.selected_events : [];
            for (const s of evs) {
              const slug = String(s);
              if (eventsData.some((e) => e.slug === slug && e.mode !== "solo")) {
                teamEventsSet.add(slug);
              }
            }
          }
          const synthTeam: TeamRecord = {
            id: synthId,
            teamName,
            leaderId: firstPid,
            collegeName: String(first.college_name ?? "Participating College"),
            selectedEvents: Array.from(teamEventsSet),
            isLocked: rows.some((r) => Boolean(r.is_locked)),
            lockedAt: typeof first.locked_at === "string" ? first.locked_at : undefined,
            members: Array.from(memberMap.values()),
          };
          result.push(synthTeam);
          nextCache[synthTeam.id] = synthTeam;
        }
      }
    } catch {
      // Ignore fallback error
    }

    // Deduplicate teams by normalized team name so multi-member teams never appear twice
    const dedupedByName = new Map<string, TeamRecord>();
    for (const t of result) {
      const nameKey = t.teamName.trim().toLowerCase();
      const existing = dedupedByName.get(nameKey);
      if (!existing) {
        dedupedByName.set(nameKey, t);
        continue;
      }
      const memberMap = new Map<string, TeamMemberRecord>();
      for (const m of [...existing.members, ...t.members]) {
        const mpid = m.participantId.trim().toUpperCase();
        const prev = memberMap.get(mpid);
        if (!prev || (m.role === "leader" && prev.role !== "leader")) {
          memberMap.set(mpid, { ...m, participantId: mpid });
        }
      }
      const mergedEvents = Array.from(
        new Set([...existing.selectedEvents, ...t.selectedEvents])
      );
      dedupedByName.set(nameKey, {
        ...existing,
        selectedEvents: mergedEvents,
        isLocked: existing.isLocked || t.isLocked,
        lockedAt: existing.lockedAt ?? t.lockedAt,
        members: Array.from(memberMap.values()),
      });
    }

    const finalTeams = Array.from(dedupedByName.values());
    const finalCache: Record<string, TeamRecord> = {};
    for (const t of finalTeams) finalCache[t.id] = t;
    writeTeamCache(finalCache);
    return finalTeams;
  } catch {
    return Object.values(readTeamCache());
  }
}
