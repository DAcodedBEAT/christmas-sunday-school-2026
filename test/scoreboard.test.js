import assert from "node:assert/strict";
import { test } from "node:test";
import { leadingSeat, medallionTone, scoreboardSummary, starsPerSeat } from "../src/scoreboard.js";
import { BOTH, NONE } from "../src/scoring.js";

const mixedNight = [0, 1, BOTH, undefined, 0, NONE, 0, 1];

test("each seat gets a star for each game it won, and both for a shared game", () => {
  assert.deepEqual(starsPerSeat(mixedNight), [4, 3]);
  assert.deepEqual(starsPerSeat([]), [0, 0]);
});

test("each medallion takes the colour of its game's result", () => {
  assert.deepEqual(mixedNight.map(medallionTone), [
    "gold",
    "blue",
    "both",
    "none",
    "gold",
    "none",
    "gold",
    "blue",
  ]);
});

test("the seat with more stars leads, equal stars share, and no stars means no leader", () => {
  assert.equal(leadingSeat([4, 3]), 0);
  assert.equal(leadingSeat([1, 2]), 1);
  assert.equal(leadingSeat([2, 2]), BOTH);
  assert.equal(leadingSeat([0, 0]), NONE);
});

test("a mixed night crowns the leading seat and counts the room's stars together", () => {
  const summary = scoreboardSummary(mixedNight);
  assert.deepEqual(summary.seatTotals, ["Gold 4 stars", "Blue 3 stars"]);
  assert.equal(summary.crowning, "Gold takes the night!");
  assert.equal(summary.together, "Together you lit 7 stars and finished the whole story.");
});

test("a tie is shared and a single star is singular", () => {
  const summary = scoreboardSummary([0, 1, undefined]);
  assert.deepEqual(summary.seatTotals, ["Gold 1 star", "Blue 1 star"]);
  assert.equal(summary.crowning, "Gold and Blue share the night!");
  assert.equal(summary.together, "Together you lit 2 stars and finished the whole story.");
  assert.equal(scoreboardSummary([1]).crowning, "Blue takes the night!");
});

test("with no games played the room still finished the whole story", () => {
  const summary = scoreboardSummary(Array(8).fill(undefined));
  assert.deepEqual(summary.tones, Array(8).fill("none"));
  assert.deepEqual(summary.seatTotals, ["Gold 0 stars", "Blue 0 stars"]);
  assert.equal(summary.crowning, "The stars are waiting for next time!");
  assert.equal(summary.together, "Together you finished the whole story.");
});
