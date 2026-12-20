import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DIFFICULTY_CHOICES,
  debugKeyAction,
  debugReport,
  levelInUse,
  levelName,
  liveStateLines,
  movedHighlight,
  nextDifficultyChoice,
  pickerEntries,
  pressRestart,
  restartArmed,
  smoothedFps,
} from "../src/debug.js";
import { buildSteps } from "../src/steps.js";
import { beats } from "../src/story.js";
import { questions } from "../src/quiz.js";

const steps = buildSteps({ beats, questions });

test("the picker lists every step in order with plain labels", () => {
  const entries = pickerEntries(steps);
  assert.equal(entries.length, steps.length);
  assert.equal(entries[0].label, "Title");
  assert.equal(entries[1].label, `Story 1: ${beats[0].title}`);
  const firstGameStep = steps.findIndex((step) => step.kind === "duel");
  assert.equal(
    entries[firstGameStep].label,
    `Game ${steps[firstGameStep].beatIndex + 1}: ${steps[firstGameStep].game.name}`,
  );
  assert.match(entries.at(-3).label, /^Quiz \d+: /);
  assert.equal(entries.at(-2).label, "Scoreboard");
  assert.ok(entries.some(({ label }) => label === "Bonus: Statues at night"));
  assert.ok(entries.some(({ label }) => label === "Extra game 3: Leap for joy"));
  assert.ok(entries.some(({ label }) => label === "Extra game 7: Go and tell"));
  assert.equal(entries.at(-1).label, "Closing");
  assert.deepEqual(
    entries.map(({ index }) => index),
    steps.map((_, index) => index),
  );
});

test("the highlight stays inside the list", () => {
  assert.equal(movedHighlight(0, -1, 5), 0);
  assert.equal(movedHighlight(4, 1, 5), 4);
  assert.equal(movedHighlight(2, 1, 5), 3);
});

const key = (code, shiftKey = false) => ({ code, shiftKey });

test("debug keys need Shift so players' D and L never reach them", () => {
  assert.equal(debugKeyAction(key("KeyD"), false), null);
  assert.equal(debugKeyAction(key("KeyD", true), false), "toggle");
  assert.equal(debugKeyAction(key("KeyD", true), true), "toggle");
  assert.equal(debugKeyAction(key("KeyL"), true), null);
  assert.equal(debugKeyAction(key("KeyL", true), true), "difficulty");
});

test("panel keys work only while the panel is open", () => {
  const codes = ["ArrowUp", "ArrowDown", "Enter", "KeyR", "KeyC"];
  assert.deepEqual(
    codes.map((code) => debugKeyAction(key(code), true)),
    ["up", "down", "jump", "restart", "copy"],
  );
  codes.forEach((code) => assert.equal(debugKeyAction(key(code), false), null));
});

test("difficulty cycles from Auto through every level and back", () => {
  const names = [];
  let choice = 0;
  for (let press = 0; press <= DIFFICULTY_CHOICES.length; press += 1) {
    names.push(DIFFICULTY_CHOICES[choice].name);
    choice = nextDifficultyChoice(choice);
  }
  assert.deepEqual(names, [
    "Auto",
    "Much easier",
    "Easier",
    "Standard",
    "Harder",
    "Much harder",
    "Auto",
  ]);
});

test("Auto follows the schedule and any other choice pins the level", () => {
  assert.equal(levelInUse(0, -1), -1);
  assert.equal(levelInUse(1, 2), -2);
  assert.equal(levelInUse(3, 2), 0);
  assert.equal(levelName(-1), "Easier");
});

test("restart needs a second press within five seconds", () => {
  const first = pressRestart(null, 100);
  assert.deepEqual(first, { restart: false, armedAt: 100 });
  assert.equal(restartArmed(first.armedAt, 104), true);
  assert.deepEqual(pressRestart(first.armedAt, 104), { restart: true, armedAt: null });
  assert.equal(restartArmed(first.armedAt, 106), false);
  assert.deepEqual(pressRestart(first.armedAt, 106), { restart: false, armedAt: 106 });
});

test("frames per second settle toward the frame rate", () => {
  let fps = 0;
  for (let frame = 0; frame < 200; frame += 1) fps = smoothedFps(fps, 1000 / 60);
  assert.ok(Math.abs(fps - 60) < 0.5);
  assert.equal(smoothedFps(30, 0), 30);
});

const liveState = {
  stepIndex: 4,
  kind: "duel",
  phase: "playing",
  pace: { elapsedSeconds: 125, plannedSeconds: 315, plannedThroughSeconds: 385 },
  fps: 59.6,
  inputs: [
    { pressed: true, action: false, x: 1, energy: 0.25 },
    { pressed: false, action: false, x: 0, energy: 0 },
  ],
  roomLevel: 0.125,
  lastError: null,
};

test("the live state reads as plain lines", () => {
  const lines = liveStateLines(liveState);
  assert.deepEqual(lines, [
    "Card 4 (duel), phase playing",
    "Clock 2:05, plan 5:15",
    "60 frames a second, room level 0.13",
    "Gold: pressed yes, action no, x 1.00, energy 0.25",
    "Blue: pressed no, action no, x 0.00, energy 0.00",
    "Last error: none",
  ]);
});

test("the report holds the state, browser, address and every logged error", () => {
  const errors = [
    { time: "10:00:01", message: "Error: one", stepIndex: 4, phase: "playing", count: 1 },
    { time: "10:00:02", message: "Error: two", stepIndex: 6, phase: "playing", count: 3 },
  ];
  const report = debugReport({
    stateLines: liveStateLines({ ...liveState, lastError: errors[1] }),
    browser: "Chrome",
    address: "http://localhost:8000/",
    errors,
  });
  assert.match(report, /Last error: 10:00:02 step 6 playing: Error: two \(x3\)/);
  assert.match(report, /Browser: Chrome/);
  assert.match(report, /Address: http:\/\/localhost:8000\//);
  assert.match(report, /Errors \(2\):\n10:00:01 step 4 playing: Error: one\n/);
});
