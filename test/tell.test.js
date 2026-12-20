import assert from "node:assert/strict";
import { test } from "node:test";
import { createTell } from "../src/games/tell.js";

const press = { swing: true, energy: 1 };
const run = { swing: false, energy: 1 };

function litAfter(presses) {
  const game = createTell({ seconds: 100 });
  for (let frame = 0; frame < 600; frame += 1) {
    game.update([presses(frame), run], 1 / 60);
  }
  return game;
}

test("mashing the action key far from a door does not light windows", () => {
  const mashing = litAfter(() => press);
  const idle = litAfter(() => run);
  assert.deepEqual(mashing.litCounts(), idle.litCounts());
});
