import assert from "node:assert/strict";
import { test } from "node:test";
import { createSkyStars, seededRandom } from "../src/sky.js";
import { STAGE } from "../src/stage.js";

test("the same seed always gives the same sky", () => {
  assert.deepEqual(createSkyStars(seededRandom(7)), createSkyStars(seededRandom(7)));
});

test("every star sits inside the stage, above the horizon", () => {
  createSkyStars(seededRandom(7), 500).forEach((star) => {
    assert.ok(star.x >= 0 && star.x <= STAGE.width);
    assert.ok(star.y >= 0 && star.y < STAGE.height);
    assert.ok(star.glow > 0 && star.glow <= 1);
  });
});
