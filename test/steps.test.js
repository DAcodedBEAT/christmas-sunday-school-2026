import assert from "node:assert/strict";
import { test } from "node:test";
import { buildSteps, litBeats } from "../src/steps.js";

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
