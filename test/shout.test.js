import assert from "node:assert/strict";
import { test } from "node:test";
import { loudnessOf } from "../src/input/microphone.js";
import { createShoutMeter, keyWordsOf, saysTheLine } from "../src/shout.js";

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

test("the words worth listening for are the longer, distinctive ones in the line", () => {
  assert.deepEqual(keyWordsOf("Do not be afraid!"), ["afraid"]);
  assert.deepEqual(keyWordsOf("Glory to God in the highest heaven!"), [
    "glory",
    "highest",
    "heaven",
  ]);
  assert.deepEqual(keyWordsOf("My eyes have seen your salvation!"), ["eyes", "seen", "salvation"]);
  assert.deepEqual(keyWordsOf("Get up and go!"), []);
});

test("one distinctive word is enough to count as saying the line", () => {
  assert.equal(saysTheLine("do not be afraid", "Do not be afraid!"), true);
  assert.equal(saysTheLine("um don't be Afraid.", "Do not be afraid!"), true);
  assert.equal(saysTheLine("do not be a frog", "Do not be afraid!"), false);
});

test("a line of only short words has to be heard in full", () => {
  assert.equal(saysTheLine("okay get up and go", "Get up and go!"), true);
  assert.equal(saysTheLine("get up", "Get up and go!"), false);
});
