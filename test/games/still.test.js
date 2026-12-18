import assert from "node:assert/strict";
import { test } from "node:test";
import { createStill } from "../../src/games/still.js";
import { BOTH, NONE } from "../../src/scoring.js";

const FRAME = 1 / 60;
const DEFAULT_LONGEST_SECONDS = 3 * 12 + 2 * 3;
const FLINCH_SECONDS = 1.2;
const ROUND_SECONDS = 12;
const PAUSE_SECONDS = 3;
const SETTLE_SECONDS = 0.1;
const idle = { pressed: false, x: 0, energy: 0 };
const shaking = { pressed: false, x: 0, energy: 1 };
const twitching = { pressed: true, x: 0, energy: 0 };
const BARELY_MOVING = 0.09;
const MOVING = 0.1;

function run(game, inputs, seconds) {
  for (let elapsed = 0; elapsed < seconds && game.winner() === null; elapsed += FRAME) {
    game.update(inputs, FRAME);
  }
}

function playUntilResult(game, inputs, limitSeconds) {
  run(game, inputs, limitSeconds);
  return game.winner();
}

function flinchRound(game, flincher) {
  const inputs = flincher === 0 ? [shaking, idle] : [idle, shaking];
  run(game, inputs, FLINCH_SECONDS);
}

function restThroughPause(game) {
  run(game, [idle, idle], PAUSE_SECONDS + SETTLE_SECONDS);
}

function timeOutRound(game, inputs) {
  run(game, inputs, ROUND_SECONDS + SETTLE_SECONDS);
}

function resultWhenBothNudgeAfter(shakenRounds, energy) {
  const game = createStill({ rounds: shakenRounds + 1 });
  for (let shaken = 0; shaken < shakenRounds; shaken += 1) {
    run(game, [shaking, shaking], FLINCH_SECONDS);
    restThroughPause(game);
  }
  const nudging = { pressed: false, x: 0, energy };
  timeOutRound(game, [nudging, nudging]);
  return game.winner();
}

test("a player who stays still through all three rounds beats one who shakes", () => {
  const game = createStill();
  const result = playUntilResult(game, [idle, shaking], DEFAULT_LONGEST_SECONDS);
  assert.equal(result, 0);
  assert.equal(playUntilResult(createStill(), [shaking, idle], DEFAULT_LONGEST_SECONDS), 1);
});

test("a flinch ends only that round and the next starts fresh after the pause", () => {
  const game = createStill();
  flinchRound(game, 1);
  assert.equal(game.winner(), null);
  restThroughPause(game);
  run(game, [idle, idle], 5);
  timeOutRound(game, [idle, idle]);
  assert.equal(game.winner(), null);
  restThroughPause(game);
  timeOutRound(game, [idle, idle]);
  assert.equal(game.winner(), 0);
});

test("a player who loses round 1 can still win 2 to 1", () => {
  const game = createStill();
  flinchRound(game, 0);
  restThroughPause(game);
  flinchRound(game, 1);
  restThroughPause(game);
  flinchRound(game, 1);
  assert.equal(game.winner(), 0);
});

test("both flinching on the same frame gives that round to nobody", () => {
  const game = createStill({ rounds: 2 });
  run(game, [shaking, shaking], FLINCH_SECONDS);
  restThroughPause(game);
  flinchRound(game, 1);
  assert.equal(game.winner(), 0);
});

test("a timed-out round goes to the emptier meter", () => {
  const game = createStill({ rounds: 2 });
  for (let frame = 0; frame < 20; frame++) game.update([twitching, idle], FRAME);
  timeOutRound(game, [idle, idle]);
  restThroughPause(game);
  timeOutRound(game, [idle, idle]);
  assert.equal(game.winner(), 1);
});

test("a near tie at the end of a round gives it to both", () => {
  const game = createStill({ rounds: 2 });
  timeOutRound(game, [idle, idle]);
  restThroughPause(game);
  flinchRound(game, 1);
  assert.equal(game.winner(), 0);
});

test("later rounds need less movement to flinch", () => {
  assert.equal(resultWhenBothNudgeAfter(0, MOVING), BOTH);
  assert.equal(resultWhenBothNudgeAfter(1, MOVING), NONE);
  assert.equal(resultWhenBothNudgeAfter(1, BARELY_MOVING), BOTH);
  assert.equal(resultWhenBothNudgeAfter(2, BARELY_MOVING), NONE);
});

test("equal rounds give both and no rounds give nobody", () => {
  const game = createStill({ rounds: 2 });
  flinchRound(game, 0);
  restThroughPause(game);
  flinchRound(game, 1);
  assert.equal(game.winner(), BOTH);
  const nobody = createStill({ rounds: 2 });
  run(nobody, [shaking, shaking], FLINCH_SECONDS);
  restThroughPause(nobody);
  run(nobody, [shaking, shaking], FLINCH_SECONDS);
  assert.equal(nobody.winner(), NONE);
});

test("a steady tilt alone does not count as movement", () => {
  const tilted = { pressed: false, x: 1, energy: 0 };
  const game = createStill({ rounds: 1 });
  timeOutRound(game, [tilted, idle]);
  assert.equal(game.winner(), BOTH);
});

test("update does nothing after a result", () => {
  const game = createStill({ rounds: 1 });
  flinchRound(game, 1);
  game.update([shaking, idle], 50);
  assert.equal(game.winner(), 0);
});

test("a run with no input ends by longestSeconds", () => {
  assert.equal(createStill().longestSeconds, DEFAULT_LONGEST_SECONDS);
  const slack = 5 * FRAME;
  const defaults = createStill();
  assert.equal(playUntilResult(defaults, [idle, idle], DEFAULT_LONGEST_SECONDS + slack), BOTH);
  const short = createStill({ rounds: 2, seconds: 5 });
  assert.equal(short.longestSeconds, 2 * 5 + 3);
  assert.equal(playUntilResult(short, [idle, idle], short.longestSeconds + slack), BOTH);
});

test("after a round each player is told how they did", () => {
  const game = createStill();
  assert.deepEqual(game.roundVerdicts(), [null, null]);
  flinchRound(game, 0);
  assert.deepEqual(game.roundVerdicts(), ["Moved!", "Steady!"]);
});

test("a brief twitch that settles still loses a round to a player who never moved", () => {
  const game = createStill({ rounds: 1 });
  for (let frame = 0; frame < 20; frame++) game.update([twitching, idle], FRAME);
  timeOutRound(game, [idle, idle]);
  assert.equal(game.winner(), 1);
});
