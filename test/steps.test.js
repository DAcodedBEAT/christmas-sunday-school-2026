import assert from "node:assert/strict";
import { test } from "node:test";
import { buildSteps, litBeats, skippingOptionalStepsToFinishOnTime } from "../src/steps.js";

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

test("running late drops the bonus round before any quiz statement", () => {
  assert.equal(skippingOptionalStepsToFinishOnTime(steps, bonusIndex, 39 * MINUTE), firstQuiz);
  assert.equal(skippingOptionalStepsToFinishOnTime(steps, firstQuiz, 39 * MINUTE), firstQuiz);
});

test("running late drops just enough quiz statements to finish inside 45 minutes", () => {
  assert.equal(skippingOptionalStepsToFinishOnTime(steps, firstQuiz, 39.8 * MINUTE), firstQuiz + 1);
  assert.equal(skippingOptionalStepsToFinishOnTime(steps, firstQuiz, 44 * MINUTE), scoreboardIndex);
});

test("very late, the bonus round and the whole quiz go and the scoreboard comes next", () => {
  assert.equal(
    skippingOptionalStepsToFinishOnTime(steps, bonusIndex, 44 * MINUTE),
    scoreboardIndex,
  );
});

test("story, game, scoreboard and closing steps are never dropped, however late", () => {
  [1, 2, scoreboardIndex, scoreboardIndex + 1].forEach((index) =>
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
