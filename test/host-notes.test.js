import assert from "node:assert/strict";
import { test } from "node:test";
import { scriptFor } from "../src/host-script.js";
import { splitScript } from "../src/host-notes.js";
import { buildSteps } from "../src/steps.js";
import { beats } from "../src/story.js";
import { questions } from "../src/quiz.js";

const steps = buildSteps({ beats, questions });

test("the on-screen Bible text is not repeated, and long extras move into the closed section", () => {
  const step = steps.find((each) => each.kind === "story");
  const { visible, more } = splitScript(scriptFor(step), step.beat.scripture);
  const allReadings = [...visible, ...more].flatMap((section) => section.readings ?? []);
  assert.ok(!allReadings.some((part) => part.text === step.beat.scripture.text));
  assert.ok(visible.every((section) => section.lines?.length || section.readings.length));
  assert.ok(visible.some((section) => section.heading === "Do with the little ones"));
  assert.ok(more.some((section) => section.heading === "Also in the story, if there is time"));
});

test("the spoken set-up and the room line stay visible", () => {
  const step = steps.find((each) => each.kind === "story");
  const { visible } = splitScript(scriptFor(step), step.beat.scripture);
  const headings = visible.map((section) => section.heading);
  assert.ok(headings.includes("Say"));
  assert.ok(headings.includes("The room says"));
});

test("a card with nothing to hide has no closed section", () => {
  const { more } = splitScript([{ heading: "Say", lines: ["Hello"] }], null);
  assert.deepEqual(more, []);
});

test("trivia questions stay available under More to read", () => {
  const { visible, more } = splitScript(
    [{ heading: "Optional trivia", questions: [{ question: "Q" }] }],
    null,
  );
  assert.deepEqual(visible, []);
  assert.equal(more.length, 1);
});
