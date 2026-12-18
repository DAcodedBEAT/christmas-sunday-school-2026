import assert from "node:assert/strict";
import { test } from "node:test";
import { explainers } from "../src/explainers.js";
import { beats } from "../src/story.js";

const READ_ALOUD_WORDS_PER_SECOND = 2;
const LONGEST_EXPLANATION_SECONDS = 35;
const beatsWithGames = beats.filter((beat) => beat.game);
const wordCount = (text) => text.split(/\s+/).length;

test("every game has an explainer and every explainer belongs to a game", () => {
  assert.deepEqual(
    Object.keys(explainers).toSorted(),
    beatsWithGames.map((beat) => beat.id).toSorted(),
  );
});

test("every explainer ties the game to the story with a verse reference", () => {
  for (const [beatId, explainer] of Object.entries(explainers)) {
    assert.ok(explainer.fromTheStory.length > 0, beatId);
    assert.ok(explainer.whyThisGame.length > 0, beatId);
    assert.match(explainer.reference, /^(Matthew|Luke) \d+:\d+/, beatId);
  }
});

test("every explainer has three short steps", () => {
  for (const [beatId, explainer] of Object.entries(explainers)) {
    assert.equal(explainer.steps.length, 3, beatId);
    explainer.steps.forEach((step) => assert.ok(wordCount(step) <= 14, `${beatId}: ${step}`));
  }
});

test("every explainer can be read aloud in about half a minute", () => {
  for (const [beatId, { fromTheStory, whyThisGame, steps }] of Object.entries(explainers)) {
    const seconds =
      wordCount([fromTheStory, whyThisGame, ...steps].join(" ")) / READ_ALOUD_WORDS_PER_SECOND;
    assert.ok(seconds <= LONGEST_EXPLANATION_SECONDS, `${beatId} takes ${seconds}s`);
  }
});
