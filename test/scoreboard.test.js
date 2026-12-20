import assert from "node:assert/strict";
import { test } from "node:test";
import {
  crowningDelaySeconds,
  gamesToShow,
  leadingSeat,
  medallionTone,
  scoreboardSummary,
  starsPerSeat,
} from "../src/scoreboard.js";
import { BOTH, NONE } from "../src/scoring.js";

const mixedNight = [0, 1, BOTH, undefined, 0, NONE, 0, 1];

test("each seat gets a star for each game it won, and both for a shared game", () => {
  assert.deepEqual(starsPerSeat(mixedNight), [4, 3]);
  assert.deepEqual(starsPerSeat([]), [0, 0]);
});

test("each medallion takes the color of its game's result", () => {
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
  assert.equal(summary.crowning, "The gold side shone brightest!");
  assert.equal(summary.together, "Together you lit 7 stars and finished the whole story.");
});

test("a tie is shared and a single star is singular", () => {
  const summary = scoreboardSummary([0, 1, undefined]);
  assert.deepEqual(summary.seatTotals, ["Gold 1 star", "Blue 1 star"]);
  assert.equal(summary.crowning, "Both sides shone together!");
  assert.equal(summary.together, "Together you lit 2 stars and finished the whole story.");
  assert.equal(scoreboardSummary([1]).crowning, "The blue side shone brightest!");
});

test("with no games played the room still finished the whole story", () => {
  const summary = scoreboardSummary(Array(8).fill(undefined));
  assert.deepEqual(summary.tones, Array(8).fill("none"));
  assert.deepEqual(summary.seatTotals, ["Gold 0 stars", "Blue 0 stars"]);
  assert.equal(summary.crowning, "The stars are waiting for next time!");
  assert.equal(summary.together, "Together you finished the whole story.");
});

const stayCalm = { name: "Stay calm" };
const leapForJoy = { name: "Leap for joy" };
const nightWatch = { name: "Night watch" };
const goAndTell = { name: "Go and tell" };
const night = [stayCalm, leapForJoy, nightWatch, goAndTell];
const optionalGames = [leapForJoy, goAndTell];
const namesShown = (results) =>
  gamesToShow(night, optionalGames, results).map(({ game }) => game.name);

test("an extra game that was dropped or skipped is left off the scoreboard", () => {
  assert.deepEqual(namesShown([0, undefined, 1, undefined]), ["Stay calm", "Night watch"]);
  assert.deepEqual(namesShown([]), ["Stay calm", "Night watch"]);
});

test("an extra game that was played is shown with its result, even with no winner", () => {
  const shown = gamesToShow(night, optionalGames, [0, BOTH, undefined, NONE]);
  assert.deepEqual(
    shown.map(({ game, result }) => [game.name, medallionTone(result)]),
    [
      ["Stay calm", "gold"],
      ["Leap for joy", "both"],
      ["Night watch", "none"],
      ["Go and tell", "none"],
    ],
  );
});

test("the stars of a night with dropped extra games count only the games shown", () => {
  const shown = gamesToShow(night, optionalGames, [0, undefined, BOTH, 1]);
  const summary = scoreboardSummary(shown.map(({ result }) => result));
  assert.equal(summary.tones.length, shown.length);
  assert.deepEqual(summary.tones, ["gold", "both", "blue"]);
  assert.deepEqual(summary.seatTotals, ["Gold 2 stars", "Blue 2 stars"]);
});

test("a scoreboard with no optional games listed shows every game", () => {
  assert.equal(gamesToShow(night, undefined, []).length, night.length);
});

test("the crowning waits until the last medallion has landed", () => {
  assert.equal(crowningDelaySeconds(1), 1);
  assert.equal(crowningDelaySeconds(8), 2.05);
  assert.equal(crowningDelaySeconds(0), 1);
});
