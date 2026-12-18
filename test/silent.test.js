import assert from "node:assert/strict";
import { test } from "node:test";
import { soundIsOff } from "../src/silent.js";

test("sound is on unless the page address says sound=off", () => {
  assert.equal(soundIsOff(""), false);
  assert.equal(soundIsOff("?room=fake"), false);
  assert.equal(soundIsOff("?sound=on"), false);
  assert.equal(soundIsOff("?sound=off"), true);
  assert.equal(soundIsOff("?fresh=3&sound=off"), true);
});

test("outside a browser the sound is on", () => {
  assert.equal(soundIsOff(), false);
});
