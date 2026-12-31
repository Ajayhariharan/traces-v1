import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { resolve } from "node:path";
import { editGroups, collegeResolver } from "../supabase/functions/_shared/colleges.ts";
import { parseRows } from "../netlify/registration-sheet.mjs";

const full = "THIAGARAJAR COLLEGE OF ENGINEERING";
const groups = editGroups([], { names: ["T.C.E.", full], name: full });

test("new form header takes precedence over incidental college fields", () => {
  const rows = parseRows([
    ["Participant ID", "Full Name", "DOB", "College email", "Full Name of College / Institution (IN CAPITAL LETTERS)"],
    ["T1", "Test", "2000-01-01", "test@example.invalid", full],
  ]);
  assert.equal(rows[0].collegeName, full);
});

test("approved groups retain their identity through renames and can be removed", () => {
  const next = editGroups(groups, { names: [full, "TCE Madurai"], name: "Official Name" });
  assert.equal(next[0].id, groups[0].id);
  const lookup = collegeResolver(next);
  for (const name of ["tce", " T.C.E. ", "TCE,  Madurai", full]) assert.equal(lookup(name).name, "Official Name");
  assert.notEqual(lookup("TCE Chennai").key, lookup("TCE").key);
  assert.deepEqual(editGroups(next,{remove: next[0].id}), []);
  assert.throws(() => editGroups(next,{names:["Other"], name:"TCE"}));
  assert.throws(() => editGroups(next,{names:["Participating College"], name:full}));
});

test("published solo and team standings and locked colleges use the same mapping", async () => {
  const server = await createServer({ configFile:false, optimizeDeps:{noDiscovery:true,include:[]}, server:{middlewareMode:true,hmr:false,watch:null},
    resolve:{alias:{"@":resolve("src")}}, envFile:false });
  try {
    const { getCollegeLeaderboard, autoRankEntries } = await server.ssrLoadModule("/src/lib/scoresStore.ts");
    const { getLockedRegistrationsByCollege } = await server.ssrLoadModule("/src/lib/localDb.ts");
    const store = {
      "solo-singing": {published:true,entries:[{collegeName:" TCE ",rank:1,score:90}]},
      "group-singing": {published:true,entries:[
        {collegeName:full,rank:2,score:80},
        {collegeName:"Thiagarajar  College of Engineering.",rank:3,score:70}]},
      "connect-x": {published:false,entries:[{collegeName:full,rank:1,score:100}]}
    };
    const before = structuredClone(store);
    assert.equal(getCollegeLeaderboard(store).length,2);
    const result = getCollegeLeaderboard(store,groups);
    assert.equal(result.length,1);
    assert.equal(result[0].collegeName,full);
    assert.equal(result[0].trophyPoints,45); // 30 solo + (20 + 10) / 2 team
    assert.equal(result[0].eventsScored,2);
    const entry = (collegeName, rank, absent=false) => ({collegeName, rank, absent, score:0});
    const example = getCollegeLeaderboard({dynamix:{published:true,entries:[
      entry("A",1),entry("A",2),entry("A",null),entry("A",null),
      entry("B",3),entry("B",null),entry("B",null,true),entry("C",1,true)
    ]}});
    assert.deepEqual(example.map(e=>[e.collegeName,e.trophyPoints]),[["A",12.5],["B",5]]);
    const third = {published:true, entries:[entry("A",3),entry("A",null),entry("A",null)]};
    assert.equal(getCollegeLeaderboard({"solo-singing":third, dynamix:third})[0].trophyPoints,6.67);
    const ranked = autoRankEntries([{score:99,absent:true,rank:1},{score:80}],"solo-singing");
    assert.deepEqual(ranked.map(e=>e.rank),[1,null]);
    assert.equal(result[0].totalScore,240);
    assert.deepEqual(store,before);
    const locked = getLockedRegistrationsByCollege({
      a:{collegeName:full,teamName:"Team A",lockedSlugs:[]},
      b:{collegeName:"TCE",teamName:"Team B",lockedSlugs:[]}
    },groups);
    assert.equal(locked.length,1);
    assert.equal(locked[0].teams.length,2);
  } finally { await server.close(); }
});
