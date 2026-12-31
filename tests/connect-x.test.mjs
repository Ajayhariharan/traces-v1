import assert from "node:assert/strict";
import test from "node:test";
import { calculate, ledger, standings, publicationError } from "../src/lib/connectX.ts";

const bid = {
  no: 1,
  question: "Q1",
  level: "DANGER",
  bid: 200,
  bidTime: 15,
  answerTime: 40,
  outcome: "Correct",
};
const team = { id: "a", teamName: "A", attempts: [bid], verified: true };
test("winning bid is deducted before reward and only the remaining XP is available", () => {
  const result = ledger({
    ...team,
    attempts: [bid, { ...bid, bid: 1400, outcome: "Wrong" }, { ...bid, bid: 0, outcome: "Pass" }],
  });
  assert.deepEqual(
    result.history.map((r) => r.score),
    [1400, 0, 0],
  );
  assert.equal(result.spent, 1600);
  assert.equal(result.earned, 600);
  assert.ok(calculate(bid, result.score).error);
});
test("regular minimums, rewards, time windows and late answers", () => {
  for (const [level, min, seconds, factor] of [
    ["SAFE", 50, 20, 1],
    ["RISK", 100, 30, 2],
    ["DANGER", 150, 40, 3],
  ]) {
    const row = { ...bid, level, bid: min, answerTime: seconds };
    assert.equal(calculate(row, 1000).error, "");
    assert.equal(calculate(row, 1000).earned, min * factor);
    for (const patch of [
      { bid: min - 1 },
      { bidTime: 16 },
      { tieBid: true, bidTime: 6 },
      { answerTime: seconds + 1 },
    ])
      assert.ok(calculate({ ...row, ...patch }, 1000).error);
    const late = calculate(
      { ...row, tieBid: true, bidTime: 5, answerTime: seconds + 1, outcome: "Late answer" },
      1000,
    );
    assert.deepEqual([late.error, late.spent, late.earned], ["", min, 0]);
  }
});
test("special rounds require announced terms", () => {
  const special = { ...bid, limit: 40 };
  assert.equal(calculate({ ...special, level: "Double or Nothing" }, 1000).earned, 400);
  for (const level of ["Jackpot X", "Final X"]) {
    assert.ok(calculate({ ...special, level }, 1000).error);
    const result = calculate({ ...special, level, minimum: 200, multiplier: 4 }, 1000);
    assert.deepEqual([result.error, result.earned], ["", 800]);
  }
});
test("ties require unique sudden death order and verified balances for publication", () => {
  const b = { ...team, id: "b", teamName: "B", suddenDeath: 1 };
  const tied = standings([{ ...team, suddenDeath: 1 }, b]).map((r) => r.entry);
  assert.equal(tied[0].rank, null);
  assert.match(publicationError(tied), /sudden death/);
  const ranked = standings([{ ...team, suddenDeath: 2 }, b]).map((r) => r.entry);
  assert.equal(ranked[0].id, "b");
  assert.equal(publicationError(JSON.parse(JSON.stringify(ranked))), "");
  ranked[0].verified = false;
  assert.ok(publicationError(ranked));
});
