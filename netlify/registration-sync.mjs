import { createClient } from "@supabase/supabase-js";
import { getAccessToken, normalizePrivateKey, parseRows } from "./registration-sheet.mjs";

export function participantClient(env) {
  const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY ||
    (env.VITE_ENABLE_BACKEND_SECURITY !== "true" && env.VITE_SUPABASE_ANON_KEY);
  if (!url || !key) throw new Error("Supabase import credentials missing");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function readRegistrations(env) {
  const email = env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim().replace(/^["']|["']$/g, "");
  const key = normalizePrivateKey(env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY);
  const id = env.GOOGLE_SHEETS_SPREADSHEET_ID?.trim().replace(/^["']|["']$/g, "");
  const range = (env.GOOGLE_SHEETS_RANGE || "Form responses 1!A:Z").trim().replace(/^["']|["']$/g, "");
  if (!id || !email || !key) throw new Error("Registration sheet credentials missing");
  const token = await getAccessToken(email, key);
  const url = new URL(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(id)}/values/${encodeURIComponent(range)}`);
  url.searchParams.set("valueRenderOption", "UNFORMATTED_VALUE");
  url.searchParams.set("dateTimeRenderOption", "SERIAL_NUMBER");
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error(`Sheet read failed (HTTP ${response.status})`);
  const { values } = await response.json();
  if (!values?.length) throw new Error("Registration sheet missing headers");
  return parseRows(values);
}

export function prepareRegistrations(registrations) {
  const unique = new Map();
  const conflicts = new Set();
  for (const p of registrations) {
    if (!p.participantId || p.participantId.startsWith("#") || !p.dob || !p.fullName) continue;
    const previous = unique.get(p.participantId);
    if (previous && (previous.dob !== p.dob || previous.fullName !== p.fullName || previous.email !== p.email)) {
      conflicts.add(p.participantId);
      continue;
    }
    unique.set(p.participantId, p);
  }
  for (const id of conflicts) unique.delete(id);
  return [...unique.values()].map(p => ({
    participant_id: p.participantId, email: p.email || null, full_name: p.fullName, dob: p.dob,
    college_name: p.collegeName, department: p.department || null,
    year_of_study: p.yearOfStudy || null, gender: p.gender || null,
    mobile: p.phoneLast10 ? `+91 ${p.phoneLast10}` : null,
    sheet_event_titles: p.eventTitles, accommodation_required: p.accommodationRequired || null,
    payment_status: p.paymentStatus,
  }));
}

async function insertNew(db, rows) {
  let inserted = 0;
  for (let i = 0; i < rows.length; i += 250) {
    // ON CONFLICT DO NOTHING keeps simultaneous imports and first logins safe.
    const { data, error } = await db.from("participants")
      .upsert(rows.slice(i, i + 250), { onConflict: "participant_id", ignoreDuplicates: true })
      .select("participant_id");
    if (error) throw new Error(`Registration import failed (${error.code || "Supabase"})`);
    inserted += data.length;
  }
  return inserted;
}

// A narrowly scoped credential lets Netlify insert registrations without a database service key.
async function importBatch(env, rows) {
  if (!env.TRACES_IMPORT_TOKEN) return insertNew(participantClient(env), rows);
  const endpoint = env.VITE_TRACES_API_URL || (env.SUPABASE_URL || env.VITE_SUPABASE_URL) + "/functions/v1/traces-api";
  const key = env.VITE_SUPABASE_ANON_KEY;
  let inserted = 0;
  for (let i = 0; i < rows.length; i += 250) {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: key, Authorization: "Bearer " + key,
        "x-traces-token": env.TRACES_IMPORT_TOKEN },
      body: JSON.stringify({ action: "import_registrations", rows: rows.slice(i, i+250) }),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw Error("Registration import failed (HTTP " + response.status + ")");
    const result = await response.json();
    if (!result.ok || !Number.isInteger(result.inserted)) throw Error("Registration import failed");
    inserted += result.inserted;
  }
  return inserted;
}

export async function syncRegistrations(env) {
  const registrations = await readRegistrations(env);
  const rows = prepareRegistrations(registrations);
  const inserted = await importBatch(env, rows);
  return { inserted, existing: rows.length - inserted, skipped: registrations.length - rows.length };
}

export async function importMissingParticipant(db, env, participantId, dob) {
  if (!env.GOOGLE_SHEETS_SPREADSHEET_ID) return false;
  const rows = prepareRegistrations(await readRegistrations(env));
  const match = rows.find(row => row.participant_id === participantId && row.dob === dob);
  if (!match) return false;
  if (env.TRACES_IMPORT_TOKEN) await importBatch(env, [match]);
  else await insertNew(db, [match]);
  return true;
}
