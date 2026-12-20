import assert from "node:assert/strict";
import { test } from "node:test";
import { createJoyConSlot } from "../src/input/joycon-slot.js";

const JOY_CON_RIGHT_PRODUCT_ID = 0x2007;
const REPORT_MILLISECONDS = 15;
const RAW_UNITS_PER_G = 4096;

function fakeJoyCon() {
  const joyCon = new EventTarget();
  joyCon.device = { productId: JOY_CON_RIGHT_PRODUCT_ID };
  let milliseconds = 0;
  joyCon.now = () => milliseconds;
  joyCon.report = (gravity, buttonStatus = {}) => {
    milliseconds += REPORT_MILLISECONDS;
    const reading = { x: { acc: gravity.x }, y: { acc: gravity.y }, z: { acc: gravity.z } };
    const event = new Event("hidinput");
    Object.defineProperty(event, "timeStamp", { value: milliseconds });
    event.detail = { buttonStatus, accelerometers: [reading, reading, reading] };
    joyCon.dispatchEvent(event);
  };
  return joyCon;
}

function rollAboutY(degrees) {
  const radians = (degrees * Math.PI) / 180;
  return { x: 0, y: Math.sin(radians) * RAW_UNITS_PER_G, z: Math.cos(radians) * RAW_UNITS_PER_G };
}

function calibratedSlot(joyCon) {
  const slot = createJoyConSlot(joyCon);
  joyCon.report(rollAboutY(0));
  slot.captureLevel();
  joyCon.report(rollAboutY(40));
  slot.captureTiltedRight();
  return slot;
}

test("a button press shorter than one frame is still seen once", () => {
  const joyCon = fakeJoyCon();
  const slot = createJoyConSlot(joyCon);
  joyCon.report(rollAboutY(0), { sr: true });
  joyCon.report(rollAboutY(0), { sr: false });
  assert.equal(slot.read(joyCon.now()).pressed, true);
  assert.equal(slot.read(joyCon.now()).pressed, false);
});

test("the other half's undefined buttons never count as a press", () => {
  const joyCon = fakeJoyCon();
  const slot = createJoyConSlot(joyCon);
  joyCon.report(rollAboutY(0), { a: undefined, zl: undefined });
  assert.equal(slot.read(joyCon.now()).pressed, false);
});

test("calibration makes steering follow the player's own tilt, whatever the axis or units", () => {
  const joyCon = fakeJoyCon();
  const slot = calibratedSlot(joyCon);
  joyCon.report(rollAboutY(40));
  assert.equal(slot.read(joyCon.now()).x, 1);
  joyCon.report(rollAboutY(-40));
  assert.equal(slot.read(joyCon.now()).x, -1);
  joyCon.report(rollAboutY(0));
  assert.equal(slot.read(joyCon.now()).x, 0);
  joyCon.report(rollAboutY(20));
  assert.ok(slot.read(joyCon.now()).x > 0.2 && slot.read(joyCon.now()).x < 0.8);
});

test("calibration fixes the units, so stillness is calm and shaking is energetic", () => {
  const joyCon = fakeJoyCon();
  const slot = calibratedSlot(joyCon);
  for (let report = 0; report < 100; report += 1) joyCon.report(rollAboutY(0));
  assert.equal(slot.read(joyCon.now()).energy, 0);
  for (let report = 0; report < 100; report += 1) joyCon.report(rollAboutY(report % 2 ? 60 : -60));
  assert.ok(slot.read(joyCon.now()).energy > 0.9);
});

test("a slot reports calibrated only after both captures", () => {
  const joyCon = fakeJoyCon();
  const slot = createJoyConSlot(joyCon);
  joyCon.report(rollAboutY(0));
  slot.captureLevel();
  assert.equal(slot.calibrated(), false);
  joyCon.report(rollAboutY(40));
  slot.captureTiltedRight();
  assert.equal(slot.calibrated(), true);
});

test("a stalled connection reads as still instead of freezing the last tilt", () => {
  const joyCon = fakeJoyCon();
  const slot = calibratedSlot(joyCon);
  joyCon.report(rollAboutY(40));
  assert.equal(slot.read(joyCon.now()).x, 1);
  const stalled = slot.read(joyCon.now() + 301);
  assert.equal(stalled.x, 0);
  assert.equal(stalled.energy, 0);
});

test("a tilt that is not really sideways is refused", () => {
  const joyCon = fakeJoyCon();
  const slot = createJoyConSlot(joyCon);
  joyCon.report(rollAboutY(0));
  slot.captureLevel();
  joyCon.report(rollAboutY(3));
  slot.captureTiltedRight();
  assert.equal(slot.calibrated(), false);
  joyCon.report(rollAboutY(40));
  slot.captureTiltedRight();
  assert.equal(slot.calibrated(), true);
});

test("tilting right before holding level is ignored", () => {
  const joyCon = fakeJoyCon();
  const slot = createJoyConSlot(joyCon);
  joyCon.report(rollAboutY(40));
  slot.captureTiltedRight();
  assert.equal(slot.calibrated(), false);
});

test("a stale report reads as nothing pressed and forgets the held button", () => {
  const joyCon = fakeJoyCon();
  const slot = createJoyConSlot(joyCon);
  joyCon.report(rollAboutY(0), { a: true });
  assert.equal(slot.read(joyCon.now()).pressed, true);
  const stale = slot.read(joyCon.now() + 1000);
  assert.deepEqual([stale.pressed, stale.action, stale.x, stale.energy], [false, false, 0, 0]);
  joyCon.report(rollAboutY(0), {});
  assert.equal(slot.read(joyCon.now()).pressed, false);
  joyCon.report(rollAboutY(0), { a: true });
  assert.equal(slot.read(joyCon.now()).swing, true);
});
