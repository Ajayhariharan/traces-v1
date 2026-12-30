import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { loginParticipant } from "../netlify/participant-login.mjs";
import { syncRegistrations } from "../netlify/registration-sync.mjs";
import { config } from "../netlify/functions/import-participants.mjs";

const env = {
  GOOGLE_SERVICE_ACCOUNT_EMAIL: "test@example.invalid",
  GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY: generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey.export({ type: "pkcs8", format: "pem" }),
  GOOGLE_SHEETS_SPREADSHEET_ID: "test",
  VITE_SUPABASE_URL: "https://test.invalid",
  VITE_SUPABASE_ANON_KEY: "test",
};
function fixture(t) {
  const values = [
    ["Participant ID", "Name of the Participant", "Date of birth", "College Name"],
    [" OLD ", "Existing", "01/01/2002", "New value"],
    ["new", "New participant", 36526, "Test College"],
    ["NEW", "New participant", 36526, "Test College"],
    ["INVALID", "No DOB", "", "Skipped"],
    ["CONFLICT", "One", "01/02/2000", "Test College"],
    ["CONFLICT", "Two", "02/02/2000", "Test College"],
  ];
  const original = { participant_id: "OLD", dob: "2000-03-01", selected_events: ["symmetry"], team_name: "Group", is_locked: true };
  const db = new Map([["OLD", structuredClone(original)]]);
  const requests = [];
  t.mock.method(globalThis, "fetch", async (input, opts = {}) => {
    const url = new URL(input);
    const method = opts.method || "GET";
    requests.push(method + " " + url.hostname);
    if (url.hostname === "oauth2.googleapis.com") return Response.json({ access_token: "test" });
    if (url.hostname === "sheets.googleapis.com") return Response.json({ values });
    assert.equal(url.pathname, "/rest/v1/participants");
    if (method === "POST") {
      assert.match(new Headers(opts.headers).get("prefer"), /resolution=ignore-duplicates/);
      assert.equal(url.searchParams.get("on_conflict"), "participant_id");
      const imported = [];
      for (const row of JSON.parse(opts.body)) {
        if (db.has(row.participant_id)) continue;
        db.set(row.participant_id, row);
        imported.push({ participant_id: row.participant_id });
      }
      return Response.json(imported);
    }
    const id = url.searchParams.get("participant_id").slice(3);
    return Response.json(db.has(id) ? [db.get(id)] : []);
  });
  return { db, original, requests };
}

test("five minute sync skips invalid and conflicting rows, never overwrites existing records", async t => {
  const { db, original } = fixture(t);
  assert.equal(config.schedule, "*/5 * * * *");
  assert.deepEqual(await syncRegistrations(env), { inserted: 1, existing: 1, skipped: 4 });
  assert.deepEqual(await syncRegistrations(env), { inserted: 0, existing: 2, skipped: 4 });
  assert.equal(db.get("NEW").dob, "2000-01-01");
  assert.deepEqual(db.get("OLD"), original);
  assert.equal(db.size, 2);
});

test("first login imports only the matched row and reads it back from Supabase", async t => {
  const { db, requests } = fixture(t);
  const login = await loginParticipant({ participantId: "new", dob: "01/01/2000" }, env);
  assert.equal(login.status, 200);
  assert.equal(login.body.participant.fullName, "New participant");
  assert.equal(db.size, 2);
  assert.deepEqual(requests.slice(-2), ["POST test.invalid", "GET test.invalid"]);
});

test("neither existing DOB mismatch nor incorrect first login permits a write", async t => {
  const { requests, db } = fixture(t);
  assert.equal((await loginParticipant({ participantId: "OLD", dob: "2002-01-01" }, env)).status, 401);
  assert.deepEqual(requests, ["GET test.invalid"]);
  assert.equal((await loginParticipant({ participantId: "NEW", dob: "2000-01-02" }, env)).status, 401);
  assert.equal(db.size, 1);
});
