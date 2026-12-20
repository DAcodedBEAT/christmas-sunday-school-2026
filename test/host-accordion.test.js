import assert from "node:assert/strict";
import { test } from "node:test";
import { isOpenFor } from "../src/host-accordion.js";

const story = ["Say", "Read aloud (NIV)", "The room says", "By the way"];

test("telling opens only Say, with the reading one click away", () => {
  const open = story.filter((heading) => isOpenFor(heading, "telling", story));
  assert.deepEqual(open, ["Say"]);
});

test("the shout phase opens only the room line", () => {
  const open = story.filter((heading) => isOpenFor(heading, "shout", story));
  assert.deepEqual(open, ["The room says"]);
});

test("a game opens its tip while playing, falling back to the first section", () => {
  const game = ["Say", "Tip"];
  assert.deepEqual(
    game.filter((heading) => isOpenFor(heading, "playing", game)),
    ["Tip"],
  );
  const plain = ["Say"];
  assert.deepEqual(
    plain.filter((heading) => isOpenFor(heading, "playing", plain)),
    ["Say"],
  );
});

test("a card with no phase shows everything", () => {
  assert.equal(story.filter((heading) => isOpenFor(heading, null, story)).length, story.length);
});

test("the result of a game opens nothing, so old how-to text is out of the way", () => {
  assert.deepEqual(
    story.filter((heading) => isOpenFor(heading, "result", story)),
    [],
  );
});
