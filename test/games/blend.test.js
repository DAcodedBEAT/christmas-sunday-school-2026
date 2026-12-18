import assert from "node:assert/strict";
import { test } from "node:test";
import { catchUpShare, lerp } from "../../src/games/blend.js";

test("lerp goes from one value to another by share", () => {
  assert.deepEqual(
    [0, 0.25, 1].map((share) => lerp(2, 6, share)),
    [2, 3, 6],
  );
});

test("the catch-up share grows with the gap up to its limit", () => {
  const limit = { limit: 0.25 };
  assert.equal(catchUpShare(0, 1000, limit), 0);
  assert.equal(catchUpShare(100, 1000, limit), 0.15);
  assert.equal(catchUpShare(900, 1000, limit), 0.25);
  assert.equal(catchUpShare(-100, 1000, limit), 0);
});

test("no catch-up inside the dead band, then it grows from its edge", () => {
  const banded = { limit: 0.5, deadBand: 200 };
  assert.equal(catchUpShare(150, 1000, banded), 0);
  assert.equal(catchUpShare(300, 1000, banded), 0.15);
});
