import assert from "node:assert/strict";
import { test } from "node:test";
import { createStill } from "../../src/games/still.js";
import { NONE } from "../../src/scoring.js";

const FRAME = 1 / 60;
const idle = { pressed: false, x: 0, energy: 0 };
const shaking = { pressed: false, x: 0, energy: 1 };
const twitching = { pressed: true, x: 0, energy: 0 };

function play(game, inputs, seconds) {
  for (let elapsed = 0; elapsed < seconds && game.winner() === null; elapsed += FRAME) {
    game.update(inputs, FRAME);
  }
  return game.winner();
}

test("the player who keeps shaking flinches and the other wins", () => {
  assert.equal(play(createStill(), [idle, shaking], 5), 0);
  assert.equal(play(createStill(), [shaking, idle], 5), 1);
});

test("continuous shaking loses in about a second", () => {
  assert.equal(play(createStill(), [idle, shaking], 0.8), null);
  assert.equal(play(createStill(), [idle, shaking], 1.2), 0);
});

test("both flinching on the same frame earns nobody a star", () => {
  assert.equal(play(createStill(), [shaking, shaking], 5), NONE);
});

test("timeout: the lower wobble wins", () => {
  const game = createStill();
  for (let frame = 0; frame < 20; frame++) game.update([twitching, idle], FRAME);
  assert.equal(play(game, [idle, idle], 11), 1);
});

test("timeout: equal stillness is left for the host to judge", () => {
  assert.equal(play(createStill(), [idle, idle], 11), null);
});

test("a steady tilt and energy inside the dead zone count as still", () => {
  const faint = { pressed: false, x: 0.6, energy: 0.04 };
  assert.equal(play(createStill(), [faint, idle], 11), null);
});

test("update does nothing after a result", () => {
  const game = createStill();
  play(game, [idle, shaking], 5);
  game.update([shaking, idle], 5);
  assert.equal(game.winner(), 0);
});
