import assert from "node:assert/strict";
import { test } from "node:test";
import { createShootingStars, createSnowfall } from "../src/sky-effects.js";
import { BOTH, DOUBLE_BLUE, NONE, losingSeats } from "../src/scoring.js";

test("only the loser of a clear win is dimmed", () => {
  assert.deepEqual(losingSeats(0), [1]);
  assert.deepEqual(losingSeats(1), [0]);
  assert.deepEqual(losingSeats(DOUBLE_BLUE), [0]);
  assert.deepEqual(losingSeats(BOTH), []);
  assert.deepEqual(losingSeats(NONE), []);
});

test("snow falls only over the window strip, never the card", () => {
  const snow = createSnowfall({ random: () => 0.999 });
  const seen = [];
  const ctx = { fillStyle: "", fillRect: (x) => seen.push(x) };
  for (let i = 0; i < 20; i += 1) snow.update(0.5, true);
  snow.draw(ctx);
  assert.ok(snow.count() > 0);
  assert.ok(seen.every((x) => x < 570));
});

test("snow stops and clears when it is not wanted", () => {
  const snow = createSnowfall();
  snow.update(2, true);
  assert.ok(snow.count() > 0);
  snow.update(0.1, false);
  assert.equal(snow.count(), 0);
});

test("a shooting star crosses every six seconds while wanted", () => {
  const stars = createShootingStars({ random: () => 0 });
  assert.equal(stars.update(5, true), null);
  assert.ok(stars.update(1, true));
  assert.equal(stars.update(5, true), null);
  assert.equal(stars.update(10, false), null);
  assert.equal(stars.update(5, true), null);
});
