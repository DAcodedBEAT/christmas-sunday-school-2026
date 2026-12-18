import assert from "node:assert/strict";
import { test } from "node:test";
import { createGamepadInput } from "../src/input/gamepad.js";
import { createJoyConInput, pulseJoyCon } from "../src/input/joycon.js";
import { RUMBLE_PATTERNS, patternLengthMs, patternStrength } from "../src/input/rumble-patterns.js";
import { createRumblePlayer } from "../src/input/rumble-player.js";

const BUTTON_COUNT = 16;
const FRAME = 1 / 60;
const immediately = (work) => work();

function pad(index, { down = [], playEffect } = {}) {
  const buttons = Array.from({ length: BUTTON_COUNT }, (_, button) => ({
    pressed: down.includes(button),
  }));
  return { index, buttons, axes: [0, 0], vibrationActuator: playEffect && { playEffect } };
}

function recordingClock() {
  let ms = 0;
  return { now: () => ms, pass: (more) => (ms += more) };
}

test("patterns are short pulses and the test buzz is the clearest", () => {
  assert.deepEqual(RUMBLE_PATTERNS.good, [{ startMs: 0, durationMs: 60, strength: 0.3 }]);
  assert.equal(patternLengthMs(RUMBLE_PATTERNS.bad), 180);
  assert.ok(patternStrength(RUMBLE_PATTERNS.bad) > patternStrength(RUMBLE_PATTERNS.good));
  assert.equal(RUMBLE_PATTERNS.big.length, 2);
  assert.equal(patternLengthMs(RUMBLE_PATTERNS.tick), 30);
  assert.equal(patternLengthMs(RUMBLE_PATTERNS.buzzTest), 400);
  const strongest = Math.max(...Object.values(RUMBLE_PATTERNS).map(patternStrength));
  assert.equal(patternStrength(RUMBLE_PATTERNS.buzzTest), strongest);
});

test("a pattern under way drops an equal or weaker one but lets a stronger one through", () => {
  const clock = recordingClock();
  const sent = [];
  const rumble = createRumblePlayer((player, pulse) => sent.push([player, pulse.strength]), {
    now: clock.now,
    wait: immediately,
  });
  rumble(0, "bad");
  rumble(0, "good");
  rumble(0, "bad");
  rumble(1, "good");
  rumble(0, "buzzTest");
  clock.pass(500);
  rumble(0, "good");
  rumble(0, "unknown");
  assert.deepEqual(sent, [
    [0, 0.7],
    [1, 0.3],
    [0, 0.8],
    [0, 0.3],
  ]);
});

test("a pulse that throws is swallowed", () => {
  const rumble = createRumblePlayer(
    () => {
      throw new Error("device gone");
    },
    { wait: immediately },
  );
  assert.doesNotThrow(() => rumble(0, "bad"));
});

test("a seated gamepad with a vibration actuator buzzes for its own player only", () => {
  const effects = [];
  const playEffect = (type, effect) => {
    effects.push({ type, ...effect });
    return Promise.reject(new Error("preempted"));
  };
  const pads = [pad(2, { down: [0], playEffect }), pad(4, { playEffect })];
  const gamepads = createGamepadInput(() => pads, { wait: immediately });
  gamepads.read(FRAME);
  gamepads.rumble(0, "bad");
  gamepads.rumble(1, "bad");
  assert.deepEqual(effects, [
    { type: "dual-rumble", duration: 180, strongMagnitude: 0.7, weakMagnitude: 0.35 },
  ]);
});

test("a gamepad without vibration, or no gamepads at all, does nothing quietly", () => {
  const plain = createGamepadInput(() => [pad(0, { down: [0] })], { wait: immediately });
  plain.read(FRAME);
  assert.doesNotThrow(() => plain.rumble(0, "big"));
  const none = createGamepadInput(() => [], { wait: immediately });
  assert.doesNotThrow(() => none.rumble(1, "good"));
});

test("a joy-con pulse enables vibration once, buzzes, then stops", async () => {
  const calls = [];
  const joyCon = {
    enableVibration: async () => calls.push(["enableVibration"]),
    rumble: async (low, high, amplitude) => calls.push(["rumble", low, high, amplitude]),
  };
  await pulseJoyCon(joyCon, { durationMs: 60, strength: 0.3 }, immediately);
  await pulseJoyCon(joyCon, { durationMs: 60, strength: 0.7 }, immediately);
  assert.deepEqual(calls, [
    ["enableVibration"],
    ["rumble", 160, 320, 0.3],
    ["rumble", 160, 320, 0],
    ["rumble", 160, 320, 0.7],
    ["rumble", 160, 320, 0],
  ]);
});

test("a joy-con that refuses rejects, and with none connected rumble does nothing", async () => {
  const refusing = { enableVibration: async () => Promise.reject(new Error("NotAllowedError")) };
  await assert.rejects(pulseJoyCon(refusing, { durationMs: 60, strength: 0.3 }, immediately));
  assert.doesNotThrow(() => createJoyConInput().rumble(0, "buzzTest"));
});
