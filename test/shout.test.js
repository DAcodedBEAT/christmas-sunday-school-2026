import assert from "node:assert/strict";
import { test } from "node:test";
import { loudnessOf } from "../src/input/microphone.js";
import { createShoutMeter } from "../src/shout.js";

const FRAME = 1 / 60;
const QUIET = 0.25;
const TALKING = 0.45;
const SHOUTING = 0.75;

function hearFor(meter, level, seconds) {
  for (let elapsed = 0; elapsed < seconds; elapsed += FRAME) meter.hear(level, FRAME);
}

function settleInRoom(meter, level) {
  for (let elapsed = 0; elapsed < 20; elapsed += FRAME) meter.listenToRoom(level, FRAME);
}

test("a good shout held for about a second fills the meter", () => {
  const meter = createShoutMeter();
  settleInRoom(meter, QUIET);
  hearFor(meter, SHOUTING, 0.5);
  assert.equal(meter.reached(), false);
  hearFor(meter, SHOUTING, 0.4);
  assert.equal(meter.reached(), true);
});

test("ordinary talking never fills the meter", () => {
  const meter = createShoutMeter();
  settleInRoom(meter, QUIET);
  hearFor(meter, TALKING, 30);
  assert.equal(meter.filled(), 0);
});

test("in a noisy room the shout has to rise above the noise", () => {
  const meter = createShoutMeter();
  settleInRoom(meter, 0.6);
  hearFor(meter, 0.7, 5);
  assert.equal(meter.reached(), false);
  hearFor(meter, 0.85, 1);
  assert.equal(meter.reached(), true);
});

test("the meter drains when the room goes quiet and can start over", () => {
  const meter = createShoutMeter();
  hearFor(meter, SHOUTING, 0.4);
  const partly = meter.filled();
  hearFor(meter, QUIET, 0.5);
  assert.ok(meter.filled() < partly);
  meter.startOver();
  assert.equal(meter.filled(), 0);
});

test("loudness is 0 for silence, rises with volume and tops out at 1", () => {
  const tone = (amplitude) => Float32Array.from({ length: 512 }, (_, i) => amplitude * Math.sin(i));
  assert.equal(loudnessOf(new Float32Array(512)), 0);
  assert.ok(loudnessOf(tone(0.01)) < loudnessOf(tone(0.1)));
  assert.ok(loudnessOf(tone(0.1)) < loudnessOf(tone(0.5)));
  assert.equal(loudnessOf(tone(4)), 1);
});
