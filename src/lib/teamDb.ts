import type { LoggedInParticipant } from "@/components/LoginModal";
import { eventsData } from "@/data/events";
import { recordAuditLog } from "@/lib/auditLog";
import { getSupabaseClient } from "@/lib/supabase";
import { callBackendApi, getApiToken, isProtectedBackendRequired } from "@/lib/backendApi";

export interface TeamMemberRecord {
  participantId: string;
  fullName: string;
  email?: string;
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
  eventRosters: Record<string, string[]>;
  embeddedRosters?: boolean;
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

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value.trim()
  );
}

export function isTeamEventSlug(slug: string): boolean {
  const ev = eventsData.find((e) => e.slug === slug);
  return Boolean(ev && ev.mode !== "solo");
}

export function isSoloEventSlug(slug: string): boolean {
  const ev = eventsData.find((e) => e.slug === slug);
  return ev?.mode === "solo";
}

// Older teams tables have only the selected_events JSONB array. Keep its slug
// entries intact and store one metadata object alongside them until migration.
function readTeamEvents(row: Record<string, unknown>) {
  const entries: unknown[] = Array.isArray(row.selected_events) ? row.selected_events : [];
  const selectedEvents = entries.filter((entry): entry is string =>
    typeof entry === "string" && isTeamEventSlug(entry));
  const embeddedRosters = !("event_rosters" in row);
  const metadata = entries.find(entry => entry && typeof entry === "object" && "event_rosters" in entry);
  const raw = embeddedRosters ? (metadata as { event_rosters?: unknown })?.event_rosters : row.event_rosters;
  const eventRosters: TeamRecord["eventRosters"] = {};
  if (raw && typeof raw === "object") {
    for (const [slug, ids] of Object.entries(raw)) {
      if (selectedEvents.includes(slug) && Array.isArray(ids) && ids.every(id => typeof id === "string")) {
        eventRosters[slug] = ids;
      }
    }
  }
  return { selectedEvents, eventRosters, embeddedRosters };
}

function storedEvents(team: TeamRecord) {
  return team.embeddedRosters && Object.keys(team.eventRosters).length
    ? [...team.selectedEvents, { event_rosters: team.eventRosters }]
    : team.selectedEvents;
}

function validateLineups(team: TeamRecord, locking: boolean) {
  const members = new Set(team.members.map(m => m.participantId));
  for (const slug of team.selectedEvents) {
    const ids = team.eventRosters[slug];
    if (!ids && !locking) continue;
    const event = eventsData.find(e => e.slug === slug);
    if (locking && !ids?.some(id => id.toUpperCase() === team.leaderId.toUpperCase())) {
      throw new Error("The team leader must participate in every team event.");
    }
    if (!event || !ids || ids.length < event.teamSize.min || ids.length > event.teamSize.max ||
        new Set(ids).size !== ids.length || ids.some(id => !members.has(id))) {
      throw new Error("Choose a valid lineup of current team members.");
    }
  }
}

export function eventMembers(team: TeamRecord, slug: string) {
  const ids = team.eventRosters[slug];
  const limits = eventsData.find(e => e.slug === slug)?.teamSize;
  if (!team.isLocked || !team.selectedEvents.includes(slug) || !limits || !Array.isArray(ids)
      || ids.length < limits.min || ids.length > limits.max) return [];
  const selected = team.members.filter(m => ids.includes(m.participantId));
  return selected.length === ids.length ? selected : [];
}

