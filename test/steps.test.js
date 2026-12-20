import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildSteps,
  isOptional,
  litBeats,
  plannedSeconds,
  skippingOptionalStepsToFinishOnTime,
  stepsDroppedFrom,
} from "../src/steps.js";
import { beats as storyBeats } from "../src/story.js";
import { questions as quizQuestions } from "../src/quiz.js";

const beats = [
  { game: { type: "echo" } },
  { game: null },
  { game: { type: "still" }, bonus: { id: "statues" } },
];
const questions = [{ statement: "a" }, { statement: "b" }];
const steps = buildSteps({ beats, questions });
const kinds = steps.map((step) => step.kind);

test("a beat with a game gets a story and a duel step, and a bonus round follows its game", () => {
  assert.deepEqual(kinds, [
    "title",
    "story",
    "duel",
    "story",
    "story",
    "duel",
    "bonus",
    "quiz",
    "quiz",
    "scoreboard",
    "finale",
  ]);
});

test("the bonus round belongs to its beat's stop on the path", () => {
  const bonus = steps[kinds.indexOf("bonus")];
  assert.equal(bonus.beatIndex, 2);
  assert.equal(bonus.beat, beats[2]);
});

test("the scoreboard lists every game in story order", () => {
  assert.deepEqual(steps[kinds.indexOf("scoreboard")].games, [beats[0].game, beats[2].game]);
});

test("a beat lights when its duel is won or its last step is passed", () => {
  assert.deepEqual(litBeats(steps, 3, 2, false), [false, false, false]);
  assert.deepEqual(litBeats(steps, 3, 2, true), [true, false, false]);
  assert.deepEqual(litBeats(steps, 3, 4, false), [true, true, false]);
  assert.deepEqual(litBeats(steps, 3, 10, false), [true, true, true]);
});

test("a beat's stop lights when its game is won, not after its bonus round", () => {
  assert.deepEqual(litBeats(steps, 3, 5, true), [true, true, true]);
  assert.deepEqual(litBeats(steps, 3, 6, false), [true, true, true]);
});

const MINUTE = 60;
const bonusIndex = kinds.indexOf("bonus");
const firstQuiz = kinds.indexOf("quiz");
const scoreboardIndex = kinds.indexOf("scoreboard");

test("on time, the bonus round and every quiz statement are kept", () => {
  assert.equal(skippingOptionalStepsToFinishOnTime(steps, bonusIndex, 30 * MINUTE), bonusIndex);
  assert.equal(skippingOptionalStepsToFinishOnTime(steps, firstQuiz, 30 * MINUTE), firstQuiz);
});

test("running late drops the quiz statements before the bonus round", () => {
  const elapsed = 41 * MINUTE;
  assert.equal(skippingOptionalStepsToFinishOnTime(steps, bonusIndex, elapsed), bonusIndex);
  assert.equal(
    skippingOptionalStepsToFinishOnTime(
      steps,
      firstQuiz,
      elapsed + plannedSeconds(steps[bonusIndex]),
    ),
    scoreboardIndex,
  );
});

test("running late keeps the quiz statement on screen and drops the later ones that no longer fit", () => {
  assert.equal(skippingOptionalStepsToFinishOnTime(steps, firstQuiz, 42.8 * MINUTE), firstQuiz);
  assert.equal(
    skippingOptionalStepsToFinishOnTime(steps, firstQuiz + 1, 43.8 * MINUTE),
    scoreboardIndex,
  );
});

test("running late drops a story-only card before the bonus round", () => {
  const storyOnlyIndex = 3;
  const roomForStoryOnlyCardBonusAndRequiredSteps = 610;
  const fits = 47 * MINUTE - roomForStoryOnlyCardBonusAndRequiredSteps;
  assert.equal(skippingOptionalStepsToFinishOnTime(steps, storyOnlyIndex, fits), storyOnlyIndex);
  const late = fits + 30;
  assert.equal(
    skippingOptionalStepsToFinishOnTime(steps, storyOnlyIndex, late),
    storyOnlyIndex + 1,
  );
  assert.equal(skippingOptionalStepsToFinishOnTime(steps, bonusIndex, late + 130), bonusIndex);
});

