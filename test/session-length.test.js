import assert from "node:assert/strict";
import { test } from "node:test";
import { stepsFor } from "../src/controls.js";
import { explainers } from "../src/explainers.js";
import { createGame } from "../src/games/index.js";
import { createStatues } from "../src/games/statues.js";
import { questions } from "../src/quiz.js";
import { scoreboardSummary } from "../src/scoreboard.js";
import { BOTH } from "../src/scoring.js";
import { buildSteps, plannedSeconds } from "../src/steps.js";
import { beats, finale } from "../src/story.js";

const SESSION_LIMIT_SECONDS = 45 * 60;
const READ_ALOUD_WORDS_PER_SECOND = 2;
const ROOM_LINE_SECONDS = 20;
const PICK_PLAYERS_AND_EXPLAIN_SECONDS = 45;
const COUNTDOWN_SECONDS = 3;
const CELEBRATE_SECONDS = 15;
const HANDS_UP_SECONDS = 20;
const LARGEST_PLANNED_MINUTES = 44.9;
const SCOREBOARD_CHEER_SECONDS = 10;
const WRAP_UP_SECONDS = 180;

const steps = buildSteps({ beats, questions });
const stepsOfKind = (kind) => steps.filter((step) => step.kind === kind);
const readAloudSeconds = (...texts) =>
  texts.join(" ").split(/\s+/).length / READ_ALOUD_WORDS_PER_SECOND;

test("the whole planned session fits in 45 minutes", () => {
  const total = steps.reduce((seconds, step) => seconds + plannedSeconds(step), 0);
  assert.ok(total <= SESSION_LIMIT_SECONDS, `planned ${total / 60} minutes`);
  assert.ok(total / 60 <= LARGEST_PLANNED_MINUTES, `planned ${total / 60} minutes`);
});

test("every story slide can be read aloud within its planned time", () => {
  for (const step of stepsOfKind("story")) {
    const { narration, scripture, alsoInTheStory } = step.beat;
    const needed =
      readAloudSeconds(narration, scripture.text ?? "", alsoInTheStory.text) + ROOM_LINE_SECONDS;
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

test("the bonus round fits its planned time with its steps read aloud", () => {
  for (const step of stepsOfKind("bonus")) {
    const howTo = stepsFor(explainers[step.beat.bonus.id], ["keys", "keys"]);
    const needed = readAloudSeconds(...howTo) + createStatues().longestSeconds;
    assert.ok(needed <= plannedSeconds(step), `${step.beat.bonus.id} needs ${needed}s`);
  }
});

test("the scoreboard can be read aloud and cheered within its planned time", () => {
  const [scoreboard] = stepsOfKind("scoreboard");
  const { seatTotals, crowning, together } = scoreboardSummary(Array(8).fill(BOTH));
  const needed = readAloudSeconds(...seatTotals, crowning, together) + SCOREBOARD_CHEER_SECONDS;
  assert.ok(needed <= plannedSeconds(scoreboard), `the scoreboard needs ${needed}s`);
});

test("the closing card leaves time to wrap up", () => {
  const [closing] = stepsOfKind("finale");
  const needed = readAloudSeconds(finale.narration, finale.scripture.text) + WRAP_UP_SECONDS;
  assert.ok(needed <= plannedSeconds(closing), `the closing needs ${needed}s`);
});