export function memberEvents(team: TeamRecord | null | undefined, participantId: string) {
  return team?.selectedEvents.filter(slug => isTeamEventSlug(slug) &&
    eventMembers(team, slug).some(m => m.participantId.toUpperCase() === participantId.toUpperCase())
  ) ?? [];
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
    return { ok: false, error: "Team membership unavailable." };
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
 * Fetch the active team for any participant (leader or member) from Supabase.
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
        ...readTeamEvents(t),
        isLocked: Boolean(t.is_locked),
        lockedAt: typeof t.locked_at === "string" ? t.locked_at : undefined,
        members: Array.isArray(t.team_members)
          ? t.team_members.map((m) => ({
              participantId: String(m.participant_id ?? ""),
              email: typeof m.email === "string" ? m.email : undefined,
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
  if (getApiToken() || isProtectedBackendRequired()) {
    throw new Error("Could not load your team.");
  }
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error("Could not load your team.");
  }

  try {
    const { data: memberRow, error: memberError } = await supabase
      .from("team_members")
      .select("team_id")
      .eq("participant_id", pid)
      .maybeSingle();

    if (memberError) throw memberError;
    let teamId = memberRow?.team_id as string | undefined;

    if (!teamId) {
      const { data: leaderTeam, error: leaderError } = await supabase
        .from("teams")
        .select("id")
        .eq("leader_id", pid)
        .maybeSingle();
      if (leaderError) throw leaderError;
      teamId = leaderTeam?.id as string | undefined;
    }

    if (!teamId) return null;

    const [{ data: teamRow }, { data: memberRows }] = await Promise.all([
      supabase.from("teams").select("*").eq("id", teamId).single(),
      supabase
        .from("team_members")
        .select("*")
        .eq("team_id", teamId)
        .order("added_at", { ascending: true }),
    ]);

    if (!teamRow || !memberRows) throw new Error("Could not load your team.");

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
      ...readTeamEvents(teamRow),
      isLocked: Boolean(teamRow.is_locked),
      lockedAt: teamRow.locked_at ? String(teamRow.locked_at) : undefined,
      members,
    };

    return team;
  } catch {
    throw new Error("Could not load your team.");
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
  const existing = await fetchTeamForParticipant(leaderId).catch(() => undefined);
  if (existing === undefined) return { ok: false, error: "Could not verify team membership." };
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
      ...readTeamEvents(res.data.team),
      isLocked: false,
      members: allMembers,
    };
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
        ...readTeamEvents(insertedTeam),
        isLocked: false,
        members: allMembers,
      };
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

  return { ok: false, error: "Service unavailable. Could not create team." };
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
    if (!supabase || !isUuid(team.id)) return { ok: false, error: "Team unavailable." };
    {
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
    if (!supabase || !isUuid(team.id)) return { ok: false, error: "Team unavailable." };
    {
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
    eventRosters: Object.fromEntries(Object.entries(team.eventRosters)
      .filter(([, ids]) => !ids.some(id => id.toUpperCase() === pid))),
  };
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
    if (!supabase || !isUuid(team.id)) return { ok: false, error: "Team unavailable." };
    {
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
 * Team Leader: update the team's selected team events in Supabase.
 */
export async function updateTeamSelectedEvents(
  team: TeamRecord,
  teamEventSlugs: string[],
  selections?: TeamRecord["eventRosters"]
): Promise<TeamRecord> {
  const cleanSlugs = Array.from(new Set(teamEventSlugs.filter(isTeamEventSlug)));
  const eventRosters = Object.fromEntries(Object.entries(selections ?? team.eventRosters)
    .filter(([slug]) => cleanSlugs.includes(slug)));
  const updated: TeamRecord = { ...team, selectedEvents: cleanSlugs, eventRosters };
  if (selections) validateLineups(updated, false);
  const selectedEvents = storedEvents(updated);

  if (getApiToken() && isUuid(team.id)) {
    const res = await callBackendApi("team_update_events", {
      teamId: team.id,
      selectedEvents,
      ...(selections ? { eventRosters } : {}),
    });
    if (res.ok) return updated;
  }
  if (getApiToken() || isProtectedBackendRequired()) throw new Error("Team update failed.");

  const supabase = getSupabaseClient();
  if (supabase && isUuid(team.id)) {
    const { data, error } = await supabase.from("teams").update({
          selected_events: selectedEvents,
          ...(selections && !team.embeddedRosters ? { event_rosters: eventRosters } : {}),
          updated_at: new Date().toISOString(),
        })
      .eq("id", team.id).eq("is_locked", false).select("id").single();
    if (!error && data) return updated;
  }
  throw new Error("Team update failed.");
}

/**
 * Mark a team's selected events as locked in Supabase when the Team Leader locks the cart.
 */
export async function lockTeamRecord(team: TeamRecord, eventRosters: TeamRecord["eventRosters"]): Promise<TeamRecord> {
  const now = new Date().toISOString();
  const updated: TeamRecord = { ...team, eventRosters, isLocked: true, lockedAt: now };
  validateLineups(updated, true);

  if (getApiToken() && isUuid(team.id)) {
    const res = await callBackendApi<{ team: Record<string, unknown> }>("team_lock", { teamId: team.id, eventRosters });
    if (res.ok && res.data?.team) {
      const saved = { ...updated, ...readTeamEvents(res.data.team) };
      validateLineups(saved, true);
      return saved;
    }
  }
  if (getApiToken() || isProtectedBackendRequired()) throw new Error("Team update failed.");

  const supabase = getSupabaseClient();
  if (supabase && isUuid(team.id)) {
    const { data, error } = await supabase.from("teams").update({
          ...(team.embeddedRosters ? { selected_events: storedEvents(updated) } : { event_rosters: eventRosters }),
          is_locked: true,
          locked_at: now,
          updated_at: now,
        })
      .eq("id", team.id).eq("is_locked", false).select("id").single();
    if (!error && data) return updated;
  }
  throw new Error("Team update failed.");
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

  if (getApiToken() && isUuid(team.id)) {
    const res = await callBackendApi("admin_unlock_team", { teamId: team.id });
    if (res.ok) return updated;
  }
  if (getApiToken() || isProtectedBackendRequired()) throw new Error("Team update failed.");

  const supabase = getSupabaseClient();
  if (supabase && isUuid(team.id)) {
    const { data, error } = await supabase.from("teams").update({
          is_locked: false,
          locked_at: null,
          updated_at: new Date().toISOString(),
        })
      .eq("id", team.id).select("id").single();
    if (!error && data) return updated;
  }
  throw new Error("Team update failed.");
}

/**
 * Master Admin: fetch every team and its members from Supabase.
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
        ...readTeamEvents(t),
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
  if (getApiToken() || isProtectedBackendRequired()) {
    throw new Error("Unable to load teams.");
  }
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error("Unable to load teams.");
  }

  try {
    const { data: teamRows, error: teamErr } = await supabase
      .from("teams")
      .select("*")
      .order("created_at", { ascending: false });

    if (teamErr || !Array.isArray(teamRows)) {
      throw new Error("Unable to load teams.");
    }

    const { data: memberRows, error: memberError } = await supabase
      .from("team_members")
      .select("*")
      .order("added_at", { ascending: true });

    if (memberError || !memberRows) throw new Error("Unable to load members.");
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
      return {
        id,
        teamName: String(row.team_name ?? "Team"),
        leaderId: String(row.leader_id ?? ""),
        collegeName: String(row.college_name ?? "Participating College"),
        ...readTeamEvents(row),
        isLocked: Boolean(row.is_locked),
        lockedAt: typeof row.locked_at === "string" ? row.locked_at : undefined,
        members: membersByTeam.get(id) ?? [],
      };
    });

    return result;
  } catch {
    throw new Error("Unable to load teams.");
  }
}
