import assert from "node:assert/strict";
import { test } from "node:test";
import { combineInputs } from "../src/input/combine.js";

test("pressed from either source counts", () => {
  const keyboard = [
    { pressed: true, x: 0, energy: 0 },
    { pressed: false, action: false, x: 0, energy: 0 },
  ];
  const joyCons = [
    { pressed: false, action: false, x: 0, energy: 0 },
    { pressed: true, x: 0, energy: 0 },
  ];
  assert.deepEqual(
    combineInputs(keyboard, joyCons).map((input) => input.pressed),
    [true, true],
  );
});

test("the stronger steering and the higher energy win for each player", () => {
  const keyboard = [
    { pressed: false, action: false, swing: false, x: 1, energy: 0.2 },
    { pressed: false, action: false, swing: false, x: -0.3, energy: 0.9 },
  ];
  const joyCons = [
    { pressed: false, action: false, swing: false, x: -0.4, energy: 0.6 },
    { pressed: false, action: false, swing: false, x: -0.8, energy: 0.1 },
  ];
  assert.deepEqual(combineInputs(keyboard, joyCons), [
    { pressed: false, action: false, swing: false, x: 1, energy: 0.6 },
    { pressed: false, action: false, swing: false, x: -0.8, energy: 0.9 },
  ]);
});

test("the action button from either source counts", () => {
  const still = { pressed: false, action: false, x: 0, energy: 0 };
  const acting = { ...still, pressed: true, action: true };
  assert.deepEqual(
    combineInputs([still, acting], [acting, still]).map((input) => input.action),
    [true, true],
  );
});
