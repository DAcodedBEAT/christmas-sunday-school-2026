import assert from "node:assert/strict";
import { test } from "node:test";
import { createKeyboardInput } from "../src/input/keyboard.js";

function press(target, type, code) {
  target.dispatchEvent(Object.assign(new Event(type), { code }));
}

test("each player reads only their own keys", () => {
  const target = new EventTarget();
  const keyboard = createKeyboardInput(target);
  press(target, "keydown", "KeyD");
  press(target, "keydown", "KeyI");
  const [gold, blue] = keyboard.read(0);
  assert.deepEqual([gold.x, gold.pressed], [1, true]);
  assert.deepEqual([blue.x, blue.pressed], [0, true]);
  press(target, "keyup", "KeyD");
  press(target, "keyup", "KeyI");
  keyboard.read(0);
  assert.deepEqual(
    keyboard.read(0).map((input) => input.pressed),
    [false, false],
  );
});

test("mashing builds energy and resting lets it fade", () => {
  const target = new EventTarget();
  const keyboard = createKeyboardInput(target);
  for (let taps = 0; taps < 4; taps += 1) {
    press(target, "keydown", "KeyA");
    press(target, "keyup", "KeyA");
  }
  const mashed = keyboard.read(0)[0].energy;
  const rested = keyboard.read(2)[0].energy;
  assert.ok(mashed > 0.5);
  assert.ok(rested < 0.05);
  assert.equal(keyboard.read(0)[1].energy, 0);
});

test("a tap shorter than one frame is still seen once", () => {
  const target = new EventTarget();
  const keyboard = createKeyboardInput(target);
  press(target, "keydown", "KeyW");
  press(target, "keyup", "KeyW");
  assert.equal(keyboard.read(0)[0].pressed, true);
  assert.equal(keyboard.read(0)[0].pressed, false);
});

test("losing window focus releases held keys", () => {
  const target = new EventTarget();
  const keyboard = createKeyboardInput(target);
  press(target, "keydown", "KeyW");
  keyboard.read(0);
  target.dispatchEvent(new Event("blur"));
  assert.equal(keyboard.read(0)[0].pressed, false);
});

test("settling clears energy built up before the round starts", () => {
  const target = new EventTarget();
  const keyboard = createKeyboardInput(target);
  for (let taps = 0; taps < 5; taps += 1) press(target, "keydown", "KeyA");
  keyboard.settle();
  assert.equal(keyboard.read(0)[0].energy, 0);
});

test("any of a player's keys counts as a button press", () => {
  for (const code of ["KeyA", "KeyW", "KeyD"]) {
    const target = new EventTarget();
    const keyboard = createKeyboardInput(target);
    press(target, "keydown", code);
    assert.deepEqual(
      keyboard.read(0).map((input) => input.pressed),
      [true, false],
    );
  }
});

test("a key pressed with Cmd held is never stuck down, since macOS sends no keyup for it", () => {
  const target = new EventTarget();
  const keyboard = createKeyboardInput(target);
  press(target, "keydown", "KeyD");
  target.dispatchEvent(Object.assign(new Event("keydown"), { code: "KeyA", metaKey: true }));
  keyboard.read(0);
  assert.deepEqual(
    keyboard.read(0).map((input) => input.pressed),
    [false, false],
  );
});
