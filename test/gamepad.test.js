import assert from "node:assert/strict";
import { test } from "node:test";
import { createGamepadInput } from "../src/input/gamepad.js";

const BUTTON_COUNT = 16;
const FRAME = 1 / 60;

function pad(index, { down = [], stick = 0 } = {}) {
  const buttons = Array.from({ length: BUTTON_COUNT }, (_, button) => ({
    pressed: down.includes(button),
  }));
  return { index, buttons, axes: [stick, 0] };
}

function inputWith(...frames) {
  let frame = 0;
  const gamepads = createGamepadInput(() => frames[Math.min(frame, frames.length - 1)]);
  const readNext = () => {
    const inputs = gamepads.read(FRAME);
    frame += 1;
    return inputs;
  };
  return { gamepads, readNext };
}

test("the first controller to press a button plays Gold and the next plays Blue", () => {
  const { gamepads, readNext } = inputWith(
    [pad(3), pad(5)],
    [pad(3), pad(5, { down: [0] })],
    [pad(3, { down: [1] }), pad(5)],
  );
  assert.deepEqual(gamepads.status(), ["none", "none"]);
  readNext();
  assert.equal(readNext()[0].pressed, true);
  assert.deepEqual(
    readNext().map((input) => input.pressed),
    [false, true],
  );
  assert.deepEqual(gamepads.status(), ["connected", "connected"]);
});

test("the stick or the direction buttons steer", () => {
  const { readNext } = inputWith(
    [pad(0, { down: [0] })],
    [pad(0, { stick: -0.9 })],
    [pad(0, { stick: 0.1 })],
    [pad(0, { down: [15] })],
  );
  readNext();
  assert.equal(readNext()[0].x, -1);
  assert.equal(readNext()[0].x, 0);
  assert.equal(readNext()[0].x, 1);
});

test("each new button press adds energy and holding does not", () => {
  const { readNext } = inputWith(
    [pad(0, { down: [0] })],
    [pad(0, { down: [0] })],
    [pad(0)],
    [pad(0, { down: [0] })],
  );
  const afterFirstPress = readNext()[0].energy;
  const whileHolding = readNext()[0].energy;
  readNext();
  const afterSecondPress = readNext()[0].energy;
  assert.ok(whileHolding < afterFirstPress);
  assert.ok(afterSecondPress > whileHolding);
});

test("an unplugged controller gives its seat back", () => {
  const { gamepads, readNext } = inputWith([pad(0, { down: [0] })], []);
  readNext();
  assert.deepEqual(readNext()[0], { pressed: false, action: false, swing: false, x: 0, energy: 0 });
  assert.deepEqual(gamepads.status(), ["none", "none"]);
});

test("direction buttons steer without counting as the action button", () => {
  const { readNext } = inputWith(
    [pad(0, { down: [0] })],
    [pad(0, { down: [14] })],
    [pad(0, { down: [1] })],
  );
  readNext();
  assert.deepEqual([readNext()[0].action, readNext()[0].action], [false, true]);
});

test("a swing is a fresh press of an action button, not a held one", () => {
  const { readNext } = inputWith([pad(0, { down: [0] })], [pad(0, { down: [0] })], []);
  assert.deepEqual(
    [readNext()[0].swing, readNext()[0].swing, readNext()[0].swing],
    [true, false, false],
  );
});

test("pads the skip rule names never take a seat", () => {
  const joyConPad = { ...pad(1, { down: [0] }), id: "Joy-Con (L)" };
  const gamepads = createGamepadInput(
    () => [joyConPad, pad(2, { down: [0] })],
    {},
    (candidate) => candidate.id === "Joy-Con (L)",
  );
  const [gold, blue] = gamepads.read(FRAME);
  assert.equal(gold.pressed, true);
  assert.equal(blue.pressed, false);
  assert.deepEqual(gamepads.status(), ["connected", "none"]);
});
