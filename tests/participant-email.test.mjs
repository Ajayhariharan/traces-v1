import { test } from "node:test";
import assert from "node:assert/strict";
import { prepareRegistrations } from "../netlify/registration-sync.mjs";
import { loginParticipant } from "../netlify/participant-login.mjs";

test("sync carries email and excludes conflicting addresses for one ID", () => {
  const row = { participantId: "TB00001", fullName: "Mock", dob: "2000-01-01", email: "a@example.org" };
  assert.equal(prepareRegistrations([row])[0].email, row.email);
  assert.deepEqual(prepareRegistrations([row, { ...row, email: "b@example.org" }]), []);
});

test("protected login includes registered email without a sheet request", async t => {
  const mock = t.mock.method(globalThis, "fetch", async () => Response.json({
    ok: true, token: "test", participant: { participant_id: "TB00001", dob: "2000-01-01", email: "a@example.org" },
  }));
  const result = await loginParticipant({ participantId: "TB00001", dob: "2000-01-01" },
    { VITE_SUPABASE_URL: "https://test.invalid", VITE_SUPABASE_ANON_KEY: "mock", VITE_ENABLE_BACKEND_SECURITY: "true" });
  assert.equal(result.body.participant.email, "a@example.org");
  assert.equal(mock.mock.callCount(), 1);
});
