import assert from "node:assert/strict";
import { test } from "node:test";
import { createLeap } from "../../src/games/leap.js";
import { BOTH, NONE } from "../../src/scoring.js";

const FRAME = 1 / 64;
const STEADY = 0.3;
const FULL_SHAKE = 1;
const LEAPS_TO_WIN = 3;
const LATE_START_SECONDS = 6;
const WEAK = 0.08;
const GENTLE = 0.1;
const LIMP = 0.07;

const idle = { pressed: false, action: false, swing: false, x: 0, energy: 0 };

const still = () => idle;
const shake =
  (energy = STEADY) =>
  () => ({ ...idle, pressed: true, energy });
const leapInTheGlow =
  (game, energy = STEADY) =>
  () => ({
    ...idle,
    pressed: true,
    energy,
    swing: game.glowing(),
  });
const leapInTheGlowAfter = (game, seconds) => (frame) => ({
  ...idle,
  pressed: true,
  energy: STEADY,
  swing: frame * FRAME >= seconds && game.glowing(),
});
const leapOutsideTheGlow = (game) => () => ({ ...idle, pressed: true, swing: !game.glowing() });
const holdAction =
  (energy = STEADY) =>
  () => ({ ...idle, pressed: true, energy, action: true });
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

test("a player who fills the meter and leaps three times in the glow wins", () => {
  const game = createLeap();
  const finishedAt = play(game, [leapInTheGlow(game, FULL_SHAKE), shake()]);
  assert.equal(game.winner(), 0);
  assert.ok(finishedAt >= 28 && finishedAt <= 32, String(finishedAt));
  assert.equal(game.leaps()[0], LEAPS_TO_WIN);
});

test("a steady first grader finishes in about half a minute, inside the time limit", () => {
  const game = createLeap();
  const finishedAt = play(game, [still, leapInTheGlow(game)]);
  assert.equal(game.winner(), 1);
  assert.ok(finishedAt >= 28 && finishedAt < game.longestSeconds, String(finishedAt));
});

test("a full meter without three leaps does not finish, and leaps outside the glow do not count", () => {
  const game = createLeap();
  play(game, [shake(FULL_SHAKE), leapOutsideTheGlow(game)], 33);
  assert.equal(game.winner(), null);
  assert.deepEqual(game.joys(), [1, 0]);
  assert.deepEqual(game.leaps(), [0, 0]);
});

test("each glow counts one leap, and a held button is not a leap", () => {
  const game = createLeap();
  play(game, [leapInTheGlow(game), holdAction()], 3);
  assert.deepEqual(game.leaps(), [1, 0]);
});

test("when time runs out the player with more joy and leaps wins", () => {
  const game = createLeap();
  play(game, [shake(WEAK), leapInTheGlow(game, WEAK)]);
  assert.equal(game.winner(), 1);
  const shakers = createLeap();
  play(shakers, [shake(GENTLE), shake(LIMP)]);
  assert.equal(shakers.winner(), 0);
});

test("matching players share the game and idle players get no star", () => {
  const twins = createLeap();
  play(twins, [leapInTheGlow(twins), leapInTheGlow(twins)]);
  assert.equal(twins.winner(), BOTH);
  const nobody = createLeap();
  play(nobody, [still, still]);
  assert.equal(nobody.winner(), NONE);
});

test("players who finish in the same frame are separated by who leaped three times first", () => {
  const game = createLeap();
  play(game, [leapInTheGlow(game), leapInTheGlowAfter(game, 4)]);
  assert.equal(game.winner(), 0);
  const swapped = createLeap();
  play(swapped, [leapInTheGlowAfter(swapped, 4), leapInTheGlow(swapped)]);
  assert.equal(swapped.winner(), 1);
});

test("the player behind fills a little faster, but never wins by doing less", () => {
  const game = createLeap();
  play(game, [shake(), startingAfter(LATE_START_SECONDS, shake())], 20);
  const [leader, trailer] = game.joys();
  const gapWithoutCatchUp = (leader * LATE_START_SECONDS) / 20;
  assert.ok(trailer < leader);
  assert.ok(leader - trailer < gapWithoutCatchUp, `${leader} vs ${trailer}`);
  const lazy = createLeap();
  play(lazy, [shake(), shake(WEAK)]);
  assert.equal(lazy.winner(), 0);
});

test("a run with no input ends with no winner at its longest time", () => {
  const game = createLeap({ seconds: 10 });
  const endedAt = play(game, [still, still]);
  assert.equal(game.winner(), NONE);
  assert.ok(Math.abs(endedAt - game.longestSeconds) < 2 * FRAME);
});

test("update does nothing after a result", () => {
  const game = createLeap({ seconds: 5 });
  play(game, [shake(), still]);
  assert.equal(game.winner(), 0);
  const joys = game.joys();
  play(game, [still, shake(FULL_SHAKE)], 5);
  assert.deepEqual([game.winner(), game.joys()], [0, joys]);
});

test("progress is one finite number per player and rises only for the player who advances", () => {
  const game = createLeap();
  const before = game.progress();
  play(game, [shake(), still], 3);
  const after = game.progress();
  assert.equal(after.length, 2);
  assert.ok(after.every(Number.isFinite));
  assert.ok(after[0] > before[0]);
  assert.equal(after[1], before[1]);
});
