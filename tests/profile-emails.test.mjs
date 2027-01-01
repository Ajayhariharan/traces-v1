import test from "node:test";
import assert from "node:assert/strict";
import { profileEmails } from "../netlify/profile-emails.mjs";

test("email display requires a participant session and current team membership", async t => {
  let valid = false;
  let members = ["A", "B"];
  let reads = 0;
  const read = async () => {
    reads++;
    return ["A", "B", "C", "D", "D"].map(participantId => ({
      participantId, email: participantId + "@example.org", dob: "private",
    }));
  };
  t.mock.method(globalThis, "fetch", async (_, options) => {
    if (!valid) return new Response(null, { status: 401 });
    const action = JSON.parse(options.body).action;
    return Response.json(action === "participant_read_self"
      ? { ok: true, participant: { participant_id: "A", team_id: "team" } }
      : { ok: true, team: { id: "team", team_members: members.map(participant_id => ({ participant_id })) } });
  });
  const get = token => profileEmails(token, {}, read);
  assert.equal((await get("")).status, 401);
  assert.equal((await get("expired")).status, 401);
  assert.equal(reads, 0);
  valid = true;
  members.push("D");
  assert.deepEqual((await get("session")).body, { emails: { A: "A@example.org", B: "B@example.org" } });
  members = ["B"];
  assert.deepEqual((await get("session")).body, { emails: { A: "A@example.org" } });
});
