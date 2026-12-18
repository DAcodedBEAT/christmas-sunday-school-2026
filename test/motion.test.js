import assert from "node:assert/strict";
import { test } from "node:test";
import { isSwing, nextShake, shakeEnergy, STILL_SHAKE, tiltSteering } from "../src/input/motion.js";

const SECONDS_PER_REPORT = 0.015;
const STREAM_SECONDS = 3;

function streamEnergies(accelerationAt) {
  let shake = STILL_SHAKE;
  const energies = [];
  for (let seconds = 0; seconds < STREAM_SECONDS; seconds += SECONDS_PER_REPORT) {
    shake = nextShake(shake, accelerationAt(seconds), SECONDS_PER_REPORT);
    energies.push(shakeEnergy(shake));
  }
  return energies;
}

function lastSecondOf(energies) {
  return energies.slice(-Math.round(1 / SECONDS_PER_REPORT));
}

function tiltedGravity(degrees) {
  const radians = (degrees * Math.PI) / 180;
  return { x: Math.sin(radians), y: 0, z: Math.cos(radians) };
}

function jitter(seconds) {
  return Math.round(seconds / SECONDS_PER_REPORT) % 2 === 0 ? 0.001 : -0.001;
}

test("holding still gives about zero energy in any orientation", () => {
  const orientations = [
    { x: 0, y: 0, z: 1 },
    { x: 0, y: 0, z: -1 },
    { x: 1, y: 0, z: 0 },
    { x: 0, y: -1, z: 0 },
    { x: 0.577, y: 0.577, z: 0.577 },
  ];
  for (const gravity of orientations) {
    const energies = streamEnergies((seconds) => ({ ...gravity, x: gravity.x + jitter(seconds) }));
    assert.ok(Math.max(...energies) < 0.05, JSON.stringify(gravity));
  }
});

test("hard shaking approaches full energy", () => {
  const shaking = (seconds) => ({ x: 2.5 * Math.sin(2 * Math.PI * 5 * seconds), y: 0, z: 1 });
  assert.ok(Math.min(...lastSecondOf(streamEnergies(shaking))) > 0.95);
});

test("gentle rocking of 20 degrees each way at 1 Hz lands in the gentle band", () => {
  const rocking = (seconds) => tiltedGravity(20 * Math.sin(2 * Math.PI * seconds));
  const energies = lastSecondOf(streamEnergies(rocking));
  assert.ok(Math.min(...energies) >= 0.15, `min ${Math.min(...energies)}`);
  assert.ok(Math.max(...energies) <= 0.5, `max ${Math.max(...energies)}`);
});

test("tilting left steers negative and tilting right steers positive", () => {
  assert.ok(tiltSteering(tiltedGravity(-30), "x", 1) < -0.9);
  assert.ok(tiltSteering(tiltedGravity(30), "x", 1) > 0.9);
  assert.ok(tiltSteering(tiltedGravity(30), "x", -1) < -0.9);
});

test("small tilts fall inside the dead zone and steering stays within -1..1", () => {
  assert.equal(tiltSteering(tiltedGravity(3), "x", 1), 0);
  assert.equal(tiltSteering(tiltedGravity(-3), "x", 1), 0);
  assert.equal(tiltSteering(tiltedGravity(90), "x", 1), 1);
  assert.equal(tiltSteering({ x: 0, y: 0, z: 0 }, "x", 1), 0);
});

test("a swing is a fast jerk, at most once every third of a second", () => {
  const still = { x: 0, y: 0, z: 1 };
  const flicked = { x: 3, y: 0, z: 1 };
  assert.equal(isSwing(flicked, still, 0.01, 1), true);
  assert.equal(isSwing(flicked, still, 0.01, 1, 20), true);
  assert.equal(isSwing(flicked, still, 0.01, 1, 200), false);
  assert.equal(isSwing(flicked, still, 0.01, 0.1), false);
  assert.equal(isSwing({ x: 0.05, y: 0, z: 1 }, still, 0.01, 1), false);
  assert.equal(isSwing(flicked, null, 0.01, 1), false);
});

function swingsDuring(accelerationAt, seconds) {
  let shake = STILL_SHAKE;
  let previousSample = null;
  let lastSwing = -Infinity;
  let swings = 0;
  for (let time = 0; time < seconds; time += SECONDS_PER_REPORT) {
    const sample = accelerationAt(time);
    if (isSwing(sample, previousSample, SECONDS_PER_REPORT, time - lastSwing, shake.peak)) {
      swings += 1;
      lastSwing = time;
    }
    shake = nextShake(shake, sample, SECONDS_PER_REPORT);
    previousSample = sample;
  }
  return swings;
}

test("a steady hard shake is not a stream of flicks", () => {
  const shaking = (time) => ({ x: 1.5 * Math.sin(2 * Math.PI * 4 * time), y: 0, z: 1 });
  assert.ok(swingsDuring(shaking, 5) <= 1);
});

test("a flick after holding still is a swing", () => {
  const flickAtOneSecond = (time) => ({ x: time > 1 && time < 1.06 ? 4 : 0, y: 0, z: 1 });
  assert.ok(swingsDuring(flickAtOneSecond, 2) >= 1);
});
