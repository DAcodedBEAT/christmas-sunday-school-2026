import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PALETTE } from "../src/art/palette.js";
import { createStage3d } from "../src/stage3d/index.js";
import {
  RETRY_AFTER_FLAT_SECONDS,
  SLOW,
  createBackdropSwitch,
  showOnlyChanges,
  createSlownessWatch,
  stageChoice,
  webglSwitchedOff,
} from "../src/stage3d/switch.js";
import { beats } from "../src/story.js";

const PURE_MODULES = ["camera", "frame", "layers", "light", "switch"];
const FORCED_DEEP = { deep: true, forced: true };
const DEEP_BY_DEFAULT = { deep: true, forced: false };
const FLAT = { deep: false, forced: false };
const SLOW_FRAME_MS = 100;
const QUICK_FRAME_MS = 16;
const storyCard = (stepIndex) => ({ step: { kind: "story", beat: beats[stepIndex] }, stepIndex });
const gameCard = { step: { kind: "duel", beat: beats[0] }, stepIndex: 1 };
const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

function fakeBackdrops({ choice, available = () => true, gaveUp = () => false }) {
  const log = [];
  const flat = { follow: () => log.push("flat follows"), draw: () => log.push("flat") };
  const deep = {
    follow: () => log.push("deep follows"),
    draw: () => log.push("deep"),
    dispose: () => log.push("deep disposed"),
    available,
    gaveUp,
  };
  const backdrop = createBackdropSwitch({
    flat,
    choice,
    createDeep: () => {
      log.push("deep created");
      return deep;
    },
    show: (deepShown) => log.push(deepShown ? "deep shown" : "flat shown"),
  });
  return { backdrop, log };
}

function drawFrames(backdrop, count, frameMs, startMs = 0) {
  for (let frame = 0; frame <= count; frame += 1) {
    backdrop.draw(frameMs / 1000, startMs + frame * frameMs);
  }
  return startMs + count * frameMs;
}

const countOf = (log, entry) => log.filter((each) => each === entry).length;
const REST_MS = RETRY_AFTER_FLAT_SECONDS * 1000;

test("the address can force the 3D windows on or off", () => {
  assert.deepEqual(stageChoice("?stage=3d"), FORCED_DEEP);
  assert.deepEqual(stageChoice("?sound=off&stage=2d"), { deep: false, forced: true });
  assert.equal(stageChoice("").forced, false);
  assert.equal(stageChoice("?stage=4d").forced, false);
  assert.equal(stageChoice("").deep, stageChoice("?stage=other").deep);
});

test("webgl=off is the only thing that pretends WebGL is missing", () => {
  assert.equal(webglSwitchedOff("?stage=3d&webgl=off"), true);
  assert.equal(webglSwitchedOff("?stage=3d"), false);
});

test("the flat backdrop never creates the 3D stage", () => {
  const { backdrop, log } = fakeBackdrops({ choice: FLAT });
  backdrop.follow(storyCard(0));
  backdrop.draw(0.016, 16);
  assert.deepEqual(log, ["flat follows", "flat", "flat shown"]);
});

test("the 3D stage is created on demand, told where the story is, and shown", () => {
  const { backdrop, log } = fakeBackdrops({ choice: FORCED_DEEP });
  backdrop.follow(storyCard(0));
  backdrop.draw(0.016, 16);
  assert.deepEqual(log, ["flat follows", "deep created", "deep follows", "deep", "deep shown"]);
});

test("while the 3D stage is not available the flat backdrop is shown, silently", () => {
  let ready = false;
  const { backdrop, log } = fakeBackdrops({ choice: FORCED_DEEP, available: () => ready });
  backdrop.draw(0.016, 16);
  assert.deepEqual(log.slice(-2), ["flat", "flat shown"]);
  ready = true;
  backdrop.draw(0.016, 32);
  assert.deepEqual(log.slice(-2), ["deep", "deep shown"]);
  ready = false;
  backdrop.draw(0.016, 48);
  assert.deepEqual(log.slice(-2), ["flat", "flat shown"]);
});

