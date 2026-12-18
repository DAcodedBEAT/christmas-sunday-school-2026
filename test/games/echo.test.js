import assert from "node:assert/strict";
import { test } from "node:test";
import { createEcho } from "../../src/games/echo.js";
import { BOTH, NONE } from "../../src/scoring.js";

const FRAME = 1 / 64;
const LISTEN_LEAD_IN = 0.8;
const SECONDS_PER_SHOWN_SYMBOL = 0.9;
const REPEAT_BASE = 2;
const REPEAT_PER_SYMBOL = 1.2;
const PAUSE = 1;
const SETTLE = 2 * FRAME;

const idle = { pressed: false, action: false, swing: false, x: 0, energy: 0 };
const left = { ...idle, pressed: true, x: -1 };
const middle = { ...idle, pressed: true, action: true, swing: true };
const right = { ...idle, pressed: true, x: 1 };
const SYMBOL_INPUTS = [left, middle, right];
const CYCLE = [0, 0.4, 0.8];

function cycling(values) {
  let next = 0;
  return () => values[next++ % values.length];
}

function listenSeconds(length) {
  return LISTEN_LEAD_IN + length * SECONDS_PER_SHOWN_SYMBOL;
}

function repeatSeconds(length) {
  return REPEAT_BASE + REPEAT_PER_SYMBOL * length;
}

function createClock(game) {
  let now = 0;
  return {
    runUntil(time, inputs) {
      while (now < time - 1e-9) {
        game.update(inputs, FRAME);
        now += FRAME;
      }
    },
    tap(inputs) {
      game.update(inputs, FRAME);
      game.update([idle, idle], FRAME);
      now += 2 * FRAME;
    },
    get now() {
      return now;
    },
  };
}

function entries(symbols) {
  return symbols.map((symbol) => SYMBOL_INPUTS[symbol]);
}

function cycleSymbols(from, length) {
  return Array.from({ length }, (_, index) => (from + index) % CYCLE.length);
}

function tapAll(clock, first, second) {
  const steps = Math.max(first.length, second.length);
  for (let step = 0; step < steps; step += 1)
    clock.tap([first[step] ?? idle, second[step] ?? idle]);
}

function oneRoundGame(extra = {}) {
  return createEcho({ rounds: 1, random: cycling(CYCLE), ...extra });
}

test("a player who repeats every message beats one who does nothing", () => {
  const game = createEcho({ random: cycling(CYCLE) });
  const clock = createClock(game);
  let roundStart = 0;
  let shownSoFar = 0;
  [3, 4, 5, 6].forEach((length) => {
    clock.runUntil(roundStart + listenSeconds(length) + SETTLE, [idle, idle]);
    tapAll(clock, entries(cycleSymbols(shownSoFar, length)), []);
    shownSoFar += length;
    roundStart += listenSeconds(length) + repeatSeconds(length) + PAUSE;
    clock.runUntil(roundStart, [idle, idle]);
  });
  assert.equal(game.winner(), 0);
});

test("a wrong entry ends that player's round and scores nothing", () => {
  const game = oneRoundGame();
  const clock = createClock(game);
  clock.runUntil(listenSeconds(3) + SETTLE, [idle, idle]);
  tapAll(clock, [right, left, middle, right], entries([0, 1, 2]));
  assert.equal(game.winner(), 1);
});

test("entries after a wrong one do not count", () => {
  const game = oneRoundGame();
  const clock = createClock(game);
  clock.runUntil(listenSeconds(3) + SETTLE, [idle, idle]);
  tapAll(clock, [right, left, middle, right], []);
  clock.runUntil(listenSeconds(3) + repeatSeconds(3) + SETTLE, [idle, idle]);
  assert.equal(game.winner(), NONE);
});

test("an input held from before the repeat part does not count", () => {
  const game = oneRoundGame();
  const clock = createClock(game);
  clock.runUntil(listenSeconds(3) + SETTLE, [left, idle]);
  tapAll(clock, [middle, right], []);
  clock.runUntil(listenSeconds(3) + repeatSeconds(3) + SETTLE, [idle, idle]);
  assert.equal(game.winner(), NONE);
});

test("a held input counts once it is released and pressed again", () => {
  const game = oneRoundGame();
  const clock = createClock(game);
  clock.runUntil(listenSeconds(3) + SETTLE, [left, idle]);
  clock.tap([idle, idle]);
  tapAll(clock, entries([0, 1, 2]), []);
  clock.runUntil(listenSeconds(3) + repeatSeconds(3) + SETTLE, [idle, idle]);
  assert.equal(game.winner(), 0);
});

test("holding a direction enters it once", () => {
  const game = oneRoundGame({ firstLength: 2, random: cycling([0, 0.8]) });
  const clock = createClock(game);
  clock.runUntil(listenSeconds(2) + SETTLE, [idle, idle]);
  clock.runUntil(clock.now + 1, [left, idle]);
  clock.tap([right, idle]);
  clock.runUntil(listenSeconds(2) + repeatSeconds(2) + SETTLE, [idle, idle]);
  assert.equal(game.winner(), 0);
});

test("a message never shows the same symbol three times in a row", () => {
  const game = oneRoundGame({ random: () => 0 });
  const clock = createClock(game);
  clock.runUntil(listenSeconds(3) + SETTLE, [idle, idle]);
  tapAll(clock, entries([0, 0, 1]), []);
  clock.runUntil(listenSeconds(3) + repeatSeconds(3) + SETTLE, [idle, idle]);
  assert.equal(game.winner(), 0);
});

