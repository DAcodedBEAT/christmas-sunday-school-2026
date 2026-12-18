import assert from "node:assert/strict";
import { test } from "node:test";
import { stepsFor } from "../src/controls.js";
import { DIFFICULTY_NAMES, explainers } from "../src/explainers.js";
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

test("every explainer can be read aloud in about half a minute", () => {
  for (const [beatId, explainer] of Object.entries(explainers)) {
    const { fromTheStory, whyThisGame } = explainer;
    const steps = stepsFor(explainer, ["motion", "keys"]);
    const seconds =
      wordCount([fromTheStory, whyThisGame, ...steps].join(" ")) / READ_ALOUD_WORDS_PER_SECOND;
    assert.ok(seconds <= LONGEST_EXPLANATION_SECONDS, `${beatId} takes ${seconds}s`);
  }
});

test("every game has a difficulty rating with a name and a note on who it suits", () => {
  for (const [beatId, { difficulty, bestFor }] of Object.entries(explainers)) {
    assert.ok(DIFFICULTY_NAMES[difficulty], beatId);
    assert.ok(bestFor.length > 0 && wordCount(bestFor) <= 8, beatId);
  }
});

test("the first game is the easiest, and the ratings use the whole range", () => {
  assert.equal(explainers.gabriel.difficulty, 1);
  const ratings = Object.values(explainers).map((explainer) => explainer.difficulty);
  assert.deepEqual([...new Set(ratings)].toSorted(), [1, 2, 3]);
});
