import assert from "node:assert/strict";
import test from "node:test";
import { resolve } from "node:path";
import { createServer } from "vite";

async function loadTeamDb(t) {
  const server = await createServer({
    configFile: false,
    envFile: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    resolve: { alias: { "@": resolve("src") } },
    define: {
      "import.meta.env.VITE_SUPABASE_URL": JSON.stringify("https://test.invalid"),
      "import.meta.env.VITE_SUPABASE_ANON_KEY": JSON.stringify("test-key"),
    },
  });
  t.after(() => server.close());
  return server.ssrLoadModule("/src/lib/teamDb.ts");
}

test("removing team events works without the roster column and preserves other selections", async t => {
  const { updateTeamSelectedEvents } = await loadTeamDb(t);
  const team = {
    id: "11111111-1111-1111-1111-111111111111",
    selectedEvents: ["face-painting", "unvoiced"],
    eventRosters: {},
    members: Array.from({ length: 8 }, (_, i) => ({ participantId: String(i + 1) })),
    isLocked: false,
  };
  const requests = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    requests.push({ url: new URL(url), body: JSON.parse(init.body) });
    return Response.json({ id: team.id });
  });

  const remaining = await updateTeamSelectedEvents(team, ["unvoiced"]);
  const empty = await updateTeamSelectedEvents(remaining, []);
  assert.deepEqual(empty.selectedEvents, []);
  assert.deepEqual(requests.map(r => r.body.selected_events), [["unvoiced"], []]);
  for (const { url, body } of requests) {
    assert.equal(url.searchParams.get("is_locked"), "eq.false");
    assert.equal(url.searchParams.get("id"), "eq." + team.id);
    assert.equal("event_rosters" in body, false);
  }

  const lineups = { "face-painting": ["1", "2"], unvoiced: ["3", "4", "5", "6", "7"] };
  const saved = await updateTeamSelectedEvents(team, team.selectedEvents, lineups);
  assert.deepEqual(requests.at(-1).body.event_rosters, lineups);
  const edited = await updateTeamSelectedEvents(saved, ["face-painting"]);
  assert.deepEqual(edited.eventRosters, { "face-painting": ["1", "2"] });
});

test("six Unvoiced participants persist through save, reload and lock on the original schema", async t => {
  const { fetchTeamForParticipant, updateTeamSelectedEvents, lockTeamRecord, memberEvents } = await loadTeamDb(t);
  const row = {
    id: "11111111-1111-1111-1111-111111111111",
    team_name: "Test", leader_id: "P1", is_locked: false, selected_events: ["unvoiced"],
  };
  const members = Array.from({ length: 8 }, (_, i) => ({
    participant_id: "P" + (i + 1), team_id: row.id, role: i ? "member" : "leader",
  }));
  t.mock.method(globalThis, "fetch", async (url, init) => {
    const endpoint = new URL(url);
    if (endpoint.pathname.endsWith("/team_members")) {
      return Response.json(endpoint.searchParams.has("participant_id") ? [members[0]] : members);
    }
    if (init.method === "PATCH") {
      const patch = JSON.parse(init.body);
      if ("event_rosters" in patch) return Response.json({ code: "PGRST204" }, { status: 400 });
      Object.assign(row, patch);
    }
    return Response.json(row);
  });

  const team = await fetchTeamForParticipant("P1");
  const lineup = { unvoiced: ["P1", "P2", "P3", "P4", "P5", "P6"] };
  await updateTeamSelectedEvents(team, team.selectedEvents, lineup);
  const reloaded = await fetchTeamForParticipant("P1");
  assert.deepEqual(reloaded.selectedEvents, ["unvoiced"]);
  assert.deepEqual(reloaded.eventRosters, lineup);
  await assert.rejects(lockTeamRecord(reloaded, { unvoiced: ["P1", "P2", "P3", "P4", "P4"] }));
  await assert.rejects(lockTeamRecord(reloaded, { unvoiced: ["P2", "P3", "P4", "P5", "P6", "P7"] }), /team leader/);
  await lockTeamRecord(reloaded, reloaded.eventRosters);
  const locked = await fetchTeamForParticipant("P7");
  assert.equal(locked.isLocked, true);
  assert.deepEqual(locked.eventRosters, lineup);
  assert.deepEqual(memberEvents(locked, "P6"), ["unvoiced"]);
  assert.deepEqual(memberEvents(locked, "P7"), []);
});
