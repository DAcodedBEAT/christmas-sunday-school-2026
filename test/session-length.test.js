import assert from "node:assert/strict";
import { test } from "node:test";
import { stepsFor } from "../src/controls.js";
import { explainers } from "../src/explainers.js";
import { createGame } from "../src/games/index.js";
import { createStatues } from "../src/games/statues.js";
import { questions } from "../src/quiz.js";
import { scoreboardSummary } from "../src/scoreboard.js";
import { BOTH } from "../src/scoring.js";
import {
  buildSteps,
  isOptional,
  plannedSeconds,
  skippingOptionalStepsToFinishOnTime,
} from "../src/steps.js";
import { beats, finale } from "../src/story.js";

const SESSION_LIMIT_SECONDS = 47 * 60;
const READ_ALOUD_WORDS_PER_SECOND = 2;
const ROOM_LINE_SECONDS = 20;
const PICK_PLAYERS_AND_EXPLAIN_SECONDS = 45;
const COUNTDOWN_SECONDS = 3;
const CELEBRATE_SECONDS = 15;
const HANDS_UP_SECONDS = 20;
const ENDBY_SAFETY_MARGIN_SECONDS = 180;
const LINE_UP_AND_BACK_TO_SEATS_SECONDS = 40;
const QUARTER_PAST_TO_TEN_TO_SECONDS = 35 * 60;
const SCOREBOARD_CHEER_SECONDS = 10;
const WRAP_UP_SECONDS = 90;

const steps = buildSteps({ beats, questions });
const stepsOfKind = (kind) => steps.filter((step) => step.kind === kind);
const readAloudSeconds = (...texts) =>
  texts.join(" ").split(/\s+/).length / READ_ALOUD_WORDS_PER_SECOND;

const plannedTotal = (planned) =>
  planned.reduce((seconds, step) => seconds + plannedSeconds(step), 0);
const requiredSteps = steps.filter((step) => !isOptional(step));

test("the whole planned session, optional steps included, fits in 47 minutes", () => {
  const total = plannedTotal(steps);
  assert.ok(total <= SESSION_LIMIT_SECONDS, `planned ${total / 60} minutes`);
});

test("the required steps and the endby safety margin fit between 9:15 and 9:50", () => {
  const required = plannedTotal(requiredSteps) + ENDBY_SAFETY_MARGIN_SECONDS;
  assert.ok(required <= QUARTER_PAST_TO_TEN_TO_SECONDS, `required ${required / 60} minutes`);
});

test("every game, bonus round, scoreboard and closing card is in the plan, and only the extra games, three lesser games, bonus, quiz and story-only cards are optional", () => {
  const optionalKinds = new Set(steps.filter(isOptional).map((step) => step.kind));
  assert.deepEqual([...optionalKinds].toSorted(), ["bonus", "duel", "quiz", "story"]);
  const optionalDuels = steps.filter((step) => step.kind === "duel" && isOptional(step));
  assert.deepEqual(
    optionalDuels.map((step) => step.game.name),
    ["Leap for joy", "Remember the message", "Go and tell", "Two doves", "Lamp and donkey"],
  );
  assert.equal(requiredSteps.filter((step) => step.kind === "duel").length, 5);
});

function cardsShownWhenOnPlan(limitSeconds) {
  const shown = [steps[0]];
  let elapsed = plannedSeconds(steps[0]);
  let index = skippingOptionalStepsToFinishOnTime(steps, 1, elapsed, limitSeconds);
  while (index < steps.length) {
    shown.push(steps[index]);
    elapsed += plannedSeconds(steps[index]);
    index = skippingOptionalStepsToFinishOnTime(steps, index + 1, elapsed, limitSeconds);
  }
  return { shown, elapsed };
}

test("a 9:15 start that ends by 9:50 with the safety margin plays every required step, the Statues bonus, and no droppable or extra game", () => {
  const limit = QUARTER_PAST_TO_TEN_TO_SECONDS - ENDBY_SAFETY_MARGIN_SECONDS;
  const { shown, elapsed } = cardsShownWhenOnPlan(limit);
  assert.ok(elapsed <= limit, `ends after ${elapsed / 60} minutes`);
  requiredSteps.forEach((step) => assert.ok(shown.includes(step), step.kind));
  assert.ok(shown.some((step) => step.kind === "bonus" && step.beat.bonus.id === "statues"));
  const dropped = steps.filter((step) => step.optional || step.game?.droppable);
  assert.ok(dropped.length > 0);
  dropped.forEach((step) => assert.ok(!shown.includes(step), step.game?.name));
});

test("a 9:00 start on plan plays everything, extra games included", () => {
  const { shown, elapsed } = cardsShownWhenOnPlan(SESSION_LIMIT_SECONDS);
  assert.deepEqual(shown, steps);
  assert.ok(elapsed <= SESSION_LIMIT_SECONDS);
});

test("every story slide can be read aloud within its planned time", () => {
  for (const step of stepsOfKind("story")) {
    const { narration, scripture, alsoInTheStory } = step.beat;
    const needed =
      readAloudSeconds(narration, scripture.text ?? "", alsoInTheStory.text) + ROOM_LINE_SECONDS;
    assert.ok(needed <= plannedSeconds(step), `${step.beat.id} needs ${needed}s`);
  }
});

test("every duel, required or extra, fits its own planned time even when it runs its longest", () => {
  for (const step of stepsOfKind("duel")) {
    const needed =
      PICK_PLAYERS_AND_EXPLAIN_SECONDS +
      COUNTDOWN_SECONDS +
      createGame(step.game).longestSeconds +
      CELEBRATE_SECONDS;
    assert.ok(needed <= plannedSeconds(step), `${step.game.name} needs ${needed}s`);
  }
});

test("every quiz statement fits its planned time", () => {
  for (const step of stepsOfKind("quiz")) {
    const { statement, explanation } = step.question;
    const needed = readAloudSeconds(statement, explanation) + HANDS_UP_SECONDS;
    assert.ok(needed <= plannedSeconds(step), `"${statement}" needs ${needed}s`);
  }
});

test("the bonus round fits its planned time with its steps read aloud and the room lining up", () => {
  for (const step of stepsOfKind("bonus")) {
    const howTo = stepsFor(explainers[step.beat.bonus.id], ["keys", "keys"]);
    const needed =
      readAloudSeconds(...howTo) +
      LINE_UP_AND_BACK_TO_SEATS_SECONDS +
      createStatues().longestSeconds;
    assert.ok(needed <= plannedSeconds(step), `${step.beat.bonus.id} needs ${needed}s`);
  }
});

test("the scoreboard can be read aloud and cheered within its planned time", () => {
  const [scoreboard] = stepsOfKind("scoreboard");
  const { seatTotals, crowning, together } = scoreboardSummary(Array(10).fill(BOTH));
  const needed = readAloudSeconds(...seatTotals, crowning, together) + SCOREBOARD_CHEER_SECONDS;
  assert.ok(needed <= plannedSeconds(scoreboard), `the scoreboard needs ${needed}s`);
});

test("the closing card leaves time to wrap up", () => {
  const [closing] = stepsOfKind("finale");
  const needed = readAloudSeconds(finale.narration, finale.scripture.text) + WRAP_UP_SECONDS;
  assert.ok(needed <= plannedSeconds(closing), `the closing needs ${needed}s`);
});
