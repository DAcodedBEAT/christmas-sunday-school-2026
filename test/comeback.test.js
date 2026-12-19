import assert from "node:assert/strict";
import { test } from "node:test";
import { createSession } from "../src/session.js";
import { countedResult, trailingSeat } from "../src/comeback.js";
import { BOTH, DOUBLE_BLUE, DOUBLE_GOLD, NONE, winnersOf } from "../src/scoring.js";

test("nobody trails by two stars until the gap reaches two", () => {
  assert.equal(trailingSeat([]), NONE);
  assert.equal(trailingSeat([0, 1, 0]), NONE);
  assert.equal(trailingSeat([BOTH, 0, NONE]), NONE);
});

test("the seat behind by two or more is the trailing seat", () => {
  assert.equal(trailingSeat([0, 0, NONE]), 1);
  assert.equal(trailingSeat([1, 1, 1, 0]), 0);
  assert.equal(trailingSeat([1, 0, 0, BOTH]), NONE);
});

test("only a plain win by the trailing seat counts double", () => {
  assert.equal(countedResult(1, 1), DOUBLE_BLUE);
  assert.equal(countedResult(0, 0), DOUBLE_GOLD);
  assert.equal(countedResult(0, 1), 0);
  assert.equal(countedResult(BOTH, 1), BOTH);
  assert.equal(countedResult(NONE, 1), NONE);
  assert.equal(countedResult(1, NONE), 1);
  assert.equal(countedResult(undefined, 1), undefined);
});

test("a double result earns two stars for one seat", () => {
  assert.deepEqual(winnersOf(DOUBLE_BLUE), [1, 1]);
  assert.deepEqual(winnersOf(DOUBLE_GOLD), [0, 0]);
});

function duelSession(results) {
  const duel = (earlierDuels) => ({ kind: "duel", game: {}, earlierDuels });
  const steps = [duel(), duel(), duel(), duel(2)];
  const session = createSession({
    steps,
    createGame: () => ({ update: () => {}, winner: () => null }),
    notify: () => {},
  });
  results.forEach((result, index) => {
    session.jumpTo(index);
    session.awardByHand(result);
  });
  return session.snapshot();
}

test("the last required duel counts double for a seat two stars behind", () => {
  const now = duelSession([0, 0, NONE, 1]);
  assert.deepEqual(now.beatResults, [0, 0, NONE, DOUBLE_BLUE]);
  assert.deepEqual(now.starOwners, [0, 0, 1, 1]);
  assert.equal(now.result, 1);
});

test("the leader gets no bonus and ties give no double", () => {
  assert.deepEqual(duelSession([0, 0, NONE, 0]).starOwners, [0, 0, 0]);
  assert.deepEqual(duelSession([0, 1, NONE, 1]).starOwners, [0, 1, 1]);
  assert.deepEqual(duelSession([0, 0, NONE, BOTH]).beatResults.at(-1), BOTH);
});
