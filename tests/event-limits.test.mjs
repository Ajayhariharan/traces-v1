import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("database roster limits match every team event in the catalog", () => {
  const catalog = readFileSync(new URL("../src/data/events.ts", import.meta.url), "utf8");
  const migration = readFileSync(new URL("../supabase/migrations/20270103_tarang_and_unique_team_names.sql", import.meta.url), "utf8");
  const entries = catalog.matchAll(/slug: "([^"]+)",[\s\S]*?mode: "(team|both|solo)",\s*teamSize: \{ min: (\d+), max: (\d+) \}/g);
  const limits = Object.fromEntries([...entries]
    .filter(([, , mode]) => mode !== "solo")
    .map(([, slug, , min, max]) => [slug, [Number(min), Number(max)]]));
  const sql = migration.matchAll(/\('([^']+)', (\d+), (\d+)\)/g);
  assert.deepEqual(Object.fromEntries([...sql].map(([, slug, min, max]) =>
    [slug, [Number(min), Number(max)]])), limits);
  assert.deepEqual(limits.tarang, [7, 15]);
  assert.deepEqual(limits["wall-painting"], [4, 4]);
  assert.deepEqual(limits["paper-dressing"], [4, 4]);
});
