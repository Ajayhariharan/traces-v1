import { readRegistrations } from "./registration-sync.mjs";

// Never use client-supplied IDs or team rosters for this lookup.
export async function profileEmails(token, env, read = readRegistrations) {
  const denied = { status: 401, body: {} };
  if (typeof token !== "string" || !token.trim() || token.length > 256) return denied;
  const key = env.VITE_SUPABASE_ANON_KEY;
  const endpoint = env.VITE_TRACES_API_URL || (env.SUPABASE_URL || env.VITE_SUPABASE_URL) + "/functions/v1/traces-api";
  async function sessionRead(action) {
    const response = await fetch(endpoint, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(8000),
      headers: { "Content-Type": "application/json", apikey: key,
        Authorization: "Bearer " + key, "x-traces-token": token },
      body: JSON.stringify({ action }),
    });
    return response.ok ? response.json() : null;
  }
  try {
    const self = await sessionRead("participant_read_self");
    const id = self?.participant?.participant_id;
    if (!self?.ok || !id) return denied;
    const allowed = new Set([id]);
    if (self.participant.team_id) {
      const result = await sessionRead("team_read_self");
      const team = result?.team;
      if (result?.ok && team?.id === self.participant.team_id &&
          team.team_members?.some(member => member.participant_id === id)) {
        for (const member of team.team_members) allowed.add(member.participant_id);
      }
    }
    const emails = new Map();
    for (const row of await read(env)) {
      if (!allowed.has(row.participantId)) continue;
      // Suppress ambiguous IDs and malformed addresses.
      const valid = !emails.has(row.participantId) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email);
      emails.set(row.participantId, valid ? row.email : "");
    }
    return { status: 200, body: { emails: Object.fromEntries([...emails].filter(([, email]) => email)) } };
  } catch {
    return { status: 503, body: {} };
  }
}
