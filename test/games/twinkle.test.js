import assert from "node:assert/strict";
import { test } from "node:test";
import { twinkleAlpha } from "../../src/games/twinkle.js";

test("stars hold still in calm-motion mode", () => {
  assert.equal(twinkleAlpha(0, 3, true), twinkleAlpha(1.7, 3, true));
});

test("stars pulse over time and stay visible", () => {
  const values = [0, 0.6, 1.2, 1.8].map((seconds) => twinkleAlpha(seconds, 0, false));
  assert.ok(new Set(values).size > 1);
  values.forEach((value) => assert.ok(value >= 0.35 && value <= 0.85));
});
