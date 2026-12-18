import assert from "node:assert/strict";
import { test } from "node:test";
import { createFeel } from "../src/feel.js";

function fakeFrame() {
  const classes = new Set();
  const classList = {
    add: (name) => classes.add(name),
    remove: (name) => classes.delete(name),
  };
  return { classList, classes };
}

function feelWith({ calmMotion = false, events = [] } = {}) {
  let ms = 0;
  const frame = fakeFrame();
  const sounds = [];
  const rumbles = [];
  const errors = [];
  const pendingWaits = [];
  const feel = createFeel({
    frame,
    playSound: (cue) => sounds.push(cue),
    rumblers: [{ rumble: (player, pattern) => rumbles.push([player, pattern]) }],
    calmMotion,
    onError: (error) => errors.push(error),
    now: () => ms,
    wait: (work) => pendingWaits.push(work),
  });
  const game = { takeEvents: () => events.splice(0) };
  return {
    feel,
    frame,
    sounds,
    rumbles,
    errors,
    game,
    events,
    pass: (more) => (ms += more),
    finishWaits: () => pendingWaits.splice(0).forEach((work) => work()),
  };
}

test("each kind plays its cue and rumbles the player it belongs to", () => {
  const world = feelWith({
    events: [
      { kind: "good", player: 0 },
      { kind: "bad", player: 1 },
      { kind: "big", player: null },
    ],
  });
  world.feel.feelGame(world.game);
  assert.deepEqual(world.sounds, ["blip", "thud", "flourish"]);
  assert.deepEqual(world.rumbles, [
    [0, "good"],
    [1, "bad"],
    [0, "big"],
    [1, "big"],
  ]);
});

test("a cue of one kind plays at most once per 120 ms", () => {
  const world = feelWith();
  world.events.push({ kind: "good", player: 0 }, { kind: "good", player: 1 });
  world.feel.feelGame(world.game);
  world.pass(100);
  world.events.push({ kind: "good", player: 0 });
  world.feel.feelGame(world.game);
  world.pass(20);
  world.events.push({ kind: "good", player: 0 });
  world.feel.feelGame(world.game);
  assert.deepEqual(world.sounds, ["blip", "blip"]);
  assert.equal(world.rumbles.length, 4);
});

test("a bad event shakes the frame, and the shake clears", () => {
  const world = feelWith({ events: [{ kind: "bad", player: 0 }] });
  world.feel.feelGame(world.game);
  assert.ok(world.frame.classes.has("shake-bad"));
  world.finishWaits();
  assert.equal(world.frame.classes.size, 0);
});

test("good events never shake", () => {
  const world = feelWith({ events: [{ kind: "good", player: 0 }] });
  world.feel.feelGame(world.game);
  assert.equal(world.frame.classes.size, 0);
});

test("calm motion never shakes but still plays and rumbles", () => {
  const world = feelWith({
    calmMotion: true,
    events: [
      { kind: "bad", player: 0 },
      { kind: "big", player: 1 },
    ],
  });
  world.feel.feelGame(world.game);
  assert.equal(world.frame.classes.size, 0);
  assert.deepEqual(world.sounds, ["thud", "flourish"]);
  assert.equal(world.rumbles.length, 2);
});

test("a game whose takeEvents throws, or that has none, never breaks playback", () => {
  const world = feelWith();
  const broken = {
    takeEvents: () => {
      throw new Error("broken game");
    },
  };
  assert.doesNotThrow(() => world.feel.feelGame(broken));
  assert.doesNotThrow(() => world.feel.feelGame({}));
  assert.doesNotThrow(() => world.feel.feelGame(null));
  assert.equal(world.errors.length, 1);
});

test("a rumbler that throws does not stop the sound", () => {
  const world = feelWith({ events: [{ kind: "bad", player: 0 }] });
  const sounds = [];
  const feel = createFeel({
    frame: fakeFrame(),
    playSound: (cue) => sounds.push(cue),
    rumblers: [
      {
        rumble: () => {
          throw new Error("no hid");
        },
      },
    ],
    calmMotion: false,
    onError: () => {},
    now: () => 0,
    wait: () => {},
  });
  feel.feelGame(world.game);
  assert.deepEqual(sounds, ["thud"]);
});

test("the countdown ticks rumble both players softly", () => {
  const world = feelWith();
  world.feel.feelCountdown("tick");
  world.feel.feelCountdown("changed");
  assert.deepEqual(world.rumbles, [
    [0, "tick"],
    [1, "tick"],
  ]);
});

test("every game event is handed on, even when its sound is skipped for being too soon", () => {
  const seen = [];
  const feel = createFeel({
    frame: fakeFrame(),
    playSound: () => {},
    rumblers: [],
    calmMotion: false,
    onError: () => {},
    onEvent: (event) => seen.push(event),
    now: () => 0,
    wait: () => {},
  });
  const events = [
    { kind: "good", player: 0, x: 300 },
    { kind: "good", player: 1, x: 300 },
  ];
  feel.feelGame({ takeEvents: () => events.splice(0) });
  assert.equal(seen.length, 2);
  assert.equal(seen[1].player, 1);
});
