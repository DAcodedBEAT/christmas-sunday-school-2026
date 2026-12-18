import assert from "node:assert/strict";
import { test } from "node:test";
import { GLIDE, LEAN_REACH, SWAY, cameraAt, leanToward, swayAt } from "../src/stage3d/camera.js";

const STEPS = Array.from({ length: 400 }, (_, step) => step * SWAY.stepSeconds);
const GLIDE_TIMES = Array.from({ length: 61 }, (_, tick) => (tick * GLIDE.seconds) / 60);

test("the resting sway is whole pixels within its reach", () => {
  STEPS.forEach((seconds) => {
    const { cx, cy } = swayAt(seconds + 0.01);
    assert.ok(Number.isInteger(cx) && Number.isInteger(cy), `${seconds}`);
    assert.ok(Math.abs(cx) <= SWAY.reachX && Math.abs(cy) <= SWAY.reachY, `${seconds}`);
  });
});

test("the sway reaches both sides and moves one pixel at a time", () => {
  const offsets = STEPS.map((seconds) => swayAt(seconds + 0.01).cx);
  assert.ok(offsets.includes(SWAY.reachX) && offsets.includes(-SWAY.reachX));
  offsets.slice(1).forEach((cx, step) => assert.ok(Math.abs(cx - offsets[step]) <= 1));
});

test("the sway holds still between steps", () => {
  const early = swayAt(10 * SWAY.stepSeconds + 0.01);
  const late = swayAt(11 * SWAY.stepSeconds - 0.01);
  assert.deepEqual(early, late);
});

test("the sway starts from rest and reduced motion stays at rest", () => {
  assert.deepEqual(swayAt(0), { cx: 0, cy: 0 });
  assert.deepEqual(swayAt(-1), { cx: 0, cy: 0 });
  assert.deepEqual(swayAt(Infinity), { cx: 0, cy: 0 });
  STEPS.forEach((seconds) =>
    assert.deepEqual(swayAt(seconds, { calmMotion: true }), { cx: 0, cy: 0 }),
  );
});

test("a glide carries the new window in from one screen away and comes to rest", () => {
  [1, -1].forEach((direction) => {
    const start = cameraAt(0, { direction });
    const end = cameraAt(GLIDE.seconds, { direction });
    assert.equal(start.incomingX, direction * GLIDE.distance);
    assert.equal(start.outgoingX, 0);
    assert.equal(start.gliding, true);
    assert.equal(end.incomingX, 0);
    assert.equal(end.gliding, false);
    assert.deepEqual(end.sway, { cx: 0, cy: 0 });
  });
});

test("a glide moves in whole pixels, never backwards, a screen apart", () => {
  const frames = GLIDE_TIMES.map((seconds) => cameraAt(seconds, { direction: 1 }));
  frames.forEach(({ incomingX, outgoingX, sway }) => {
    assert.ok(Number.isInteger(incomingX) && Number.isInteger(outgoingX));
    assert.equal(incomingX - outgoingX, GLIDE.distance);
    assert.deepEqual(sway, { cx: 0, cy: 0 });
  });
  frames.slice(1).forEach(({ incomingX }, tick) => assert.ok(incomingX <= frames[tick].incomingX));
});

test("the window's own animation and the sway begin when the glide ends", () => {
  assert.equal(cameraAt(GLIDE.seconds + 2, {}).settledSeconds, 2);
  assert.ok(cameraAt(0.5, {}).settledSeconds < 0);
});

test("reduced motion cuts to the new window with no glide and no sway", () => {
  [0, 0.3, 1, 5, 60].forEach((seconds) => {
    const camera = cameraAt(seconds, { direction: 1, calmMotion: true });
    assert.equal(camera.gliding, false);
    assert.equal(camera.incomingX, 0);
    assert.deepEqual(camera.sway, { cx: 0, cy: 0 });
    assert.equal(camera.settledSeconds, seconds);
  });
});

test("the first window is cut to, not glided to", () => {
  const camera = cameraAt(0, { glides: false });
  assert.equal(camera.gliding, false);
  assert.equal(camera.incomingX, 0);
});

test("the camera leans toward a window that is off to one side, within its reach", () => {
  assert.equal(leanToward(0), 0);
  assert.equal(leanToward(2), -2);
  assert.equal(leanToward(GLIDE.distance), -LEAN_REACH);
  assert.equal(leanToward(-GLIDE.distance), LEAN_REACH);
});
