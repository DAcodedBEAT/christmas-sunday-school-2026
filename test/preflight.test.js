import assert from "node:assert/strict";
import { test } from "node:test";
import { CHECK, MISSING, NOT_USED, OK, preflightReport } from "../src/preflight.js";

const ALL_GOOD = {
  keysSeen: new Set(["KeyA", "KeyJ"]),
  joyCons: ["calibrated", "calibrated"],
  gamepads: ["connected", "connected"],
  microphoneListening: true,
  speechAvailable: true,
  soundTestPlayed: true,
  rumbleTested: true,
  soundOff: false,
  fullScreen: true,
};

const statusOf = (facts, id) => preflightReport(facts).rows.find((each) => each.id === id)?.status;
const verdictOf = (facts) => preflightReport({ ...ALL_GOOD, ...facts }).verdict;

test("everything working is ready on all inputs", () => {
  const { rows, verdict } = preflightReport(ALL_GOOD);
  assert.ok(rows.every((each) => each.status === OK));
  assert.equal(verdict, "READY: all checked inputs work");
});

test("keyboard is OK only once both players pressed a key", () => {
  assert.equal(statusOf({ ...ALL_GOOD, keysSeen: new Set() }, "keyboard"), CHECK);
  assert.equal(statusOf({ ...ALL_GOOD, keysSeen: new Set(["KeyW", "KeyD"]) }, "keyboard"), CHECK);
  assert.equal(statusOf({ ...ALL_GOOD, keysSeen: new Set(["KeyW", "KeyL"]) }, "keyboard"), OK);
  assert.equal(statusOf({ ...ALL_GOOD, keysSeen: new Set(["KeyQ", "KeyZ"]) }, "keyboard"), CHECK);
});

test("a joy-con row follows its status and never fails the verdict", () => {
  const facts = { ...ALL_GOOD, joyCons: ["none", "connected"] };
  assert.equal(statusOf(facts, "joycon-gold"), NOT_USED);
  assert.equal(statusOf(facts, "joycon-blue"), CHECK);
  assert.equal(statusOf(ALL_GOOD, "joycon-gold"), OK);
  assert.match(preflightReport(facts).rows[1].advice, /keyboard works instead/);
  assert.equal(verdictOf({ joyCons: ["none", "none"] }), "READY: all checked inputs work");
  assert.equal(verdictOf({ joyCons: ["connected", "none"] }), "READY: the keyboard works");
});

test("a controller row is OK once a controller joined", () => {
  const facts = { ...ALL_GOOD, gamepads: ["none", "connected"] };
  assert.equal(statusOf(facts, "gamepad-gold"), NOT_USED);
  assert.equal(statusOf(facts, "gamepad-blue"), OK);
  assert.equal(verdictOf({ gamepads: ["none", "none"] }), "READY: all checked inputs work");
});

test("a microphone that is not listening is missing and says Space still works", () => {
  const facts = { ...ALL_GOOD, microphoneListening: false };
  const microphone = preflightReport(facts).rows.find((each) => each.id === "microphone");
  assert.equal(microphone.status, MISSING);
  assert.equal(microphone.optional, false);
  assert.match(microphone.advice, /story still moves on with Space/);
  assert.match(microphone.advice, /press M now/);
  assert.match(verdictOf(facts), /^NOT READY: Microphone/);
});

test("speech recognition is optional and never fails the verdict", () => {
  const facts = { speechAvailable: false };
  assert.equal(statusOf({ ...ALL_GOOD, ...facts }, "speech"), CHECK);
  assert.equal(verdictOf(facts), "READY: the keyboard works");
  assert.match(
    preflightReport(ALL_GOOD).rows.find((each) => each.id === "speech").advice,
    /internet/,
  );
});

test("sound says press T until pressed once", () => {
  const waiting = { ...ALL_GOOD, soundTestPlayed: false };
  assert.equal(statusOf(waiting, "sound"), CHECK);
  assert.match(preflightReport(waiting).rows.find((each) => each.id === "sound").advice, /Press T/);
  assert.match(verdictOf(waiting), /^NOT READY: Sound/);
  assert.equal(statusOf(ALL_GOOD, "sound"), OK);
});

test("a silent rehearsal with sound=off is still READY", () => {
  const verdict = preflightReport({ ...ALL_GOOD, soundOff: true }).verdict;
  assert.match(verdict, /^READY/);
});

test("sound switched off in the address is a CHECK that says so", () => {
  const facts = { ...ALL_GOOD, soundOff: true, soundTestPlayed: true };
  const sound = preflightReport(facts).rows.find((each) => each.id === "sound");
  assert.equal(sound.status, CHECK);
  assert.match(sound.advice, /Sound is switched off in the address \(sound=off\)/);
});

test("full screen is optional", () => {
  assert.equal(statusOf({ ...ALL_GOOD, fullScreen: false }, "fullscreen"), CHECK);
  assert.equal(verdictOf({ fullScreen: false }), "READY: the keyboard works");
});

test("a silent keyboard is the first problem named", () => {
  const verdict = verdictOf({ keysSeen: new Set(["KeyA"]), microphoneListening: false });
  assert.match(verdict, /^NOT READY: Keyboard/);
  const keyboard = preflightReport({
    ...ALL_GOOD,
    keysSeen: new Set(["KeyA"]),
  }).rows.find((each) => each.id === "keyboard");
  assert.match(keyboard.advice, /Waiting for Blue/);
});

test("optional rows are flagged and required rows are not", () => {
  const optional = preflightReport(ALL_GOOD).rows.filter((each) => each.optional);
  assert.deepEqual(
    optional.map((each) => each.id),
    [
      "joycon-gold",
      "joycon-blue",
      "gamepad-gold",
      "gamepad-blue",
      "rumble",
      "speech",
      "fullscreen",
    ],
  );
});

test("rumble is missing with no controller, a check until B is pressed, then OK", () => {
  const noControllers = { joyCons: ["none", "none"], gamepads: ["none", "none"] };
  assert.equal(statusOf({ ...ALL_GOOD, ...noControllers }, "rumble"), NOT_USED);
  assert.equal(statusOf({ ...ALL_GOOD, rumbleTested: false }, "rumble"), CHECK);
  assert.equal(statusOf(ALL_GOOD, "rumble"), OK);
  assert.match(
    preflightReport(ALL_GOOD).rows.find((each) => each.id === "rumble").advice,
    /Press B\. Each connected controller should buzz\./,
  );
  assert.match(verdictOf({ rumbleTested: false }), /^READY/);
  assert.equal(verdictOf(noControllers), "READY: all checked inputs work");
});
