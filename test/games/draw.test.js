import assert from "node:assert/strict";
import { test } from "node:test";
import { createDraw } from "../../src/games/draw.js";
import { BOTH, NONE } from "../../src/scoring.js";

const FRAME = 0.1;
const idle = { pressed: false, x: 0, energy: 0 };
const pressing = { pressed: true, x: 0, energy: 0 };
const WAIT_SETTINGS = { minWait: 2, maxWait: 2 };
const TARGET_AT = 2;

function scripted(values) {
  const remaining = [...values];
  return () => remaining.shift() ?? 0;
}

function quietGame(extra = {}) {
  return createDraw({ ...WAIT_SETTINGS, random: scripted([]), ...extra });
}

function decoyGame() {
  return createDraw({
    ...WAIT_SETTINGS,
    decoys: ["🐑", "⭐"],
    decoySeconds: 1,
    random: scripted([0.5, 0, 0.99]),
  });
}

function advance(game, inputs, seconds) {
  for (let elapsed = 0; elapsed < seconds - 1e-9; elapsed += FRAME) game.update(inputs, FRAME);
}

test("clean win: first press on the angel wins", () => {
  const game = quietGame();
  advance(game, [idle, idle], TARGET_AT + FRAME);
  assert.equal(game.winner(), null);
  game.update([idle, pressing], FRAME);
  assert.equal(game.winner(), 1);
});

test("same-frame presses on the angel are a shared win", () => {
  const game = quietGame();
  advance(game, [idle, idle], TARGET_AT + FRAME);
  game.update([pressing, pressing], FRAME);
  assert.equal(game.winner(), BOTH);
});

test("an early press puts that player out and the other must still win", () => {
  const game = quietGame();
  advance(game, [idle, idle], 1);
  game.update([pressing, idle], FRAME);
  assert.equal(game.winner(), null);
  advance(game, [idle, idle], TARGET_AT);
  assert.equal(game.winner(), null);
  game.update([pressing, idle], FRAME);
  assert.equal(game.winner(), null);
  game.update([idle, idle], FRAME);
  game.update([pressing, pressing], FRAME);
  assert.equal(game.winner(), 1);
});

test("a press on a decoy puts that player out", () => {
  const game = decoyGame();
  advance(game, [idle, idle], TARGET_AT + FRAME);
  game.update([idle, pressing], FRAME);
  assert.equal(game.winner(), null);
  advance(game, [idle, idle], 6);
  assert.equal(game.winner(), null);
  game.update([pressing, pressing], FRAME);
  assert.equal(game.winner(), 0);
});

test("both players out is no winner", () => {
  const game = quietGame();
  advance(game, [idle, idle], 1);
  game.update([pressing, pressing], FRAME);
  assert.equal(game.winner(), NONE);
});

test("a button held from the start does not count until released", () => {
  const game = quietGame();
  advance(game, [pressing, idle], TARGET_AT + 1);
  assert.equal(game.winner(), null);
  game.update([idle, idle], FRAME);
  game.update([pressing, idle], FRAME);
  assert.equal(game.winner(), 0);
});

test("update does nothing after a result", () => {
  const game = quietGame();
  advance(game, [idle, idle], TARGET_AT + FRAME);
  game.update([pressing, idle], FRAME);
  game.update([idle, idle], FRAME);
  game.update([idle, pressing], FRAME);
  assert.equal(game.winner(), 0);
});
