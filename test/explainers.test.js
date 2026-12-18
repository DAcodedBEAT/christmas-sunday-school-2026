import assert from "node:assert/strict";
import { test } from "node:test";
import { stepsFor } from "../src/controls.js";
import { DIFFICULTY_NAMES, WHOLE_ROOM_WORDS, explainers } from "../src/explainers.js";
import { beats } from "../src/story.js";

const READ_ALOUD_WORDS_PER_SECOND = 2;
const LONGEST_EXPLANATION_SECONDS = 35;
const beatsWithGames = beats.filter((beat) => beat.game);
const bonusRounds = beats.flatMap((beat) => (beat.bonus ? [beat.bonus] : []));
const gameExplainers = beatsWithGames.map((beat) => [beat.id, explainers[beat.id]]);
const wordCount = (text) => text.split(/\s+/).length;

test("every game and bonus round has an explainer and every explainer belongs to one", () => {
  assert.deepEqual(
    Object.keys(explainers).toSorted(),
    [...beatsWithGames.map((beat) => beat.id), ...bonusRounds.map((bonus) => bonus.id)].toSorted(),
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
  for (const [beatId, { difficulty, bestFor }] of gameExplainers) {
    assert.ok(DIFFICULTY_NAMES[difficulty], beatId);
    assert.ok(bestFor.length > 0 && wordCount(bestFor) <= 8, beatId);
  }
});

test("the first game is the easiest, and the ratings use the whole range", () => {
  assert.equal(explainers.gabriel.difficulty, 1);
  const ratings = gameExplainers.map(([, explainer]) => explainer.difficulty);
  assert.deepEqual([...new Set(ratings)].toSorted(), [1, 2, 3]);
});

test("a bonus round is for the whole room and has no difficulty rating", () => {
  assert.ok(bonusRounds.length > 0);
  for (const { id } of bonusRounds) {
    assert.equal(explainers[id].wholeRoom, true, id);
    assert.equal(explainers[id].difficulty, undefined, id);
  }
  assert.match(WHOLE_ROOM_WORDS, /Whole room/);
});

test("the statues round retells the shepherds' night watch and their hurry to the baby", () => {
  const { fromTheStory, reference } = explainers.statues;
  assert.match(reference, /^Luke 2:8-9, 15-16$/);
  assert.match(fromTheStory, /at night/);
  assert.match(fromTheStory, /found Mary, Joseph and the baby/);
});
