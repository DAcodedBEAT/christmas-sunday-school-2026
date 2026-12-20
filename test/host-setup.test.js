import assert from "node:assert/strict";
import { test } from "node:test";
import { keysLine, setupItems } from "../src/host-setup.js";

const base = {
  fullScreen: false,
  soundOff: false,
  musicOn: true,
  microphone: true,
  webHid: true,
  controllers: { joyCons: ["none", "none"], gamepads: [] },
};

test("keys line says where the keys go", () => {
  assert.deepEqual(keysLine(true), { text: "Keys go to the game window. Good.", late: false });
  const bad = keysLine(false);
  assert.equal(bad.late, true);
  assert.match(bad.text, /THIS window/);
});

test("a plain keyboard setup reads cleanly", () => {
  assert.deepEqual(setupItems(base), [
    "Full screen off",
    "Music on",
    "Microphone on",
    "Gold: keyboard (no Joy-Con)",
    "Blue: keyboard (no Joy-Con)",
  ]);
});

test("problems are named and Joy-Con seats show calibration", () => {
  const items = setupItems({
    ...base,
    fullScreen: true,
    soundOff: true,
    microphone: false,
    webHid: false,
    controllers: { joyCons: ["calibrated", "connected"], gamepads: [] },
  });
  assert.deepEqual(items, [
    "Full screen on",
    "Sound is off in the address (sound=off): see step 3",
    "Microphone OFF: see step 4",
    "Joy-Cons need Chrome: this browser has no WebHID",
    "Gold: Joy-Con ready",
    "Blue: Joy-Con connected, NOT calibrated",
  ]);
  assert.equal(setupItems({ ...base, musicOn: false })[1], "Music off");
});