test("very late, the bonus round and the whole quiz go and the scoreboard comes next", () => {
  assert.equal(
    skippingOptionalStepsToFinishOnTime(steps, bonusIndex, 44 * MINUTE),
    scoreboardIndex,
  );
});

test("a game story card, the scoreboard and the closing are never dropped, however late", () => {
  [1, scoreboardIndex, scoreboardIndex + 1].forEach((index) =>
    assert.equal(skippingOptionalStepsToFinishOnTime(steps, index, 60 * MINUTE), index),
  );
});

test("with a tight deadline a story-only card is skipped before a game is", () => {
  const storyOnly = [{ game: null }, { game: { type: "echo" } }];
  const tight = buildSteps({ beats: storyOnly, questions: [] });
  const SHORT_LIMIT = 10 * MINUTE;
  assert.equal(skippingOptionalStepsToFinishOnTime(tight, 1, 9 * MINUTE, SHORT_LIMIT), 2);
  assert.equal(skippingOptionalStepsToFinishOnTime(tight, 1, 0, SHORT_LIMIT), 1);
});

const leap = { id: "leap", type: "leap", name: "Leap for joy" };
const tell = { id: "tell", type: "tell", name: "Go and tell" };
const beatsWithExtras = [
  { id: "visit", game: null, extraGame: leap },
  { id: "shepherds", game: { type: "watch" }, bonus: { id: "statues" }, extraGame: tell },
  { id: "temple", game: { type: "doves" } },
];
const extras = buildSteps({ beats: beatsWithExtras, questions });
const extraKinds = extras.map((step) => step.kind);
const leapIndex = extras.findIndex((step) => step.game === leap);
const tellIndex = extras.findIndex((step) => step.game === tell);
const extrasBonusIndex = extraKinds.indexOf("bonus");
const fullPlanSeconds = extras.reduce((total, step) => total + plannedSeconds(step), 0);

test("a beat's extra game is an optional duel after its story, game and bonus round", () => {
  assert.deepEqual(extraKinds, [
    "title",
    "story",
    "duel",
    "story",
    "duel",
    "bonus",
    "duel",
    "story",
    "duel",
    "quiz",
    "quiz",
    "scoreboard",
    "finale",
  ]);
  assert.deepEqual(
    extras.filter((step) => step.optional).map((step) => step.game),
    [leap, tell],
  );
  assert.deepEqual([extras[leapIndex].beatIndex, extras[tellIndex].beatIndex], [0, 1]);
  assert.equal(extras[tellIndex].beat, beatsWithExtras[1]);
});

test("every duel names its own game and explainer, and only extra games are optional", () => {
  const duels = extras.filter((step) => step.kind === "duel");
  assert.deepEqual(
    duels.map((step) => step.explainerId),
    ["leap", "shepherds", "tell", "temple"],
  );
  assert.deepEqual(duels.map(isOptional), [true, false, true, false]);
});

test("an extra game is planned shorter than a full game", () => {
  assert.equal(plannedSeconds(extras[leapIndex]), 100);
  assert.ok(plannedSeconds(extras[leapIndex]) < plannedSeconds(extras[leapIndex + 2]));
});

test("the scoreboard lists extra games in story order and says which are optional", () => {
  const scoreboard = extras[extraKinds.indexOf("scoreboard")];
  assert.deepEqual(scoreboard.games, [
    leap,
    beatsWithExtras[1].game,
    tell,
    beatsWithExtras[2].game,
  ]);
  assert.deepEqual(scoreboard.optionalGames, [leap, tell]);
});

test("a beat's stop lights without waiting for its extra game", () => {
  assert.deepEqual(litBeats(extras, 3, leapIndex, false), [true, false, false]);
  assert.deepEqual(litBeats(extras, 3, extrasBonusIndex, false), [true, true, false]);
});

