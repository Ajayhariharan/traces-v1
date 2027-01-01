import { collegeResolver, editGroups, type CollegeGroup, type CollegeEdit } from "../_shared/colleges.ts";
// Supabase Edge Function: traces-api
// Enforces server-side authentication, role permissions, coordinator event scoping,
// participant self-record isolation, and published-only public reads.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type Role = "Admin" | "Faculty" | "Coordinator" | "Participant";

interface SessionRow {
  token: string;
  role: Role;
  actor_id: string;
  actor_name: string;
  assigned_events: string[];
  expires_at: string;
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-traces-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const MASTER_ADMIN_ID = (Deno.env.get("MASTER_ADMIN_ID") ?? "imxeus@gmail.com").toLowerCase();
// Canonical coordinator name (lowercased) -> assigned event slugs
const COORDINATOR_EVENTS: Record<string, string[]> = {
  "janice ann amal sherin v": ["solo-singing"],
  "saranya s": ["group-singing"],
  "sriram s": ["instrumentals"],
  "madhumithaa p": ["dynamix"],
  "jifan jinersha j c": ["dynamix"],
  "valliyammai pl": ["dynamix"],
  "janarthanan g": ["tarang"],
  "uma parvathi v": ["tarang"],
  "gopika v": ["tarang"],
  "venkateshwaran g s": ["groovex"],
  "sri rajarajeswari p": ["groovex"],
  "harsheta v": ["groovex"],
  "basith": ["one-man-show"],
  "akshay n": ["one-man-show"],
  "shravan krisshna e": ["one-man-show"],
  "lakshana": ["one-man-show"],
  "lakshana d": ["one-man-show"],
  "sreemathi r pa": ["one-man-show"],
  "hariharan": ["unvoiced"],
  "yogeshwaran": ["unvoiced"],
  "shrimathi v": ["unvoiced"],
  "janani g m": ["unvoiced"],
  "jeya pradeepa": ["unvoiced"],
  "yogalakshmi m": ["unvoiced"],
  "mukesh m": ["taletrix"],
  "nishalee": ["taletrix"],
  "dharshini p": ["taletrix"],
  "dinesh kumaran k": ["taletrix"],
  "hasvani k": ["taletrix"],
  "vennila p": ["face-painting"],
  "manasha s": ["face-painting"],
  "rakshith manimaran": ["3-pic-story"],
  "hariraghavi s": ["3-pic-story"],
  "k. kiran kishore": ["movie-verse"],
  "shravandhika j": ["wall-painting"],
  "nagarani p b": ["wall-painting"],
  "sundar srinath k": ["symmetry"],
  "abilash s": ["symmetry"],
  "harivardhan s": ["frame-by-frame"],
  "angel s s": ["frame-by-frame"],
  "shrinidhi a c": ["frame-by-frame"],
  "mohammed sameer": ["paper-dressing"],
  "sakira banu r": ["paper-dressing"],
  "a. abirami": ["the-literary-escape-room"],
  "aswin preethi p s": ["the-literary-escape-room"],
  "naveen kumar a k": ["the-literary-escape-room"],
  "sriram r v s": ["the-literary-escape-room"],
  "kayalvizhi m": ["கவிப்போமா"],
  "dharani": ["கவிப்போமா"],
  "sai harshavardhan v": ["the-word-rush"],
  "shamili r": ["the-word-rush"],
  "vishwaa v t": ["the-word-rush"],
  "poodharshana s": ["the-word-rush"],
  "venu prasath m": ["சொற்போர்"],
  "அறிவானந்தபாண்டியன் அ": ["சொற்போர்"],
  "gopika r": ["தமிழோடு விளையாடு"],
  "baladharshini": ["தமிழோடு விளையாடு"],
  "rithiyga s": ["think-like-eleven"],
  "praveen kumar r": ["think-like-eleven"],
  "shashika s s": ["think-like-eleven"],
  "prakatheswar a": ["connect-x"],
  "meghaa k v": ["connect-x"],
  "mohit b": ["connect-x"],
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

function norm(s: string): string {
  return s.trim().replace(/\s+/g, " ").toLowerCase();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ ok: false, error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !serviceKey) {
    return json({ ok: false, error: "Server configuration missing" }, 500);
  }

  const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const payload = await req.json().catch(() => ({})) as Record<string, unknown>;
  const action = String(payload.action ?? "");
  const token = req.headers.get("x-traces-token")?.trim() ?? "";

  async function requireSession(allowed?: Role[]): Promise<SessionRow | null> {
    if (!token) return null;
    const { data } = await db
      .from("app_sessions")
      .select("*")
      .eq("token", token)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    if (!data) return null;
    const session = data as SessionRow;
    if (allowed && !allowed.includes(session.role)) return null;
    return session;
  }

  if (action === "college_directory" || action === "college_edit") {
    const writing = action === "college_edit";
    const admin = writing ? await requireSession(["Admin"]) : null;
    if (writing && !admin) return json({ ok: false, error: "Master Admin login required." }, 403);
    const { data: current, error } = await db.from("college_directory")
      .select("version,groups_json,previous_groups").eq("id", 1).single();
    if (error || !current) return json({ ok: false, error: "College directory unavailable." }, 503);
    const directory = (row: typeof current) => json({
      ok: true, version: row.version, groups: row.groups_json, canUndo: row.previous_groups !== null,
    });
    if (!admin) return directory(current);
    const conflict = () => json({ ok: false, error: "Directory changed. Refresh before trying again." }, 409);
    if (payload.version !== current.version) return conflict();
    let groups: CollegeGroup[];
    if (payload.undo === true) {
      if (!current.previous_groups) return json({ ok: false, error: "Nothing to undo." }, 400);
      groups = current.previous_groups;
    } else {
      try {
        groups = editGroups(current.groups_json, payload.edit as CollegeEdit);
      } catch (err) {
        return json({ ok: false, error: err instanceof Error ? err.message : "Invalid college edit." }, 400);
      }
    }
    const saved = await db.from("college_directory").update({
      groups_json: groups, previous_groups: payload.undo === true ? null : current.groups_json,
      version: current.version + 1, updated_at: new Date().toISOString(), updated_by: admin.actor_id,
    }).eq("id", 1).eq("version", current.version).select("version,groups_json,previous_groups").maybeSingle();
    if (saved.error) return json({ ok: false, error: "Could not save college names." }, 500);
    return saved.data ? directory(saved.data) : conflict();
  }

  async function validCredential(purpose: string, supplied: string) {
    if (!supplied || supplied.length > 72) return false;
    const { data, error } = await db.rpc("traces_check_credential", { purpose_name: purpose, supplied });
    return !error && data === true;
  }

  // Imports insert new IDs and refresh matching registration emails only.
  if (action === "import_registrations") {
    if (!await validCredential("Importer", token)) return json({ok:false, error:"Forbidden"},403);
    if (!Array.isArray(payload.rows) || payload.rows.length > 250) return json({ok:false,error:"Invalid batch"},400);
    const rows = payload.rows.map(r => ({
      participant_id:r.participant_id, full_name:r.full_name, dob:r.dob,
      email: typeof r.email === "string" && r.email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email)
        ? r.email.toLowerCase() : null,
      college_name:r.college_name, department:r.department, year_of_study:r.year_of_study,
      gender:r.gender, mobile:r.mobile, sheet_event_titles:r.sheet_event_titles,
      accommodation_required:r.accommodation_required, payment_status:r.payment_status,
    }));
    const { data, error } = await db.from("participants")
      .upsert(rows, { onConflict:"participant_id", ignoreDuplicates:true }).select("participant_id");
    if (error) return json({ok:false,error:"Registration import failed"},500);
    const contacts = rows.filter(r => r.email).map(({ participant_id, full_name, dob, email }) =>
      ({ participant_id, full_name, dob, email }));
    if (contacts.length) {
      const { error: syncError } = await db.rpc("sync_registration_emails", { batch: contacts });
      if (syncError) return json({ok:false, error:"Registration sync failed"},500);
    }
    return json({ok:true, inserted:data.length});
  }

