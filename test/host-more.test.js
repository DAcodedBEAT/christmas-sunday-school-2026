import assert from "node:assert/strict";
import test from "node:test";
import { beats } from "../src/story.js";
import { moreStory } from "../src/host-more.js";
import { scriptFor } from "../src/host-script.js";
import { buildSteps } from "../src/steps.js";
import { questions } from "../src/quiz.js";

const ids = [...beats.map((beat) => beat.id), "finale"];

test("every story beat and the finale has extra story to tell", () => {
  for (const id of ids) {
    assert.ok(moreStory[id]?.tellInYourOwnWords?.length >= 2, id);
  }
  assert.deepEqual(Object.keys(moreStory).sort(), [...ids].sort());
});

test("retelling lines are short and extra readings are optional NIV with a reference", () => {
  for (const [id, { tellInYourOwnWords, moreReadings = [] }] of Object.entries(moreStory)) {
    for (const line of tellInYourOwnWords) {
      assert.ok(line.split(/\s+/).length <= 20, `${id}: ${line}`);
    }
    for (const part of moreReadings) {
      assert.ok(part.reference && part.text && part.optional === true, `${id}: ${part.reference}`);
    }
  }
});

test("the host script offers the extra story on every story card", () => {
  const steps = buildSteps({ beats, questions }).filter((step) => step.kind === "story");
  for (const step of steps) {
    const headings = scriptFor(step).map((section) => section.heading);
    assert.ok(
      headings.some((heading) => heading.startsWith("Optional: tell more")),
      step.beat.id,
    );
  }
});