test("with time to spare the extra games are played", () => {
  [leapIndex, tellIndex].forEach((index) =>
    assert.equal(skippingOptionalStepsToFinishOnTime(extras, index, 0, fullPlanSeconds), index),
  );
});

test("an extra game that no longer fits is dropped, and the next card is shown", () => {
  const limit = fullPlanSeconds - 1;
  const elapsedAt = (index) =>
    extras.slice(0, index).reduce((total, step) => total + plannedSeconds(step), 0);
  assert.equal(
    skippingOptionalStepsToFinishOnTime(extras, leapIndex, elapsedAt(leapIndex) + 100, limit),
    leapIndex + 1,
  );
  assert.equal(
    skippingOptionalStepsToFinishOnTime(extras, tellIndex, elapsedAt(tellIndex) + 100, limit),
    tellIndex + 1,
  );
});

test("when late, a later extra game is given up before the bonus round or a story card", () => {
  const limit = fullPlanSeconds;
  const elapsedAt = (index) =>
    extras.slice(0, index).reduce((total, step) => total + plannedSeconds(step), 0);
  const lateAtBonus = elapsedAt(extrasBonusIndex) + 90;
  assert.equal(
    skippingOptionalStepsToFinishOnTime(extras, extrasBonusIndex, lateAtBonus, limit),
    extrasBonusIndex,
  );
  const lateAtTell = lateAtBonus + plannedSeconds(extras[extrasBonusIndex]);
  assert.equal(
    skippingOptionalStepsToFinishOnTime(extras, tellIndex, lateAtTell, limit),
    tellIndex + 1,
  );
  assert.equal(skippingOptionalStepsToFinishOnTime(extras, 1, 180 + 150, limit), 1);
});

test("a dropped story-only card takes its extra game with it", () => {
  const limit = fullPlanSeconds;
  assert.equal(skippingOptionalStepsToFinishOnTime(extras, 1, 180 + 480, limit), leapIndex + 1);
});

test("as a last resort, when even the required plan cannot fit, the next game is skipped", () => {
  const plan = buildSteps({
    beats: [{ game: { type: "echo" } }, { game: { type: "still" } }],
    questions: [],
  });
  const firstGame = plan.findIndex((step) => step.kind === "duel");
  const tightLimit = 6 * MINUTE;
  assert.ok(skippingOptionalStepsToFinishOnTime(plan, firstGame, 0, 60 * MINUTE) === firstGame);
  assert.ok(
    skippingOptionalStepsToFinishOnTime(plan, firstGame, 5 * MINUTE, tightLimit) > firstGame,
  );
  const scoreboard = plan.findIndex((step) => step.kind === "scoreboard");
  assert.equal(
    skippingOptionalStepsToFinishOnTime(plan, scoreboard, 90 * MINUTE, tightLimit),
    scoreboard,
  );
});

test("the comeback double goes on the last required contest, never the shared Lamp and donkey", () => {
  const marked = buildSteps({ beats: storyBeats, questions: quizQuestions }).filter(
    (step) => step.earlierDuels !== undefined,
  );
  assert.equal(marked.length, 1);
  assert.equal(marked[0].game.name, "Gifts on the road");
});

test("the outlook lists the cards that will be dropped if the host moves on now", () => {
  const planAfterTitle = fullPlanSeconds - plannedSeconds(extras[0]);
  assert.deepEqual(stepsDroppedFrom(extras, 1, 0, planAfterTitle), []);
  const dropped = stepsDroppedFrom(extras, 1, 0, planAfterTitle - 1);
  assert.deepEqual(dropped, [tellIndex]);
  const veryLate = stepsDroppedFrom(extras, 1, 0, 5 * MINUTE);
  assert.ok(veryLate.includes(leapIndex) && veryLate.includes(tellIndex));
  assert.ok(!veryLate.includes(extras.length - 1));
});
