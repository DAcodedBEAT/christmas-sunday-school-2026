import assert from "node:assert/strict";
import { test } from "node:test";
import { seededRandom } from "../../src/art/random.js";
import { createStatues } from "../../src/games/statues.js";
import { LIGHT, nightSchedule } from "../../src/games/statues-schedule.js";
import { NONE } from "../../src/scoring.js";

const FRAME = 1 / 60;
const ROUND_SECONDS = 55;
const SEED = 7;

function runFor(game, seconds) {
  for (let elapsed = 0; elapsed < seconds; elapsed += FRAME) game.update([], FRAME);
}

test("the round runs about 55 seconds and then ends without a winner", () => {
  const game = createStatues({ random: seededRandom(SEED) });
  assert.equal(game.longestSeconds, ROUND_SECONDS);
  runFor(game, ROUND_SECONDS - 1);
  assert.equal(game.winner(), null);
  runFor(game, 2);
  assert.equal(game.winner(), NONE);
});

test("a chime cue comes once each time the light floods in", () => {
  let lights = 0;
  const game = createStatues({ random: seededRandom(SEED), onLight: () => (lights += 1) });
  runFor(game, ROUND_SECONDS + 1);
  const expected = nightSchedule({ seconds: ROUND_SECONDS, random: seededRandom(SEED) }).filter(
    (phase) => phase.kind === LIGHT && phase.from < ROUND_SECONDS,
  ).length;
  assert.ok(expected >= 5, `only ${expected} lights`);
  assert.equal(lights, expected);
});

test("nothing changes after the round has ended", () => {
  let lights = 0;
  const game = createStatues({ random: seededRandom(SEED), onLight: () => (lights += 1) });
  runFor(game, ROUND_SECONDS + 1);
  const lightsAtEnd = lights;
  runFor(game, 20);
  assert.equal(lights, lightsAtEnd);
  assert.equal(game.winner(), NONE);
});
