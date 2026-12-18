import assert from "node:assert/strict";
import { test } from "node:test";
import { createGame } from "../src/games/index.js";
import { difficultyLevel, helpedInputs, pacedGame } from "../src/pacing.js";
import { plannedSeconds } from "../src/steps.js";
import { beats } from "../src/story.js";

const MINUTE = 60;
const LEVELS = [-2, -1, 0, 1, 2];
const PICK_PLAYERS_COUNTDOWN_AND_CHEER_SECONDS = 45 + 3 + 15;
const games = beats.filter((beat) => beat.game).map((beat) => beat.game);

test("on schedule the games are left as written", () => {
  assert.equal(difficultyLevel(0), 0);
  assert.equal(difficultyLevel(1.5 * MINUTE), 0);
  assert.equal(difficultyLevel(-0.5 * MINUTE), 0);
  for (const game of games) {
    assert.deepEqual(
      createGame(pacedGame(game, 0)).longestSeconds,
      createGame(game).longestSeconds,
    );
  }
});

test("running behind makes games easier in two steps, running ahead harder in two", () => {
  assert.deepEqual(
    [-4, -1.5, 2.5, 6].map((minutes) => difficultyLevel(minutes * MINUTE)),
    [-2, -1, 1, 2],
  );
});

test("a harder race takes more effort and an easier one less", () => {
  const race = { type: "race", settings: { seconds: 30 } };
  assert.equal(pacedGame(race, 2).settings.fullSpeedSeconds, 9);
  assert.equal(pacedGame(race, -2).settings.fullSpeedSeconds, 3);
  assert.equal(pacedGame(race, 2).settings.seconds, 30);
});

test("an easier quick-draw has fewer decoys and a shorter wait", () => {
  const watch = { type: "draw", settings: { decoys: ["owl"] } };
  assert.deepEqual(
    [pacedGame(watch, -2).settings.maxDecoys, pacedGame(watch, -2).settings.maxWait],
    [1, 3],
  );
  assert.equal(pacedGame(watch, 2).settings.maxWait, undefined);
});

test("an easier message game starts with shorter messages, never shorter than two", () => {
  const echo = { type: "echo", settings: {} };
  assert.deepEqual(
    LEVELS.map((level) => pacedGame(echo, level).settings.firstLength),
    [2, 2, 3, 4, 4],
  );
});

test("levels beyond the range are treated as the nearest end", () => {
  const still = { type: "still", settings: { seconds: 10 } };
  assert.deepEqual(pacedGame(still, 9), pacedGame(still, 2));
});

test("every game still fits its planned time at every level", () => {
  const duelBudget = plannedSeconds({ kind: "duel" });
  for (const game of games) {
    for (const level of LEVELS) {
      const needed =
        PICK_PLAYERS_COUNTDOWN_AND_CHEER_SECONDS +
        createGame(pacedGame(game, level)).longestSeconds;
      assert.ok(needed <= duelBudget, `${game.name} at level ${level} needs ${needed}s`);
    }
  }
});

test("a race that drags on gets a growing tailwind for both players", () => {
  const idle = [
    { pressed: false, x: 0, energy: 0 },
    { pressed: false, x: 0, energy: 0.2 },
  ];
  assert.equal(helpedInputs("race", idle, 10), idle);
  assert.deepEqual(
    helpedInputs("race", idle, 20).map((input) => input.energy),
    [0.25, 0.45],
  );
  assert.equal(helpedInputs("race", idle, 60)[0].energy, 0.5);
});

test("a rocking game that drags on steadies each player's rocking", () => {
  const rocking = [
    { pressed: false, x: 0, energy: 0.9 },
    { pressed: false, x: 0, energy: 0 },
  ];
  const helped = helpedInputs("gentle", rocking, 25).map((input) => input.energy);
  helped.forEach((energy) => assert.ok(Math.abs(energy - 0.325) < 1e-9));
});

test("games with a fixed length are never altered while they run", () => {
  const inputs = [
    { pressed: true, x: 1, energy: 1 },
    { pressed: false, x: 0, energy: 0 },
  ];
  for (const type of ["still", "draw", "steer"])
    assert.equal(helpedInputs(type, inputs, 99), inputs);
});
