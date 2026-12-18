import assert from "node:assert/strict";
import { test } from "node:test";
import { createCradle } from "../../src/games/cradle.js";
import { BOTH, NONE } from "../../src/scoring.js";

const FRAME = 1 / 64;
const SETTLE = 2 * FRAME;
const GENTLE_ENERGY = 0.2;
const ROUGH_ENERGY = 1;
const ROUGH_SECONDS = 0.3;
const SLIP = { from: 5, seconds: 1.5 };
const TINY_SLIP = { from: 5, seconds: 0.2 };
const SPARSE_INTERRUPTIONS = { interruptionEvery: 12, random: () => 0.5 };
const SPARSE_INTERRUPTION_TIMES = [27, 37.2];
const HUSH_DELAY = 0.3;
const MASH_EVERY_SECONDS = 0.5;

const idle = { pressed: false, action: false, x: 0, energy: 0 };

const tilting = (sway) => ({ ...idle, pressed: true, x: sway, energy: GENTLE_ENERGY });
const keying = (sway) => ({ ...tilting(sway), x: Math.abs(sway) < 0.5 ? 0 : Math.sign(sway) });
const opposing = (sway) => tilting(-sway);
const holdingStill = () => idle;

function slipping(slip, player = tilting) {
  return (sway, time) =>
    time >= slip.from && time < slip.from + slip.seconds ? idle : player(sway, time);
}

function shakingOnce(sway, time) {
  const shaking = time >= SLIP.from && time < SLIP.from + ROUGH_SECONDS;
  return { ...tilting(sway), energy: shaking ? ROUGH_ENERGY : GENTLE_ENERGY };
}

function hushingAt(times) {
  return (sway, time) => {
    const hushing = times.some((at) => time >= at + HUSH_DELAY && time < at + HUSH_DELAY + SETTLE);
    return { ...tilting(sway), swing: hushing };
  };
}

function hushingEvery(seconds) {
  return (sway, time) => ({ ...tilting(sway), swing: time % seconds < SETTLE });
}

function holdingAction(sway) {
  return { ...tilting(sway), action: true };
}

function play(players, settings = {}) {
  const game = createCradle({ random: () => 0.5, ...settings });
  let time = 0;
  while (game.winner() === null) {
    const inputs = players.map((player) => player(game.sway(), time));
    game.update(inputs, FRAME);
    time += FRAME;
  }
  return game.winner();
}

test("a player who follows the sway beats one who holds still", () => {
  assert.equal(play([tilting, holdingStill]), 0);
  assert.equal(play([holdingStill, keying]), 1);
});

test("on and off keys follow the sway as well as smooth tilting", () => {
  assert.equal(play([tilting, keying]), BOTH);
});

test("rocking against the sway does worse than rocking with it", () => {
  assert.equal(play([opposing, tilting]), 1);
});

test("a rough shake knocks the sleep meter back", () => {
  assert.equal(play([tilting, shakingOnce]), 0);
});

test("a hushed interruption costs nothing and an ignored one costs meter", () => {
  const slip = slipping(SLIP, hushingAt(SPARSE_INTERRUPTION_TIMES));
  assert.equal(play([hushingAt(SPARSE_INTERRUPTION_TIMES), slip], SPARSE_INTERRUPTIONS), 0);
  assert.equal(play([tilting, slip], SPARSE_INTERRUPTIONS), 1);
});

test("a hush with no animal calling knocks the meter, so mashing hush loses to hushing on cue", () => {
  const strayHush = hushingAt([SLIP.from]);
  assert.equal(play([strayHush, tilting], { interruptionEvery: Infinity }), 1);
  const masher = hushingEvery(MASH_EVERY_SECONDS);
  assert.equal(play([masher, hushingAt(SPARSE_INTERRUPTION_TIMES)], SPARSE_INTERRUPTIONS), 1);
});

test("an action button held without a fresh swing does not hush", () => {
  assert.equal(play([holdingAction, tilting], SPARSE_INTERRUPTIONS), BOTH);
  assert.equal(
    play([holdingAction, hushingAt(SPARSE_INTERRUPTION_TIMES)], SPARSE_INTERRUPTIONS),
    1,
  );
});

test("a flick of the Joy-Con hushes like a fresh press", () => {
  const flick = (sway, time) => ({ ...tilting(sway), swing: time % 0.5 < SETTLE });
  assert.equal(play([flick, hushingAt(SPARSE_INTERRUPTION_TIMES)], SPARSE_INTERRUPTIONS), 1);
});

function playFor(players, seconds) {
  const game = createCradle({ random: () => 0.5, interruptionEvery: Infinity });
  let time = 0;
  while (time < seconds) {
    game.update(
      players.map((player) => player(game.sway(), time)),
      FRAME,
    );
    time += FRAME;
  }
  return game;
}

test("perfectly timed rocks build a combo and a rough shake breaks it", () => {
  const game = playFor([tilting, holdingStill], 12);
  assert.ok(game.combo(0) >= 4, String(game.combo(0)));
  assert.equal(game.combo(1), 0);
  const shaken = playFor([shakingOnce, tilting], SLIP.from + 1);
  assert.equal(shaken.combo(0), 0);
  assert.ok(shaken.combo(1) >= 2);
});

test("every fifth perfect rock gives a sweet dreams cue and a head start", () => {
  const game = createCradle({ random: () => 0.5, interruptionEvery: Infinity });
  const kinds = [];
  for (let time = 0; time < 14; time += FRAME) {
    game.update([tilting(game.sway()), idle], FRAME);
    kinds.push(...game.takeEvents().map(({ kind }) => kind));
  }
  assert.ok(kinds.includes("big"));
  assert.ok(kinds.includes("good"));
});

test("both players get the same interruptions at the same times", () => {
  const hush = hushingAt(SPARSE_INTERRUPTION_TIMES);
  assert.equal(play([hush, hush], SPARSE_INTERRUPTIONS), BOTH);
  assert.equal(play([tilting, tilting], SPARSE_INTERRUPTIONS), BOTH);
});

test("the fuller meter wins, a near tie is shared and no rise is no winner", () => {
  assert.equal(play([slipping(SLIP), tilting], { interruptionEvery: Infinity }), 1);
  assert.equal(play([slipping(TINY_SLIP), tilting], { interruptionEvery: Infinity }), BOTH);
  assert.equal(play([holdingStill, holdingStill]), NONE);
  assert.equal(play([opposing, opposing]), NONE);
});

test("update does nothing after a result", () => {
  const game = createCradle({ seconds: 3 });
  for (let time = 0; time < 4; time += FRAME) game.update([idle, idle], FRAME);
  assert.equal(game.winner(), NONE);
  for (let time = 0; time < 20; time += FRAME) game.update([tilting(game.sway()), idle], FRAME);
  assert.equal(game.winner(), NONE);
});

test("a game with no input never outlasts its longest time", () => {
  [{}, { seconds: 30 }].forEach((settings) => {
    const game = createCradle({ random: () => 0.5, ...settings });
    let time = 0;
    while (game.winner() === null) {
      game.update([idle, idle], FRAME);
      time += FRAME;
    }
    assert.ok(time <= game.longestSeconds + FRAME, String(time));
    assert.ok(game.longestSeconds === (settings.seconds ?? 45));
  });
});
