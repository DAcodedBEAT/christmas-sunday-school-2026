import assert from "node:assert/strict";
import { test } from "node:test";
import { BAD, GOOD } from "../../src/games/events.js";
import { createCradle } from "../../src/games/cradle.js";
import { createDoves } from "../../src/games/doves.js";
import { createEcho } from "../../src/games/echo.js";
import { createGifts } from "../../src/games/gifts.js";
import { createLamp } from "../../src/games/lamp.js";
import { createLeap } from "../../src/games/leap.js";
import { createRoad } from "../../src/games/road.js";
import { createStill } from "../../src/games/still.js";
import { createTell } from "../../src/games/tell.js";
import { createWatch } from "../../src/games/watch.js";

const FRAME = 1 / 64;
const MOST_EVENTS_PER_SECOND = 8;
const idle = { pressed: false, action: false, swing: false, x: 0, energy: 0 };
const shaking = { ...idle, energy: 1 };
const pressing = { ...idle, pressed: true, action: true };
const leaningRight = { ...idle, x: 1 };

function cycling(values) {
  let next = 0;
  return () => values[next++ % values.length];
}

const tapping = (frame) => (frame % 2 === 0 ? pressing : idle);
const swinging = (frame) => (frame % 2 === 0 ? { ...pressing, swing: true } : idle);
const walkingAndJumping = (frame) => ({
  ...idle,
  pressed: true,
  energy: 0.3,
  swing: frame % 2 === 0,
});
const pacing = (frame) => ({ ...idle, x: Math.floor(frame / 128) % 2 === 0 ? 1 : -1 });
const walking = () => ({ ...idle, pressed: true, energy: 0.3 });

function playCollecting(game, scripts, limit = game.longestSeconds + 1) {
  const happened = [];
  for (let frame = 0; game.winner() === null && frame * FRAME < limit; frame += 1) {
    game.update(
      scripts.map((script) => script(frame)),
      FRAME,
    );
    happened.push(...game.takeEvents());
  }
  return { happened, seconds: limit };
}

function kindsFor(happened, player) {
  return new Set(happened.filter((event) => event.player === player).map((event) => event.kind));
}

const SCRIPTED_RUNS = {
  still: () => playCollecting(createStill(), [() => shaking, () => idle]),
  echo: () =>
    playCollecting(createEcho({ random: () => 0 }), [
      (frame) => (frame % 4 === 0 ? { ...idle, pressed: true, x: -1 } : idle),
      (frame) => (frame % 4 === 0 ? { ...idle, pressed: true, x: 1 } : idle),
    ]),
  road: () =>
    playCollecting(createRoad({ random: cycling([0.2, 0.7, 0.5, 0.9]) }), [
      walkingAndJumping,
      walking,
    ]),
  cradle: () => playCollecting(createCradle({ random: () => 0.5 }), [swinging, swinging]),
  watch: () => playCollecting(createWatch({ random: () => 0.5 }), [pacing, () => idle]),
  doves: () => playCollecting(createDoves({ random: () => 0.5 }), [tapping, tapping]),
  gifts: () =>
    playCollecting(createGifts({ random: () => 0.5 }), [
      (frame) => (frame % 2 === 0 ? { ...leaningRight, action: true, swing: true } : leaningRight),
      () => leaningRight,
    ]),
  lamp: () => playCollecting(createLamp({ random: () => 0.5 }), [swinging, () => idle]),
  leap: () =>
    playCollecting(createLeap(), [
      (frame) => ({ ...idle, pressed: true, energy: 1, swing: frame % 97 === 0 }),
      () => ({ ...idle, pressed: true, energy: 1 }),
    ]),
  tell: () => playCollecting(createTell(), [walkingAndJumping, walking]),
};

Object.entries(SCRIPTED_RUNS).forEach(([name, run]) => {
  test(`${name} tells of at least one good and one bad moment, a few a second at most`, () => {
    const { happened, seconds } = run();
    const kinds = new Set(happened.map((event) => event.kind));
    assert.ok(kinds.has(GOOD), `${name} good`);
    assert.ok(kinds.has(BAD), `${name} bad`);
    assert.ok(happened.length <= MOST_EVENTS_PER_SECOND * seconds, `${name} ${happened.length}`);
    happened.forEach(({ player }) => assert.ok([0, 1, null].includes(player)));
  });
});

test("events name the player they belong to", () => {
  const { happened } = SCRIPTED_RUNS.still();
  assert.ok(kindsFor(happened, 0).has(BAD));
  assert.ok(kindsFor(happened, 1).has(GOOD));
});
