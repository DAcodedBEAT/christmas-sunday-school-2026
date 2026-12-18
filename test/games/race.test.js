import assert from "node:assert/strict";
import { test } from "node:test";
import { createRace } from "../../src/games/race.js";
import { BOTH, NONE } from "../../src/scoring.js";

const FRAME = 1 / 60;
const idle = { pressed: false, x: 0, energy: 0 };
const shaking = { pressed: false, x: 0, energy: 1 };

function play(game, inputs, seconds) {
  for (let elapsed = 0; elapsed < seconds && game.winner() === null; elapsed += FRAME) {
    game.update(inputs, FRAME);
  }
  return game.winner();
}

test("duel: the player who shakes reaches the goal first", () => {
  assert.equal(play(createRace(), [idle, shaking], 10), 1);
});

test("duel: nobody wins before anyone arrives", () => {
  assert.equal(play(createRace(), [shaking, shaking], 1), null);
});

test("duel: equal effort is a shared win", () => {
  assert.equal(play(createRace(), [shaking, shaking], 10), BOTH);
});

test("cooperative: both must arrive before time runs out", () => {
  assert.equal(play(createRace({ cooperative: true }), [shaking, shaking], 10), BOTH);
  assert.equal(play(createRace({ cooperative: true, seconds: 8 }), [shaking, idle], 10), NONE);
});

test("duel: nobody earns a star when neither player moves", () => {
  assert.equal(play(createRace({ seconds: 2 }), [idle, idle], 3), NONE);
});
