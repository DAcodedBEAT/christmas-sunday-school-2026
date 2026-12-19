import assert from "node:assert/strict";
import { test } from "node:test";
import { createTell } from "../../src/games/tell.js";
import { BOTH, NONE } from "../../src/scoring.js";

const FRAME = 1 / 64;
const STEADY = 0.3;
const SLOW = 0.2;
const DOORS = 8;
const NEAR_A_DOOR = 60;
const LATE_START_SECONDS = 6;
const STEADY_SPEED = 137.5;

const idle = { pressed: false, action: false, swing: false, x: 0, energy: 0 };

const still = () => idle;
const run =
  (energy = STEADY) =>
  () => ({ ...idle, pressed: true, energy });
const runAndTell =
  (game, player, energy = STEADY) =>
  () => ({
    ...idle,
    pressed: true,
    energy,
    swing: Math.abs(game.doorGaps()[player]) < NEAR_A_DOOR,
  });
const runHoldingAction = () => () => ({ ...idle, pressed: true, energy: STEADY, action: true });
const tellOnTheSpot = () => (frame) => ({ ...idle, pressed: true, swing: frame % 2 === 0 });
const startingAfter = (seconds, script) => (frame) =>
  frame * FRAME < seconds ? idle : script(frame);

function play(game, scripts, limit = game.longestSeconds + 1) {
  let frame = 0;
  while (game.winner() === null && frame * FRAME < limit) {
    game.update(
      scripts.map((script) => script(frame)),
      FRAME,
    );
    frame += 1;
  }
  return frame * FRAME;
}

test("a runner who shares the news at every door lights every window and wins", () => {
  const game = createTell();
  play(game, [runAndTell(game, 0), run()]);
  assert.deepEqual(game.litCounts(), [DOORS, 0]);
  assert.equal(game.winner(), 0);
});

test("two steady runners reach the end of the street in 25 to 33 seconds", () => {
  const game = createTell();
  const endedAt = play(game, [runAndTell(game, 0), runAndTell(game, 1)]);
  assert.ok(endedAt >= 25 && endedAt <= 33, String(endedAt));
  assert.equal(game.winner(), BOTH);
});

test("a slow first grader still reaches nearly every door before time runs out", () => {
  const game = createTell();
  play(game, [runAndTell(game, 0, SLOW), still]);
  assert.ok(game.litCounts()[0] >= DOORS - 2, String(game.litCounts()[0]));
  assert.equal(game.winner(), 0);
});

test("a window is lit only by a fresh flick at a door, and it stays lit", () => {
  const game = createTell();
  play(game, [runHoldingAction(), tellOnTheSpot()], 10);
  assert.deepEqual(game.litCounts(), [0, 0]);
  const telling = createTell();
  play(telling, [runAndTell(telling, 0), still], 8);
  const litSoFar = telling.litCounts()[0];
  assert.ok(litSoFar >= 1);
  play(telling, [run(), still], 5);
  assert.equal(telling.litCounts()[0], litSoFar);
});

test("more lit windows beats getting there first", () => {
  const game = createTell();
  play(game, [run(1), runAndTell(game, 1, SLOW)]);
  assert.equal(game.winner(), 1);
});

test("the game waits for both runners, and ends when both reach the end", () => {
  const game = createTell();
  play(game, [runAndTell(game, 0, 1), still], 30);
  assert.equal(game.winner(), null);
  const both = createTell();
  const endedAt = play(both, [runAndTell(both, 0, 1), runAndTell(both, 1, 1)]);
  assert.ok(endedAt < both.longestSeconds - 10, String(endedAt));
});

test("the runner behind catches up a little", () => {
  const game = createTell();
  play(game, [run(), startingAfter(LATE_START_SECONDS, run())], 20);
  const [leader, trailer] = game.distances();
  assert.ok(trailer < leader);
  assert.ok(leader - trailer < LATE_START_SECONDS * STEADY_SPEED, `${leader} vs ${trailer}`);
});

test("the player with fewer lit windows can share the news from a little farther away", () => {
  const farFromTheDoor = (game, player) => () => {
    const gap = Math.abs(game.doorGaps()[player]);
    return { ...idle, pressed: true, energy: STEADY, swing: gap > 100 && gap < 130 };
  };
  const game = createTell();
  play(game, [runAndTell(game, 0), startingAfter(4, farFromTheDoor(game, 1))], 20);
  assert.ok(game.litCounts()[1] >= 1, String(game.litCounts()));
  const leaderOnly = createTell();
  play(leaderOnly, [farFromTheDoor(leaderOnly, 0), still], 20);
  assert.equal(leaderOnly.litCounts()[0], 0);
});

test("nobody sharing the news is no winner, and it never runs past its longest time", () => {
  const game = createTell({ seconds: 10 });
  const endedAt = play(game, [still, run()]);
  assert.equal(game.winner(), NONE);
  assert.ok(Math.abs(endedAt - game.longestSeconds) < 2 * FRAME);
});

test("update does nothing after a result", () => {
  const game = createTell({ seconds: 6 });
  play(game, [runAndTell(game, 0), still]);
  assert.equal(game.winner(), 0);
  const lit = game.litCounts();
  play(game, [still, runAndTell(game, 1, 1)], 10);
  assert.deepEqual([game.winner(), game.litCounts()], [0, lit]);
});

test("progress is one finite number per player and rises only for the player who advances", () => {
  const game = createTell();
  const before = game.progress();
  play(game, [run(), still], 3);
  const after = game.progress();
  assert.equal(after.length, 2);
  assert.ok(after.every(Number.isFinite));
  assert.ok(after[0] > before[0]);
  assert.equal(after[1], before[1]);
});