  // --- Public Endpoints ---
  if (action === "public_visitor_count") {
    const increment = Boolean(payload.increment);
    const rpcName = increment ? "increment_visitor_count" : "get_visitor_count";
    const { data, error } = await db.rpc(rpcName);
    if (error) return json({ ok: false, error: error.message }, 500);
    return json({ ok: true, count: Number(data ?? 0) });
  }

  if (action === "public_participant_count") {
    const { count, error } = await db
      .from("participants")
      .select("*", { count: "exact", head: true });
    if (error) return json({ ok: false, error: error.message }, 500);
    return json({ ok: true, count: count ?? 0 });
  }

  if (action === "public_published_results") {
    const { data, error } = await db
      .from("event_results")
      .select("event_slug,published,entries,updated_by,updated_at,published_at")
      .eq("published", true);
    if (error) return json({ ok: false, error: error.message }, 500);
    return json({ ok: true, results: data ?? [] });
  }

  if (action === "admin_login") {
    const role = String(payload.role ?? "") as Role;
    const rawName = String(payload.name ?? "").trim().replace(/\s+/g, " ");
    const passcode = String(payload.passcode ?? "").trim();
    if (!rawName || !passcode) return json({ ok: false, error: "Credentials required" }, 400);

    let resolvedRole: Role = role;
    let assigned: string[] = [];

    if ((role === "Faculty" || role === "Admin") && rawName.toLowerCase() === MASTER_ADMIN_ID) {
      if (!await validCredential("Admin", passcode)) {
        return json({ ok: false, error: "Invalid Admin password." }, 401);
      }
      resolvedRole = "Admin";
    } else if (role === "Faculty") {
      if (!await validCredential("Faculty", passcode)) {
        return json({ ok: false, error: "Invalid Faculty password." }, 401);
      }
    } else if (role === "Coordinator") {
      if (!await validCredential("Coordinator", passcode)) {
        return json({ ok: false, error: "Invalid Coordinator password." }, 401);
      }
      const events = COORDINATOR_EVENTS[norm(rawName)];
      if (!events || events.length === 0) {
        return json({ ok: false, error: "Coordinator not assigned to any event." }, 403);
      }
      assigned = events;
    } else {
      return json({ ok: false, error: "Unsupported role" }, 400);
    }

    const newToken = crypto.randomUUID() + "-" + crypto.randomUUID();
    const { error } = await db.from("app_sessions").insert({
      token: newToken,
      role: resolvedRole,
      actor_id: rawName,
      actor_name: rawName,
      assigned_events: assigned,
    });
    if (error) return json({ ok: false, error: error.message }, 500);
    return json({
      ok: true,
      token: newToken,
      session: { name: rawName, role: resolvedRole, assignedEvents: assigned, loggedInAt: new Date().toISOString() },
    });
  }

