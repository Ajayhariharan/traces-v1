import { test } from "node:test";
import assert from "node:assert/strict";
import { loginParticipant } from "../netlify/participant-login.mjs";
import { handler } from "../netlify/functions/lookup.mjs";

const env = { SUPABASE_URL: "https://test.invalid", VITE_SUPABASE_ANON_KEY: "test" };
const row = {
  participant_id: "TEST001", full_name: "Test Participant", dob: "2001-04-03",
  college_name: "Test College", sheet_event_titles: ["Solo Singing"],
  selected_events: ["solo-singing", "symmetry", "groovex"],
};
const input = { participantId: " test001 ", dob: "03/04/2001" };

test("login works without a Sheet and returns the app profile without DOB", async t => {
  Object.assign(process.env, env, { VITE_ENABLE_BACKEND_SECURITY: "false" });
  const fetchMock = t.mock.method(globalThis, "fetch", async () => Response.json({ ok:true, participant:row, token:"test-token" }));
  const response = await handler({ httpMethod: "POST", body: JSON.stringify({ action: "participant_login", ...input }) });
  assert.equal(response.statusCode, 200);
  const result = JSON.parse(response.body);
  assert.equal(result.authenticated, true);
  assert.equal(result.participant.participantId, row.participant_id);
  assert.deepEqual(result.participant.eventTitles, row.sheet_event_titles);
  assert.deepEqual(result.participant.selectedEvents, row.selected_events);
  assert.equal("dob" in result.participant, false);
  assert.equal(fetchMock.mock.callCount(), 1);
  const url = new URL(fetchMock.mock.calls[0].arguments[0]);
  assert.equal(url.pathname, "/functions/v1/traces-api");
  assert.equal(result.token, "test-token");
  assert.equal(JSON.parse(fetchMock.mock.calls[0].arguments[1].body).participantId,"TEST001");
});

test("invalid IDs, mismatched dates, missing dates and phone numbers fail", async t => {
  let rows = [row];
  t.mock.method(globalThis, "fetch", async () => Response.json(rows));
  for (const dob of ["", "9000000000", "2001-03-04", "31/02/2001"]) {
    assert.equal((await loginParticipant({ ...input, dob }, env)).status, 401);
  }
  for (rows of [[], [{ ...row, dob: null }], [{ ...row, dob: "" }]]) {
    assert.equal((await loginParticipant(input, env)).status, 401);
  }
});

test("protected mode requires a successful Supabase session", async t => {
  const config = { ...env, VITE_ENABLE_BACKEND_SECURITY: "true" };
  let token;
  const mock = t.mock.method(globalThis, "fetch", async () => Response.json({ ok: true, participant: row, token }));
  assert.equal((await loginParticipant(input, config)).status, 503);
  token = "test-token";
  const result = await loginParticipant(input, config);
  assert.equal(result.body.token, token);
  assert.equal(JSON.parse(mock.mock.calls[1].arguments[1].body).dob, row.dob);
});

test("database outages fail closed", async t => {
  t.mock.method(globalThis, "fetch", async () => Response.json({}, { status: 403 }));
  assert.equal((await loginParticipant(input, env)).status, 503);
});
