import assert from "node:assert/strict";
import test from "node:test";
import { keyAction, savedTally, shiftedClockTime, timeLeft } from "../src/host-clock.js";

const plainKey = (code, extra = {}) => ({ code, target: {}, ...extra });

test("time left counts down from the last status", () => {
  assert.deepEqual(timeLeft(600, 30), { text: "Time left 9:30", low: false });
  assert.deepEqual(timeLeft(200, 0), { text: "Time left 3:20", low: true });
});

test("time left says when the session has not started or has run over", () => {
  assert.deepEqual(timeLeft(null, 5), { text: "Time left: not started", low: false });
  assert.deepEqual(timeLeft(10, 70), { text: "Over by 1:00", low: true });
});

test("a saved tally loads only when it is two whole non-negative numbers", () => {
  assert.deepEqual(savedTally("[3,4]", 2), [3, 4]);
  for (const bad of [null, "nope", "[1]", "[1,-2]", "[1,2.5]", '{"a":1}']) {
    assert.deepEqual(savedTally(bad, 2), [0, 0], String(bad));
  }
});

test("keys move the cards and change the points", () => {
  assert.deepEqual(keyAction(plainKey("Space")), { command: "advance" });
  assert.deepEqual(keyAction(plainKey("ArrowLeft")), { command: "back" });
  assert.deepEqual(keyAction(plainKey("KeyG")), { team: 0, change: 1 });
  assert.deepEqual(keyAction(plainKey("KeyB", { shiftKey: true })), { team: 1, change: -1 });
  assert.equal(keyAction(plainKey("KeyX")), null);
});

test("held keys, shortcuts and typing are ignored", () => {
  assert.equal(keyAction(plainKey("Space", { repeat: true })), null);
  assert.equal(keyAction(plainKey("Space", { metaKey: true })), null);
  assert.equal(keyAction({ code: "Space", target: { matches: () => true } }), null);
});

test("the end time moves in minutes and wraps around midnight", () => {
  assert.equal(shiftedClockTime("9:50", -5), "09:45");
  assert.equal(shiftedClockTime("09:58", 5), "10:03");
  assert.equal(shiftedClockTime("23:58", 5), "00:03");
  assert.equal(shiftedClockTime("00:02", -5), "23:57");
});
