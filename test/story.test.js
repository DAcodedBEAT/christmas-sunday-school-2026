import assert from "node:assert/strict";
import { test } from "node:test";
import { beats } from "../src/story.js";

const MOST_MOVE_WORDS = 8;

test("every beat has a whole-room action of at most 8 words", () => {
  for (const beat of beats) {
    assert.ok(beat.moveLine, beat.id);
    assert.ok(beat.moveLine.split(/\s+/).length <= MOST_MOVE_WORDS, beat.id);
  }
});
