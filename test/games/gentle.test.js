import assert from "node:assert/strict";
import { test } from "node:test";
import { createGentle } from "../../src/games/gentle.js";
import { BOTH, NONE } from "../../src/scoring.js";

const FRAME = 1 / 60;
const still = { pressed: false, x: 0, energy: 0 };
const gentle = { pressed: false, x: 0, energy: 0.3 };
const hard = { pressed: false, x: 0, energy: 1 };

function play(game, inputs, seconds) {
  for (let elapsed = 0; elapsed < seconds && game.winner() === null; elapsed += FRAME) {
    game.update(inputs, FRAME);
  }
  return game.winner();
}

test("gentle rocking beats no rocking", () => {
  assert.equal(play(createGentle(), [gentle, still], 10), 0);
});

test("gentle rocking beats hard shaking", () => {
  assert.equal(play(createGentle(), [hard, gentle], 10), 1);
});

test("filling on the same frame is a shared win", () => {
  assert.equal(play(createGentle(), [gentle, gentle], 10), BOTH);
});

test("nobody wins before the meter is full", () => {
  assert.equal(play(createGentle(), [gentle, gentle], 2), null);
});

test("timeout: the higher meter wins, equal meters share, no rocking earns nothing", () => {
  assert.equal(play(createGentle({ seconds: 4 }), [gentle, still], 10), 0);
  assert.equal(play(createGentle({ seconds: 4 }), [gentle, gentle], 10), BOTH);
  assert.equal(play(createGentle({ seconds: 4 }), [still, still], 10), NONE);
});

test("update does nothing after a result", () => {
  const game = createGentle();
  play(game, [gentle, still], 10);
  game.update([still, gentle], 100);
  assert.equal(game.winner(), 0);
});