test("Shift+V switches between the two backdrops", () => {
  const { backdrop, log } = fakeBackdrops({ choice: FLAT });
  backdrop.follow(storyCard(0));
  backdrop.toggle();
  backdrop.draw(0.016, 16);
  assert.deepEqual(log.slice(-2), ["deep", "deep shown"]);
  backdrop.toggle();
  backdrop.draw(0.016, 32);
  assert.deepEqual(log.slice(-2), ["flat", "flat shown"]);
});

test("slow means under 20 frames a second for 3 seconds without a break", () => {
  const tooSlow = createSlownessWatch();
  const slowFrame = 1.5 / SLOW.framesPerSecond;
  const framesNeeded = Math.ceil(SLOW.seconds / slowFrame);
  for (let frame = 1; frame < framesNeeded; frame += 1) assert.equal(tooSlow(slowFrame), false);
  assert.equal(tooSlow(slowFrame), true);
});

test("one quick frame or a paused tab starts the slowness count again", () => {
  [0.016, SLOW.pauseSeconds + 4].forEach((interruption) => {
    const tooSlow = createSlownessWatch();
    for (let frame = 0; frame < 25; frame += 1) tooSlow(0.1);
    tooSlow(interruption);
    for (let frame = 0; frame < 25; frame += 1) assert.equal(tooSlow(0.1), false);
  });
});

test("a 3D stage chosen by default gives way to the flat backdrop when it is slow", () => {
  const { backdrop, log } = fakeBackdrops({ choice: DEEP_BY_DEFAULT });
  backdrop.follow(storyCard(0));
  drawFrames(backdrop, 40, SLOW_FRAME_MS);
  assert.equal(log.at(-1), "flat shown");
});

test("a quick 3D stage, a forced one and a hand-switched one are never given up for speed", () => {
  const quick = fakeBackdrops({ choice: DEEP_BY_DEFAULT });
  quick.backdrop.follow(storyCard(0));
  drawFrames(quick.backdrop, 400, QUICK_FRAME_MS);
  const forced = fakeBackdrops({ choice: FORCED_DEEP });
  forced.backdrop.follow(storyCard(0));
  drawFrames(forced.backdrop, 40, SLOW_FRAME_MS);
  const byHand = fakeBackdrops({ choice: FLAT });
  byHand.backdrop.follow(storyCard(0));
  byHand.backdrop.toggle();
  drawFrames(byHand.backdrop, 40, SLOW_FRAME_MS);
  [quick, forced, byHand].forEach(({ log }) => assert.equal(log.at(-1), "deep shown"));
});

test("slow frames during a game are not blamed on the windows", () => {
  const { backdrop, log } = fakeBackdrops({ choice: DEEP_BY_DEFAULT });
  backdrop.follow(gameCard);
  drawFrames(backdrop, 40, SLOW_FRAME_MS);
  assert.equal(log.at(-1), "deep shown");
});

function fakeWorld() {
  const frames = [];
  const world = { render: (items) => frames.push(items), dispose: () => frames.push("disposed") };
  return { world, frames };
}

test("the stage is unavailable when three.js or WebGL cannot be loaded, without an error", async () => {
  const stage = createStage3d({ palette: PALETTE, load: () => Promise.reject(new Error("none")) });
  await settled();
  assert.equal(stage.available(), false);
  stage.follow(storyCard(0));
  stage.draw(16);
});

test("the stage draws the followed window and repaints only when something moved", async () => {
  const { world, frames } = fakeWorld();
  const stage = createStage3d({ palette: PALETTE, calmMotion: true, load: async () => world });
  assert.equal(stage.available(), false);
  await settled();
  assert.equal(stage.available(), true);
  stage.follow(storyCard(0));
  stage.draw(0);
  stage.draw(16);
  assert.equal(frames.length, 1);
  assert.ok(frames[0].some(({ key }) => key === `glass:${beats[0].scene}:far`));
  stage.follow(storyCard(1));
  stage.draw(32);
  assert.equal(frames.length, 2);
});

