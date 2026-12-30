import { createClient } from "@supabase/supabase-js";

const invalid = { status: 401, body: { error: "Invalid Participant ID or Date of Birth." } };
const unavailable = { status: 503, body: { error: "Participant login is temporarily unavailable." } };

export function normalizeDob(value) {
  const raw = String(value ?? "").trim();
  const match = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  const iso = match ? `${match[3]}-${match[2].padStart(2, "0")}-${match[1].padStart(2, "0")}` : raw;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const date = new Date(iso);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === iso ? iso : null;
}

// Shared by Vite and Netlify. No participant data is read from Sheets during login.
export async function loginParticipant(input, env) {
  const participantId = String(input.participantId ?? "").trim().toUpperCase();
  const dob = normalizeDob(input.dob ?? input.secret);
  if (!participantId || !dob) return invalid;
  const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
  const protectedMode = env.VITE_ENABLE_BACKEND_SECURITY === "true";
  const key = protectedMode ? env.VITE_SUPABASE_ANON_KEY : env.SUPABASE_SERVICE_ROLE_KEY || env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return unavailable;

  try {
    let row, token;
    if (protectedMode) {
      const endpoint = env.VITE_TRACES_API_URL || `${url}/functions/v1/traces-api`;
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
        body: JSON.stringify({ action: "participant_login", participantId, dob }),
      });
      if (!response.ok) return response.status === 401 ? invalid : unavailable;
      const result = await response.json();
      if (!result.ok || !result.token) return unavailable;
      row = result.participant;
      token = result.token;
    } else {
      const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
      const { data, error } = await db.from("participants")
        .select("participant_id,dob,full_name,gender,college_name,department,year_of_study,mobile,sheet_event_titles,selected_events,is_locked,team_name,team_members,accommodation_required,payment_status")
        .eq("participant_id", participantId)
        .maybeSingle();
      if (error) return unavailable;
      row = data;
    }
    if (!row || row.participant_id !== participantId || normalizeDob(row.dob) !== dob) return invalid;
    const participant = {
      participantId,
      fullName: row.full_name,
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
