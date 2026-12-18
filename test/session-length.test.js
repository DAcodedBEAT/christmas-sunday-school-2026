import assert from "node:assert/strict";
import { test } from "node:test";
import { createGame } from "../src/games/index.js";
import { questions } from "../src/quiz.js";
import { buildSteps, plannedSeconds } from "../src/steps.js";
import { beats } from "../src/story.js";

const SESSION_LIMIT_SECONDS = 45 * 60;
const READ_ALOUD_WORDS_PER_SECOND = 2;
const ROOM_LINE_SECONDS = 20;
const PICK_PLAYERS_AND_EXPLAIN_SECONDS = 45;
const COUNTDOWN_SECONDS = 3;
const CELEBRATE_SECONDS = 15;
const HANDS_UP_SECONDS = 20;

const steps = buildSteps({ beats, questions });
const stepsOfKind = (kind) => steps.filter((step) => step.kind === kind);
const readAloudSeconds = (...texts) =>
  texts.join(" ").split(/\s+/).length / READ_ALOUD_WORDS_PER_SECOND;

test("the whole planned session fits in 45 minutes", () => {
  const total = steps.reduce((seconds, step) => seconds + plannedSeconds(step), 0);
  assert.ok(total <= SESSION_LIMIT_SECONDS, `planned ${total / 60} minutes`);
});

test("every story slide can be read aloud within its planned time", () => {
  for (const step of stepsOfKind("story")) {
    const { narration, scripture } = step.beat;
    const needed = readAloudSeconds(narration, scripture.text) + ROOM_LINE_SECONDS;
    assert.ok(needed <= plannedSeconds(step), `${step.beat.id} needs ${needed}s`);
  }
});

test("every duel fits its planned time even when it runs its longest", () => {
  for (const step of stepsOfKind("duel")) {
    const needed =
      PICK_PLAYERS_AND_EXPLAIN_SECONDS +
      COUNTDOWN_SECONDS +
      createGame(step.beat.game).longestSeconds +
      CELEBRATE_SECONDS;
    assert.ok(needed <= plannedSeconds(step), `${step.beat.id} needs ${needed}s`);
  }
});

test("every quiz statement fits its planned time", () => {
  for (const step of stepsOfKind("quiz")) {
    const { statement, explanation } = step.question;
    const needed = readAloudSeconds(statement, explanation) + HANDS_UP_SECONDS;
    assert.ok(needed <= plannedSeconds(step), `"${statement}" needs ${needed}s`);
  }
});