  if (action === "participant_login") {
    const pid = String(payload.participantId ?? "").trim().toUpperCase();
    const dob = String(payload.dob ?? "").trim();
    if (!pid || !dob) return json({ ok: false, error: "Participant ID and DOB required" }, 400);
    const { data, error } = await db
      .from("participants")
      .select("*")
      .eq("participant_id", pid)
      .maybeSingle();
    if (error) return json({ ok: false, error: "Participant lookup failed." }, 503);
    if (!data?.dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob) || String(data.dob).trim() !== dob) {
      return json({ ok: false, error: "Invalid Participant ID or Date of Birth." }, 401);
    }
    const newToken = crypto.randomUUID() + "-" + crypto.randomUUID();
    const { error: sessionError } = await db.from("app_sessions").insert({
      token: newToken,
      role: "Participant",
      actor_id: pid,
      actor_name: String(data.full_name ?? pid),
      assigned_events: [],
    });
    if (sessionError) return json({ ok: false, error: "Session creation failed." }, 503);
    return json({ ok: true, token: newToken, participant: data });
  }

  if (action === "logout") {
    if (token) await db.from("app_sessions").delete().eq("token", token);
    return json({ ok: true });
  }

  // --- Participant Endpoints (Self-Record Only) ---
  if (action === "participant_read_self") {
    const session = await requireSession(["Participant"]);
    if (!session) return json({ ok: false, error: "Unauthorized" }, 401);
    const { data } = await db
      .from("participants")
      .select("*")
      .eq("participant_id", session.actor_id)
      .maybeSingle();
    return json({ ok: true, participant: data ?? null });
  }

  const soloEvents = new Set(["solo-singing", "groovex", "one-man-show", "3-pic-story", "symmetry", "கவிப்போமா", "சொற்போர்"]);
  const COLLEGE_SOLO_CAP: Record<string, number> = { "கவிப்போமா": 3, "சொற்போர்": 3 };
  if (action === "participant_save_solo") {
    const session = await requireSession(["Participant"]);
    if (!session) return json({ ok: false, error: "Unauthorized" }, 401);
    const { data: existing } = await db
      .from("participants")
      .select("is_locked,college_name")
      .eq("participant_id", session.actor_id)
      .maybeSingle();
    if (existing?.is_locked) {
      return json({ ok: false, error: "Solo missions are already locked." }, 403);
    }
    if (Array.isArray(payload.selectedEvents) && payload.selectedEvents.includes("tarang")) {
      return json({ ok: false, error: "TARANG requires a team of 7 to 15 members. Refresh the page and select it under team events." }, 409);
    }
    const selected = Array.isArray(payload.selectedEvents) ? [...new Set(payload.selectedEvents.filter(s => soloEvents.has(s)))] : [];
    const cappedSelections = selected.filter(s => COLLEGE_SOLO_CAP[s]);
    if (cappedSelections.length > 0 && existing?.college_name) {
      const { data: dirRow } = await db.from("college_directory").select("groups_json").eq("id", 1).maybeSingle();
      const resolve = collegeResolver((dirRow?.groups_json as CollegeGroup[] | undefined) ?? []);
      const { key: myCollegeKey, name: myCollegeName } = resolve(String(existing.college_name));
      for (const slug of cappedSelections) {
        const cap = COLLEGE_SOLO_CAP[slug];
        const { data: others, error: capErr } = await db
          .from("participants")
          .select("participant_id,college_name")
          .neq("participant_id", session.actor_id)
          // selected_events is JSONB, so send a JSON array instead of a Postgres array literal.
          .filter("selected_events", "cs", JSON.stringify([slug]));
        if (capErr) return json({ ok: false, error: "Could not verify college limit. Please try again." }, 503);
        const collegeCount = (others ?? []).filter(r => r.college_name && resolve(String(r.college_name)).key === myCollegeKey).length;
        if (collegeCount >= cap) {
          return json({
            ok: false,
            error: `Maximum ${cap} participants per college allowed for ${slug}. All ${cap} slots from ${myCollegeName} are already taken.`,
          }, 409);
        }
      }
    }
    const lock = Boolean(payload.lock);
    const { data, error } = await db
      .from("participants")
      .update({
        selected_events: selected,
        is_locked: lock,
        locked_at: lock ? new Date().toISOString() : null,
      })
      .eq("participant_id", session.actor_id)
      .eq("is_locked", false)
      .select("*")
      .single();
    if (error) return json({ ok: false, error: error.message }, 500);
    return json({ ok: true, participant: data });
  }

  // --- Coordinator / Faculty / Admin Scoring & Management ---
  if (action === "scores_list") {
    const session = await requireSession(["Admin", "Faculty", "Coordinator"]);
    if (!session) return json({ ok: false, error: "Unauthorized" }, 401);
    let q = db.from("event_results").select("*");
    if (session.role === "Coordinator") {
      q = q.in("event_slug", session.assigned_events);
    }
    const { data, error } = await q;
    if (error) return json({ ok: false, error: error.message }, 500);
    return json({ ok: true, results: data ?? [] });
  }

  if (action === "scores_upsert") {
    const session = await requireSession(["Admin", "Faculty", "Coordinator"]);
    if (!session) return json({ ok: false, error: "Unauthorized" }, 401);
    const eventSlug = String(payload.eventSlug ?? "");
    const publish = Boolean(payload.published);
    const entries = Array.isArray(payload.entries) ? payload.entries : [];

    if (publish && entries.some((e) => String((e as { teamName?: string })?.teamName ?? "").trim().toUpperCase().startsWith("TEST_"))) {
      return json({ ok: false, error: "Dummy TEST_ entries cannot be published to live Results." }, 400);
    }

    if (session.role === "Coordinator") {
      if (!session.assigned_events.includes(eventSlug)) {
        return json({ ok: false, error: "Forbidden: event not assigned to coordinator." }, 403);
      }
      const { data: current } = await db
        .from("event_results")
        .select("published")
        .eq("event_slug", eventSlug)
        .maybeSingle();
      if (current?.published) {
        return json({ ok: false, error: "Published scores are locked for Coordinators." }, 403);
      }
    }

    const now = new Date().toISOString();
    const { data, error } = await db
      .from("event_results")
      .upsert(
        {
          event_slug: eventSlug,
          published: publish,
          entries,
          updated_by: `${session.actor_name} (${session.role})`,
          updated_at: now,
          published_at: publish ? now : null,
        },
        { onConflict: "event_slug" }
      )
      .select("*")
      .single();
    if (error) return json({ ok: false, error: error.message }, 500);
    return json({ ok: true, sheet: data });
  }

  if (action === "admin_list_participants") {
    const session = await requireSession(["Admin", "Faculty", "Coordinator"]);
    if (!session) return json({ ok: false, error: "Unauthorized" }, 401);
    const limit = Math.min(1000, Math.max(1, Number(payload.limit ?? 500)));
    const offset = Math.max(0, Number(payload.offset ?? 0));
    const { data, error } = await db
      .from("participants")
      .select(
        "participant_id,full_name,dob,mobile,gender,college_name,department,year_of_study,team_name,team_members,sheet_event_titles,selected_events,is_locked,locked_at,accommodation_required,payment_status"
      )
      .order("college_name", { ascending: true })
      .range(offset, offset + limit - 1);
    if (error) return json({ ok: false, error: error.message }, 500);
    const rows = (data ?? []) as Array<{ selected_events?: string[] }>;
    if (session.role === "Coordinator") {
      const allowed = new Set(session.assigned_events);
      const { data: teams, error: teamError } = await db.from("teams")
        .select("event_rosters").eq("is_locked", true);
      if (teamError) return json({ ok: false, error: teamError.message }, 500);
      const assigned = new Set<string>();
      for (const team of teams ?? []) {
        for (const slug of allowed) {
          for (const id of team.event_rosters[slug] ?? []) assigned.add(id);
        }
      }
      return json({
        ok: true,
        participants: (data ?? []).filter(r => assigned.has(r.participant_id) ||
          (r.selected_events ?? []).some((s: string) => soloEvents.has(s) && allowed.has(s))),
      });
    }
    return json({ ok: true, participants: rows });
  }

  if (action === "admin_list_teams") {
    const session = await requireSession(["Admin", "Faculty", "Coordinator"]);
    if (!session) return json({ ok: false, error: "Unauthorized" }, 401);
    const limit = Math.min(1000, Math.max(1, Number(payload.limit ?? 500)));
    const offset = Math.max(0, Number(payload.offset ?? 0));
    const { data, error } = await db
      .from("teams")
      .select(
        "id,team_name,leader_id,college_name,selected_events,event_rosters,is_locked,locked_at,created_at,team_members(participant_id,full_name,department,year_of_study,role,added_at)"
      )
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);
    if (error) return json({ ok: false, error: error.message }, 500);
    const rows = (data ?? []) as Array<{ selected_events?: string[] }>;
    if (session.role === "Coordinator") {
      const allowed = new Set(session.assigned_events);
      return json({
        ok: true,
        teams: (data ?? []).filter(t => t.is_locked).map(t => {
          const selected_events = (t.selected_events as string[]).filter(s => allowed.has(s));
          const ids = new Set(selected_events.flatMap(s => t.event_rosters[s] ?? []));
          return {
            ...t, selected_events,
            event_rosters: Object.fromEntries(selected_events.map(s => [s, t.event_rosters[s]])),
            team_members: t.team_members.filter((m: { participant_id: string }) => ids.has(m.participant_id)),
          };
        }).filter(t => t.selected_events.length > 0),
      });
    }
    return json({ ok: true, teams: rows });
  }

  // --- Participant Team Endpoints ---
  if (action === "team_read_self") {
    const session = await requireSession(["Participant"]);
    if (!session) return json({ ok: false, error: "Unauthorized" }, 401);
    const { data: mem } = await db
      .from("team_members")
      .select("team_id")
      .eq("participant_id", session.actor_id)
      .maybeSingle();
    if (!mem?.team_id) return json({ ok: true, team: null });
    const { data: team } = await db
      .from("teams")
      .select("*, team_members(*)")
      .eq("id", mem.team_id)
      .maybeSingle();
    // Only expose addresses for the roster resolved from this participant session.
    if (team?.team_members?.length) {
      const ids = team.team_members.map((m: { participant_id: string }) => m.participant_id);
      if (ids.includes(session.actor_id)) {
        const { data: contacts } = await db.from("participants")
          .select("participant_id,email").eq("team_id", mem.team_id).in("participant_id", ids);
        const emails = new Map((contacts ?? []).map(c => [c.participant_id, c.email]));
        for (const member of team.team_members) member.email = emails.get(member.participant_id) ?? null;
      }
    }
    return json({ ok: true, team: team ?? null });
  }

  async function findTeamConflict(pid: string): Promise<string | null> {
    const cleanPid = pid.trim().toUpperCase();
    const [{ data: leadRows }, { data: memRows }] = await Promise.all([
      db.from("teams").select("team_name").eq("leader_id", cleanPid).limit(1),
      db.from("team_members").select("team_id").eq("participant_id", cleanPid).limit(1),
    ]);
    if (Array.isArray(leadRows) && leadRows.length > 0) {
      return String(leadRows[0]?.team_name || "another team");
    }
    if (Array.isArray(memRows) && memRows.length > 0) {
      const { data: teamRow } = await db
        .from("teams")
        .select("team_name")
        .eq("id", memRows[0].team_id)
        .maybeSingle();
      return String(teamRow?.team_name || "another team");
    }
    return null;
  }

  async function syncTeamMembersOnParticipants(
    teamId: string,
    teamName: string,
    members: Array<{ participant_id: string; full_name: string; department?: string | null; year_of_study?: string | null; role: string }>,
    removedPid?: string
  ) {
    const summary = members.map((m) => ({
      participantId: m.participant_id,
      fullName: m.full_name,
      department: m.department ?? undefined,
      yearOfStudy: m.year_of_study ?? undefined,
      role: m.role,
    }));
    const now = new Date().toISOString();
    for (const m of members) {
      await db
        .from("participants")
        .update({
          team_id: teamId,
          team_name: teamName,
          team_role: m.role,
          team_members: summary,
          updated_at: now,
        })
        .eq("participant_id", m.participant_id);
    }
    if (removedPid) {
      await db
        .from("participants")
        .update({
          team_id: null,
          team_name: null,
          team_role: null,
          team_members: [],
          updated_at: now,
        })
        .eq("participant_id", removedPid.trim().toUpperCase());
    }
  }

  if (action === "team_check_conflict") {
    const session = await requireSession(["Participant"]);
    if (!session) return json({ ok: false, error: "Unauthorized" }, 401);
    const pid = String(payload.participantId ?? "").trim().toUpperCase();
    if (!pid) return json({ ok: false, error: "Participant ID required" }, 400);
    const conflictTeamName = await findTeamConflict(pid);
    return json({ ok: true, conflictTeamName });
  }

  if (action === "team_create") {
    const session = await requireSession(["Participant"]);
    if (!session) return json({ ok: false, error: "Unauthorized" }, 401);
    const teamName = String(payload.teamName ?? "").trim();
    const collegeName = String(payload.collegeName ?? "").trim() || "Participating College";
    const joinCode = String(payload.joinCode ?? "").trim().toUpperCase();
    if (!teamName) return json({ ok: false, error: "Team name required" }, 400);

    const rawMembers = Array.isArray(payload.members) ? payload.members : [];
    const memberRows = rawMembers.length > 0
      ? rawMembers.map((m: Record<string, unknown>) => ({
          participant_id: String(m.participantId ?? "").trim().toUpperCase(),
          full_name: String(m.fullName ?? "").trim() || String(m.participantId ?? "").trim().toUpperCase(),
          department: m.department ? String(m.department) : null,
          year_of_study: m.yearOfStudy ? String(m.yearOfStudy) : null,
          role: String(m.participantId ?? "").trim().toUpperCase() === session.actor_id ? "leader" : "member",
        }))
      : [{
          participant_id: session.actor_id,
          full_name: session.actor_name,
          department: null,
          year_of_study: null,
          role: "leader",
        }];

    for (const m of memberRows) {
      const conflict = await findTeamConflict(m.participant_id);
      if (conflict) {
        return json({ ok: false, error: `${m.full_name} (${m.participant_id}) is already in team "${conflict}".` }, 409);
      }
    }

    const insertRow: Record<string, unknown> = {
      team_name: teamName,
      college_name: collegeName,
      leader_id: session.actor_id,
      selected_events: [],
      is_locked: false,
    };
    if (joinCode) insertRow.join_code = joinCode;

    const { data: team, error } = await db
      .from("teams")
      .insert(insertRow)
      .select("*")
      .single();
    if (error?.code === "23505" && error.message.includes("teams_unique_name")) {
      return json({ ok: false, error: "That team name is already taken. Choose a different name." }, 409);
    }
    if (error || !team) return json({ ok: false, error: error?.message ?? "Create failed" }, 400);

    const { error: memErr } = await db.from("team_members").insert(
      memberRows.map((m) => ({
        team_id: team.id,
        ...m,
      }))
    );
    if (memErr) {
      await db.from("teams").delete().eq("id", team.id);
      return json({ ok: false, error: memErr.message ?? "Failed to add team members" }, 400);
    }

    await syncTeamMembersOnParticipants(String(team.id), teamName, memberRows);
    return json({ ok: true, team, members: memberRows });
  }

  if (action === "team_add_member") {
    const session = await requireSession(["Participant"]);
    if (!session) return json({ ok: false, error: "Unauthorized" }, 401);
    const teamId = String(payload.teamId ?? "").trim();
    const m = (payload.member ?? {}) as Record<string, unknown>;
    const pid = String(m.participantId ?? "").trim().toUpperCase();
    if (!teamId || !pid) return json({ ok: false, error: "teamId and member required" }, 400);

    const { data: team } = await db.from("teams").select("*").eq("id", teamId).maybeSingle();
    if (!team) return json({ ok: false, error: "Team not found" }, 404);
    if (team.leader_id !== session.actor_id) return json({ ok: false, error: "Only Team Leader can add members" }, 403);
    if (team.is_locked) return json({ ok: false, error: "Team is locked" }, 403);

    const conflict = await findTeamConflict(pid);
    if (conflict) return json({ ok: false, error: `${pid} is already in team "${conflict}".` }, 409);

    const newRow = {
      team_id: teamId,
      participant_id: pid,
      full_name: String(m.fullName ?? "").trim() || pid,
      department: m.department ? String(m.department) : null,
      year_of_study: m.yearOfStudy ? String(m.yearOfStudy) : null,
      role: "member",
    };
    const { error } = await db.from("team_members").insert(newRow);
    if (error) return json({ ok: false, error: error.message }, 400);

    const { data: allMembers } = await db.from("team_members").select("*").eq("team_id", teamId);
    await syncTeamMembersOnParticipants(teamId, String(team.team_name), (allMembers ?? []) as Array<{ participant_id: string; full_name: string; department?: string | null; year_of_study?: string | null; role: string }>);
    return json({ ok: true });
  }

  if (action === "team_remove_member") {
    const session = await requireSession(["Participant"]);
    if (!session) return json({ ok: false, error: "Unauthorized" }, 401);
    const teamId = String(payload.teamId ?? "").trim();
    const pid = String(payload.participantId ?? "").trim().toUpperCase();
    if (!teamId || !pid) return json({ ok: false, error: "teamId and participantId required" }, 400);

    const { data: team } = await db.from("teams").select("*").eq("id", teamId).maybeSingle();
    if (!team) return json({ ok: false, error: "Team not found" }, 404);
    if (team.leader_id !== session.actor_id) return json({ ok: false, error: "Only Team Leader can remove members" }, 403);
    if (team.is_locked) return json({ ok: false, error: "Team is locked" }, 403);
    if (pid === team.leader_id) return json({ ok: false, error: "Team Leader cannot be removed" }, 400);

    const { error } = await db.from("team_members").delete().eq("team_id", teamId).eq("participant_id", pid);
    if (error) return json({ ok: false, error: error.message }, 400);

    const { data: allMembers } = await db.from("team_members").select("*").eq("team_id", teamId);
    await syncTeamMembersOnParticipants(teamId, String(team.team_name), (allMembers ?? []) as Array<{ participant_id: string; full_name: string; department?: string | null; year_of_study?: string | null; role: string }>, pid);
    return json({ ok: true });
  }

  if (action === "team_rename") {
    return json({ ok: false, error: "Team names cannot be renamed after creation." }, 403);
  }

  if (action === "team_join") {
    const session = await requireSession(["Participant"]);
    if (!session) return json({ ok: false, error: "Unauthorized" }, 401);
    const joinCode = String(payload.joinCode ?? "").trim().toUpperCase();
    const { data: team } = await db.from("teams").select("*").eq("join_code", joinCode).maybeSingle();
    if (!team) return json({ ok: false, error: "Invalid join code." }, 404);
    if (team.is_locked) return json({ ok: false, error: "Team is already locked." }, 403);
    const { error } = await db.from("team_members").insert({
      team_id: team.id,
      participant_id: session.actor_id,
      full_name: session.actor_name,
      role: "member",
    });
    if (error) return json({ ok: false, error: error.message }, 400);
    return json({ ok: true, team });
  }

  if (action === "team_update_events" || action === "team_lock") {
    const session = await requireSession(["Participant"]);
    if (!session) return json({ ok: false, error: "Unauthorized" }, 401);
    const teamId = String(payload.teamId ?? "");
    const { data: team } = await db.from("teams").select("*").eq("id", teamId).maybeSingle();
    if (!team || String(team.leader_id).toUpperCase() !== session.actor_id) {
      return json({ ok: false, error: "Only Team Leader can modify team events." }, 403);
    }
    if (team.is_locked) return json({ ok: false, error: "Team cart is locked." }, 403);
    const patch =
      action === "team_lock"
        ? { is_locked: true, locked_at: new Date().toISOString(), event_rosters: payload.eventRosters ?? {} }
        : {
            selected_events: Array.isArray(payload.selectedEvents) ? payload.selectedEvents : [],
            ...(payload.eventRosters != null ? { event_rosters: payload.eventRosters } : {}),
          };
    const { data: updated, error } = await db
      .from("teams")
      .update(patch)
      .eq("id", teamId)
      .eq("is_locked", false)
      .select("*")
      .single();
    if (error) return json({ ok: false, error: error.message }, 500);
    return json({ ok: true, team: updated });
  }

  // --- Master Admin Exclusive Operations ---
  if (action === "admin_save_participant") {
    const session = await requireSession(["Admin"]);
    if (!session) return json({ ok: false, error: "Master Admin access required" }, 403);
    const pid = String(payload.participantId ?? "").trim().toUpperCase();
    const { data, error } = await db
      .from("participants")
      .update(payload.patch as Record<string, unknown>)
      .eq("participant_id", pid)
      .select("*")
      .single();
    if (error) return json({ ok: false, error: error.message }, 500);
    return json({ ok: true, participant: data });
  }

  if (action === "admin_update_team") {
    const session = await requireSession(["Admin"]);
    if (!session) return json({ ok: false, error: "Master Admin access required" }, 403);
    const teamId = String(payload.teamId ?? "");
    const { data, error } = await db
      .from("teams")
      .update(payload.patch as Record<string, unknown>)
      .eq("id", teamId)
      .select("*")
      .single();
    if (error) return json({ ok: false, error: error.message }, 500);
    return json({ ok: true, team: data });
  }

  if (action === "admin_disband_team") {
    const session = await requireSession(["Admin"]);
    if (!session) return json({ ok: false, error: "Master Admin access required" }, 403);
    const teamId = String(payload.teamId ?? "");
    const now = new Date().toISOString();
    const { data: teamRow } = await db.from("teams").select("leader_id").eq("id", teamId).maybeSingle();
    const { data: memRows } = await db.from("team_members").select("participant_id").eq("team_id", teamId);
    const affectedIds = [
      ...(teamRow?.leader_id ? [String(teamRow.leader_id).trim().toUpperCase()] : []),
      ...(memRows ?? []).map((m) => String((m as { participant_id: string }).participant_id).trim().toUpperCase()),
    ];
    await db
      .from("participants")
      .update({ team_id: null, team_name: null, team_role: null, team_members: [], updated_at: now })
      .eq("team_id", teamId);
    if (affectedIds.length > 0) {
      await db
        .from("participants")
        .update({ team_id: null, team_name: null, team_role: null, team_members: [], updated_at: now })
        .in("participant_id", [...new Set(affectedIds)]);
    }
    await db.from("team_members").delete().eq("team_id", teamId);
    const { error } = await db.from("teams").delete().eq("id", teamId);
    if (error) return json({ ok: false, error: error.message }, 500);
    return json({ ok: true });
  }

  if (action === "audit_list") {
    const session = await requireSession(["Admin"]);
    if (!session) return json({ ok: false, error: "Master Admin access required" }, 403);
    const { data, error } = await db
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) return json({ ok: false, error: error.message }, 500);
    return json({ ok: true, logs: data ?? [] });
  }

  if (action === "audit_append") {
    const session = await requireSession(["Admin", "Faculty", "Coordinator"]);
    if (!session) return json({ ok: false, error: "Unauthorized" }, 401);
    const { error } = await db.from("audit_logs").insert(payload.entry as Record<string, unknown>);
    if (error) return json({ ok: false, error: error.message }, 500);
    return json({ ok: true });
  }

  if (action === "admin_unlock_participant") {
    const session = await requireSession(["Admin"]);
    if (!session) return json({ ok: false, error: "Master Admin access required" }, 403);
    const pid = String(payload.participantId ?? "").trim().toUpperCase();
    const { data, error } = await db
      .from("participants")
      .update({ is_locked: false, locked_at: null })
      .eq("participant_id", pid)
      .select("*")
      .single();
    if (error) return json({ ok: false, error: error.message }, 500);
    return json({ ok: true, participant: data });
  }

  if (action === "admin_delete_participant") {
    const session = await requireSession(["Admin"]);
    if (!session) return json({ ok: false, error: "Master Admin access required" }, 403);
    const pid = String(payload.participantId ?? "").trim().toUpperCase();
    if (!pid) return json({ ok: false, error: "participantId required" }, 400);

    // 1. Revoke any active participant login sessions
    await db.from("app_sessions").delete().eq("role", "Participant").eq("actor_id", pid);

    // 2. Disband any teams led by this participant and detach their teammates
    const { data: ledTeams } = await db
      .from("teams")
      .select("id")
      .eq("leader_id", pid);
    const ledTeamIds = (ledTeams ?? []).map((t) => String((t as { id: string }).id));
    for (const teamId of ledTeamIds) {
      await db
        .from("participants")
        .update({ team_id: null, team_role: null, team_name: null, team_members: [] })
        .eq("team_id", teamId);
      await db.from("team_members").delete().eq("team_id", teamId);
      await db.from("teams").delete().eq("id", teamId);
    }

    // 3. Remove from any teams where this participant was a member and refresh teammates
    const { data: memberships } = await db
      .from("team_members")
      .select("team_id")
      .eq("participant_id", pid);
    for (const mem of memberships ?? []) {
      const teamId = String((mem as { team_id: string }).team_id);
      if (ledTeamIds.includes(teamId)) continue;
      await db.from("team_members").delete().eq("team_id", teamId).eq("participant_id", pid);
      const { data: team } = await db
        .from("teams")
        .select("team_name")
        .eq("id", teamId)
        .maybeSingle();
      const { data: remaining } = await db
        .from("team_members")
        .select("participant_id,full_name,department,year_of_study,role")
        .eq("team_id", teamId);
      if (team && Array.isArray(remaining)) {
        await syncTeamMembersOnParticipants(
          teamId,
          String(team.team_name ?? ""),
          remaining as Array<{ participant_id: string; full_name: string; department?: string | null; year_of_study?: string | null; role: string }>,
          pid
        );
      }
    }

    // 4. Delete the participant row itself
    const { error } = await db.from("participants").delete().eq("participant_id", pid);
    if (error) return json({ ok: false, error: error.message }, 500);
    return json({ ok: true, deletedId: pid, deletedTeams: ledTeamIds.length });
  }

  if (action === "admin_unlock_team") {
    const session = await requireSession(["Admin"]);
    if (!session) return json({ ok: false, error: "Master Admin access required" }, 403);
    const teamId = String(payload.teamId ?? "");
    const { data, error } = await db
      .from("teams")
      .update({ is_locked: false })
      .eq("id", teamId)
      .select("*")
      .single();
    if (error) return json({ ok: false, error: error.message }, 500);
    return json({ ok: true, team: data });
  }

  return json({ ok: false, error: "Unknown action" }, 400);
});
