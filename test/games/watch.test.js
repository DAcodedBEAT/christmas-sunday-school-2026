import assert from "node:assert/strict";
import { test } from "node:test";
import { createWatch } from "../../src/games/watch.js";
import { BOTH, NONE } from "../../src/scoring.js";

const FRAME = 1 / 64;
const PATROL_PERIOD = 6;
const PATROL_TURNS = [1.5, 4.5];
const SEEDS = [1, 2, 3, 4, 5];

const idle = { pressed: false, action: false, x: 0, energy: 0 };
const pressing = { ...idle, pressed: true, action: true };
const shaking = { ...idle, energy: 0.8 };
const steadyTilt = { ...idle, x: 0.1, energy: 0.05 };

function seeded(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

function patrolling(time) {
  const along = time % PATROL_PERIOD;
  const goingRight = along < PATROL_TURNS[0] || along >= PATROL_TURNS[1];
  return { ...idle, pressed: true, x: goingRight ? 1 : -1 };
}

function stillInLight(chooser) {
  return (time, game) => (game.lightShining() ? idle : chooser(time, game));
}

const keeper = stillInLight(patrolling);
const stand = () => idle;

function play(game, choosers, duration = Infinity) {
  let time = 0;
  while (game.winner() === null && time < duration - 1e-9) {
    game.update(
      choosers.map((choose) => choose(time, game)),
      FRAME,
    );
    time += FRAME;
  }
  return time;
}

function always(input) {
  return () => input;
}

function jiggling(time) {
  return { ...idle, pressed: true, x: Math.round(time / FRAME) % 2 === 0 ? 1 : -1 };
}

test("a player who tends the flock ends with more sheep than one who does nothing", () => {
  SEEDS.forEach((seed) => {
    const game = createWatch({ random: seeded(seed) });
    play(game, [keeper, stand]);
    const [tended, untended] = game.safeSheep();
    assert.ok(tended > untended, `${tended} vs ${untended}`);
    assert.equal(game.winner(), 0);
  });
});

test("an untended sheep is lost at the edge and stays lost", () => {
  const game = createWatch({ flockSize: 1, strayEvery: 100, random: seeded(3) });
  play(game, [stand, stand], 20);
  assert.deepEqual(game.safeSheep(), [0, 0]);
  play(game, [keeper, stand]);
  assert.deepEqual(game.safeSheep(), [0, 0]);
  assert.equal(game.winner(), NONE);
});

test("moving, pressing or shaking in the light costs exactly one sheep per light", () => {
  [pressing, shaking].forEach((input) => {
    const game = createWatch({ strayEvery: 100, lights: 3, random: seeded(2) });
    play(game, [always(input), stand]);
    const [moved, still] = game.safeSheep();
    assert.equal(still - moved, 3, JSON.stringify(input));
  });
});

test("steering back and forth in the light costs one sheep per light", () => {
  const game = createWatch({ strayEvery: 100, lights: 2, random: seeded(4) });
  play(game, [jiggling, stand]);
  const [moved, still] = game.safeSheep();
  assert.equal(still - moved, 2);
});

test("staying still in the light costs nothing, and steady tilt in the dead zone is still", () => {
  const game = createWatch({ strayEvery: 100, random: seeded(2) });
  play(game, [always(steadyTilt), stand]);
  const [tilted, still] = game.safeSheep();
  assert.equal(tilted, still);
  assert.ok(still >= 7);
});

test("both players get the same straying and the same lights", () => {
  SEEDS.forEach((seed) => {
    const forward = createWatch({ random: seeded(seed) });
    play(forward, [keeper, stand]);
    const swapped = createWatch({ random: seeded(seed) });
    play(swapped, [stand, keeper]);
    assert.deepEqual(swapped.safeSheep(), [...forward.safeSheep()].reverse());
  });
});

test("sheep stray more often as the game goes on", () => {
  const game = createWatch({ flockSize: 200, random: seeded(1) });
  play(game, [stand, stand], 15);
  const earlyStrays = 200 - game.safeSheep()[0];
  play(game, [stand, stand], 15);
  const before = game.safeSheep()[0];
  play(game, [stand, stand], 15);
  const lateStrays = before - game.safeSheep()[0];
  assert.ok(lateStrays > 2 * earlyStrays, `${earlyStrays} then ${lateStrays}`);
});

test("equal safe flocks are a shared win", () => {
  const game = createWatch({ seconds: 30, random: seeded(5) });
  play(game, [keeper, keeper]);
  assert.ok(game.safeSheep()[0] > 0);
  assert.equal(game.winner(), BOTH);
});

test("empty folds on both sides are no winner", () => {
  const game = createWatch({ random: seeded(5) });
  play(game, [stand, stand]);
  assert.deepEqual(game.safeSheep(), [0, 0]);
  assert.equal(game.winner(), NONE);
});

test("the larger safe flock wins", () => {
  const game = createWatch({ random: seeded(1) });
  play(game, [stand, keeper]);
  assert.equal(game.winner(), 1);
});

test("update does nothing after a result", () => {
  const game = createWatch({ seconds: 20, random: seeded(1) });
  play(game, [keeper, stand]);
  const result = game.winner();
  const counts = game.safeSheep();
  for (let frame = 0; frame < 600; frame += 1) game.update([pressing, jiggling(0)], FRAME);
  assert.equal(game.winner(), result);
  assert.deepEqual(game.safeSheep(), counts);
});

test("a game with no input never runs past its longest time", () => {
  [{}, { seconds: 30 }].forEach((settings) => {
    const game = createWatch({ random: seeded(1), ...settings });
    const ran = play(game, [stand, stand]);
    assert.ok(game.winner() !== null);
    assert.ok(ran <= game.longestSeconds + FRAME, `${ran} > ${game.longestSeconds}`);
  });
  assert.equal(createWatch().longestSeconds, 50);
  assert.equal(createWatch({ seconds: 30 }).longestSeconds, 30);
});