test("the repeat part ends when its time runs out and a half-done message scores nothing", () => {
  const game = oneRoundGame();
  const clock = createClock(game);
  clock.runUntil(listenSeconds(3) + SETTLE, [idle, idle]);
  tapAll(clock, entries([0, 1]), []);
  clock.runUntil(listenSeconds(3) + repeatSeconds(3) - SETTLE, [idle, idle]);
  assert.equal(game.winner(), null);
  clock.runUntil(listenSeconds(3) + repeatSeconds(3) + SETTLE, [idle, idle]);
  assert.equal(game.winner(), NONE);
});

test("equal scores are a shared win and the round ends once both are done", () => {
  const game = oneRoundGame();
  const clock = createClock(game);
  clock.runUntil(listenSeconds(3) + SETTLE, [idle, idle]);
  const message = entries([0, 1, 2]);
  tapAll(clock, message, message);
  assert.equal(game.winner(), BOTH);
});

test("nobody scoring is no winner", () => {
  const game = oneRoundGame();
  createClock(game).runUntil(listenSeconds(3) + repeatSeconds(3) + SETTLE, [idle, idle]);
  assert.equal(game.winner(), NONE);
});

test("update does nothing after a result", () => {
  const game = oneRoundGame({ rounds: 2 });
  const clock = createClock(game);
  clock.runUntil(listenSeconds(3) + SETTLE, [idle, idle]);
  tapAll(clock, [], entries([0, 1, 2]));
  clock.runUntil(clock.now + 60, [idle, idle]);
  assert.equal(game.winner(), 1);
  clock.runUntil(clock.now + 60, [left, middle]);
  assert.equal(game.winner(), 1);
});

test("a game where nobody presses lasts exactly its longest time", () => {
  [{}, { rounds: 6 }, { showSeconds: 1, firstLength: 2 }].forEach((settings) => {
    const game = createEcho({ random: cycling(CYCLE), ...settings });
    const clock = createClock(game);
    clock.runUntil(game.longestSeconds - SETTLE, [idle, idle]);
    assert.equal(game.winner(), null);
    clock.runUntil(game.longestSeconds + FRAME, [idle, idle]);
    assert.equal(game.winner(), NONE);
  });
});

test("the default game fits in a minute and more rounds take longer", () => {
  const standard = createEcho().longestSeconds;
  assert.ok(standard >= 45 && standard <= 60, String(standard));
  assert.ok(createEcho({ rounds: 6 }).longestSeconds > standard);
  assert.ok(createEcho({ showSeconds: 1 }).longestSeconds > standard);
});

test("a swing is the middle symbol and a held action without a swing is not", () => {
  const game = oneRoundGame({ firstLength: 1, random: () => 0.5 });
  const clock = createClock(game);
  clock.runUntil(listenSeconds(1) + SETTLE, [idle, idle]);
  clock.tap([{ ...idle, action: true, pressed: true }, middle]);
  clock.runUntil(listenSeconds(1) + repeatSeconds(1) + SETTLE, [idle, idle]);
  assert.equal(game.winner(), 1);
});

test("remembering rounds in a row scores a streak bonus and a miss ends it", () => {
  const game = createEcho({ random: cycling(CYCLE) });
  const clock = createClock(game);
  let roundStart = 0;
  let shownSoFar = 0;
  [3, 4].forEach((length) => {
    clock.runUntil(roundStart + listenSeconds(length) + SETTLE, [idle, idle]);
    tapAll(clock, entries(cycleSymbols(shownSoFar, length)), []);
    shownSoFar += length;
    roundStart += listenSeconds(length) + repeatSeconds(length) + PAUSE;
    clock.runUntil(roundStart - 0.5, [idle, idle]);
  });
  assert.equal(game.streak(0), 2);
  assert.equal(game.streak(1), 0);
  assert.equal(game.progress() >= 300, true);
});

test("a streak of remembered rounds beats the same number split by a miss", () => {
  const game = createEcho({ random: cycling(CYCLE) });
  const clock = createClock(game);
  const remembered = [
    [true, true, false, false],
    [true, false, true, false],
  ];
  let roundStart = 0;
  let shownSoFar = 0;
  [3, 4, 5, 6].forEach((length, round) => {
    clock.runUntil(roundStart + listenSeconds(length) + SETTLE, [idle, idle]);
    const [first, second] = remembered.map((rounds) =>
      rounds[round] ? entries(cycleSymbols(shownSoFar, length)) : [],
    );
    tapAll(clock, first, second);
    shownSoFar += length;
    roundStart += listenSeconds(length) + repeatSeconds(length) + PAUSE;
    clock.runUntil(roundStart, [idle, idle]);
  });
  assert.equal(game.winner(), 0);
});

test("each symbol shown in the listen part gives a cue", () => {
  const game = oneRoundGame();
  const kinds = [];
  for (let time = 0; time < listenSeconds(3); time += FRAME) {
    game.update([idle, idle], FRAME);
    kinds.push(...game.takeEvents());
  }
  assert.equal(kinds.length, 3);
});

test("a tilt held while the same side comes next says to tilt back", () => {
  const game = createEcho({ rounds: 1, firstLength: 2, random: () => 0 });
  const clock = createClock(game);
  clock.runUntil(listenSeconds(2) + SETTLE, [idle, idle]);
  assert.equal(game.needsReset(0), false);
  game.update([left, idle], FRAME);
  assert.equal(game.needsReset(0), true);
  game.update([idle, idle], FRAME);
  assert.equal(game.needsReset(0), false);
});
