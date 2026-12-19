import assert from "node:assert/strict";
import { test } from "node:test";
import { STAGE } from "../src/stage.js";
import { FLIGHT_SECONDS, advance, flightDone, flightPosition } from "../src/star-flight.js";

const path = { from: { x: 800, y: 345 }, to: { x: 1200, y: 60 } };
const SAMPLES = 200;

test("starts at the lane", () => {
  assert.deepEqual(flightPosition(path, 0), path.from);
});

test("ends at the earned stars row", () => {
  assert.deepEqual(flightPosition(path, FLIGHT_SECONDS), path.to);
});

test("never leaves the stage", () => {
  const high = { from: { x: 800, y: 20 }, to: { x: 1590, y: 5 } };
  for (let step = 0; step <= SAMPLES; step += 1) {
    const { x, y } = flightPosition(high, (step / SAMPLES) * FLIGHT_SECONDS);
    assert.ok(x >= 0 && x <= STAGE.width);
    assert.ok(y >= 0 && y <= STAGE.height);
  }
});

test("finishes within 1.2 seconds", () => {
  assert.ok(FLIGHT_SECONDS <= 1.2);
  assert.equal(flightDone(FLIGHT_SECONDS), true);
  assert.equal(flightDone(FLIGHT_SECONDS / 2), false);
});

test("bad or negative time never moves the star off its path", () => {
  assert.deepEqual(flightPosition(path, Number.NaN), path.from);
  assert.deepEqual(flightPosition(path, -5), path.from);
  assert.equal(advance(0.2, Number.NaN), 0.2);
  assert.equal(advance(0.2, -1), 0.2);
  assert.equal(advance(Number.NaN, 0.1), 0.1);
  assert.equal(flightDone(Number.NaN), false);
});