test("the first window is cut to and later ones glide in from the side they are on", async () => {
  const { world, frames } = fakeWorld();
  const stage = createStage3d({ palette: PALETTE, load: async () => world });
  await settled();
  const wallsDrawn = () =>
    frames
      .at(-1)
      .filter(({ key }) => key === "wall")
      .map(({ left }) => left);
  stage.follow(storyCard(0));
  stage.draw(0);
  assert.deepEqual(wallsDrawn(), [0]);
  stage.follow(storyCard(1));
  stage.draw(1000);
  stage.draw(1400);
  assert.ok(wallsDrawn().at(-1) > 0);
  stage.follow(storyCard(0));
  stage.draw(5000);
  stage.draw(5400);
  assert.ok(wallsDrawn().at(-1) < 0);
});

test("a lost WebGL context makes the stage unavailable for good", async () => {
  const { world } = fakeWorld();
  let loseContext = null;
  const load = async ({ onLost }) => {
    loseContext = onLost;
    return world;
  };
  const stage = createStage3d({ palette: PALETTE, load });
  await settled();
  loseContext();
  assert.equal(stage.available(), false);
});

test("the pure stage modules never touch three.js or the page", () => {
  PURE_MODULES.forEach((name) => {
    const source = readFileSync(new URL(`../src/stage3d/${name}.js`, import.meta.url), "utf8");
    assert.doesNotMatch(source, /three|THREE|document|\bwindow\./, name);
  });
});

test("a slow 3D stage is released, tried once more after 30 seconds flat, then left flat", () => {
  const { backdrop, log } = fakeBackdrops({ choice: DEEP_BY_DEFAULT });
  backdrop.follow(storyCard(0));
  let nowMs = drawFrames(backdrop, 40, SLOW_FRAME_MS);
  assert.deepEqual([log.at(-1), countOf(log, "deep disposed")], ["flat shown", 1]);
  nowMs = drawFrames(backdrop, 10, QUICK_FRAME_MS, nowMs);
  assert.equal(log.at(-1), "flat shown");
  nowMs = drawFrames(backdrop, 1, REST_MS, nowMs);
  assert.deepEqual([log.at(-1), countOf(log, "deep created")], ["deep shown", 2]);
  nowMs = drawFrames(backdrop, 40, SLOW_FRAME_MS, nowMs);
  drawFrames(backdrop, 3, REST_MS, nowMs);
  assert.deepEqual([log.at(-1), countOf(log, "deep created")], ["flat shown", 2]);
  assert.equal(countOf(log, "deep disposed"), 2);
});

test("a 3D stage the host switched by hand is not tried again after it was slow", () => {
  const { backdrop, log } = fakeBackdrops({ choice: DEEP_BY_DEFAULT });
  backdrop.follow(storyCard(0));
  const nowMs = drawFrames(backdrop, 40, SLOW_FRAME_MS);
  backdrop.toggle();
  backdrop.toggle();
  drawFrames(backdrop, 3, REST_MS, nowMs);
  assert.equal(log.at(-1), "flat shown");
});

test("a 3D stage that gave up is released once and the flat backdrop stays", () => {
  const { backdrop, log } = fakeBackdrops({
    choice: FORCED_DEEP,
    available: () => false,
    gaveUp: () => true,
  });
  backdrop.follow(storyCard(0));
  drawFrames(backdrop, 5, QUICK_FRAME_MS);
  assert.deepEqual([countOf(log, "deep created"), countOf(log, "deep disposed")], [1, 1]);
  assert.equal(log.at(-1), "flat shown");
});

test("the page is told which backdrop to show only when that changes", () => {
  const shown = [];
  const show = showOnlyChanges((deepShown) => shown.push(deepShown));
  [true, true, false, false, true].forEach(show);
  assert.deepEqual(shown, [true, false, true]);
});
