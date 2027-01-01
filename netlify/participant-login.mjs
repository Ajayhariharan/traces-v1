import { normalizeDob } from "./registration-sheet.mjs";
import { importMissingParticipant, participantClient } from "./registration-sync.mjs";

const invalid = { status: 401, body: { error: "Invalid Participant ID or Date of Birth." } };
const unavailable = { status: 503, body: { error: "Participant login is temporarily unavailable." } };

export async function loginParticipant(input, env) {
  const participantId = String(input.participantId ?? "").trim().toUpperCase();
  const dob = normalizeDob(String(input.dob ?? input.secret ?? ""));
  if (!participantId || !dob) return invalid;
  const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
  const protectedMode = env.VITE_ENABLE_BACKEND_SECURITY === "true";
  const key = protectedMode ? env.VITE_SUPABASE_ANON_KEY : env.SUPABASE_SERVICE_ROLE_KEY || env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return unavailable;

  try {
    let row, token;
    if (protectedMode) {
      const endpoint = env.VITE_TRACES_API_URL || `${url}/functions/v1/traces-api`;
      const authenticate = () => fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
        body: JSON.stringify({ action: "participant_login", participantId, dob }),
      });
      let response = await authenticate();
      if (response.status === 401 && env.TRACES_IMPORT_TOKEN) {
        if (await importMissingParticipant(null, env, participantId, dob)) response = await authenticate();
      } else if (response.status === 401 && env.SUPABASE_SERVICE_ROLE_KEY) {
        const db = participantClient(env);
        const { data, error } = await db.from("participants").select("participant_id").eq("participant_id", participantId).maybeSingle();
        if (error) return unavailable;
        if (!data && await importMissingParticipant(db, env, participantId, dob)) response = await authenticate();
      }
      if (!response.ok) return response.status === 401 ? invalid : unavailable;
      const result = await response.json();
      if (!result.ok || !result.token) return unavailable;
      row = result.participant;
      token = result.token;
    } else {
      const db = participantClient(env);
      const read = () => db.from("participants")
        .select("participant_id,dob,full_name,gender,college_name,department,year_of_study,mobile,sheet_event_titles,selected_events,is_locked,team_name,team_members,accommodation_required,payment_status")
        .eq("participant_id", participantId)
        .maybeSingle();
      let result = await read();
      if (result.error) return unavailable;
      if (!result.data && await importMissingParticipant(db, env, participantId, dob)) {
        // Only the persisted row can establish a session, including concurrent signups.
        result = await read();
        if (result.error) return unavailable;
      }
      row = result.data;
    }
    if (!row || row.participant_id !== participantId || normalizeDob(row.dob) !== dob) return invalid;
    const participant = {
      participantId,
      fullName: row.full_name,
      email: row.email || undefined,
      gender: row.gender || undefined,
      collegeName: row.college_name || "Participating College",
      department: row.department || "",
      yearOfStudy: row.year_of_study || "",
      maskedMobile: row.mobile || "Not provided",
      eventTitles: row.sheet_event_titles ?? [],
      selectedEvents: row.selected_events ?? [],
      isLocked: Boolean(row.is_locked),
      teamName: row.team_name || undefined,
      teamMembers: row.team_members ?? [],
      accommodationRequired: row.accommodation_required || "",
      paymentStatus: row.payment_status || "",
    };
    return { status: 200, body: { authenticated: true, participant, token } };
  } catch {
    return unavailable;
  }
}
