import assert from "node:assert/strict";
import { test } from "node:test";
import { createGame } from "../src/games/index.js";
import { difficultyLevel, pacedGame } from "../src/pacing.js";
import { buildSteps, plannedSeconds } from "../src/steps.js";
import { beats } from "../src/story.js";

const MINUTE = 60;
const LEVELS = [-2, -1, 0, 1, 2];
const PICK_PLAYERS_COUNTDOWN_AND_CHEER_SECONDS = 45 + 3 + 15;
const steps = buildSteps({ beats, questions: [] }).filter((step) => step.kind === "duel");
const games = steps.map((step) => step.game);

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
  for (const step of steps) {
    for (const level of LEVELS) {
      const needed =
        PICK_PLAYERS_COUNTDOWN_AND_CHEER_SECONDS +
        createGame(pacedGame(step.game, level)).longestSeconds;
      assert.ok(
        needed <= plannedSeconds(step),
        `${step.game.name} at level ${level} needs ${needed}s`,
      );
    }
  }
});
