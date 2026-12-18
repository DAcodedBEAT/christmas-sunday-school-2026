import assert from "node:assert/strict";
import { test } from "node:test";
import { buildSteps, litBeats, skippingQuizToFinishOnTime } from "../src/steps.js";

const beats = [{ game: { type: "race" } }, { game: null }, { game: { type: "still" } }];
const questions = [{ statement: "a" }, { statement: "b" }];
const steps = buildSteps({ beats, questions });

test("a beat with a game gets a story step and a duel step", () => {
  assert.deepEqual(
    steps.map((step) => step.kind),
    ["title", "story", "duel", "story", "story", "duel", "quiz", "quiz", "finale"],
  );
});

test("a beat lights when its duel is won or its last step is passed", () => {
  assert.deepEqual(litBeats(steps, 3, 2, false), [false, false, false]);
  assert.deepEqual(litBeats(steps, 3, 2, true), [true, false, false]);
  assert.deepEqual(litBeats(steps, 3, 4, false), [true, true, false]);
  assert.deepEqual(litBeats(steps, 3, 8, false), [true, true, true]);
});

const MINUTE = 60;
const firstQuiz = steps.findIndex((step) => step.kind === "quiz");
const finaleIndex = steps.length - 1;

test("on time, every quiz statement is kept", () => {
  assert.equal(skippingQuizToFinishOnTime(steps, firstQuiz, 30 * MINUTE), firstQuiz);
});

test("running late drops just enough quiz statements to finish inside 45 minutes", () => {
  assert.equal(skippingQuizToFinishOnTime(steps, firstQuiz, 38.5 * MINUTE), firstQuiz + 1);
  assert.equal(skippingQuizToFinishOnTime(steps, firstQuiz, 44 * MINUTE), finaleIndex);
});

test("story and game steps are never dropped, however late", () => {
  assert.equal(skippingQuizToFinishOnTime(steps, 1, 60 * MINUTE), 1);
  assert.equal(skippingQuizToFinishOnTime(steps, 2, 60 * MINUTE), 2);
});
