import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";

const PLAYER_FACING = [
  "src/story.js",
  "src/quiz.js",
  "src/explainers.js",
  "src/views.js",
  "src/scoreboard.js",
];
const GAMES = readdirSync("src/games").map((name) => `src/games/${name}`);
const WORDS_TO_AVOID = /\b(creep\w*|flinch\w*|stinky|dumb|stupid)\b/i;
const QUOTED_TEXT = /"[^"\n]{2,}"/g;

test("no player-facing text uses words that sound sinister, babyish or unkind", () => {
  for (const file of [...PLAYER_FACING, ...GAMES]) {
    const quoted = readFileSync(file, "utf8").match(QUOTED_TEXT) ?? [];
    for (const text of quoted) assert.doesNotMatch(text, WORDS_TO_AVOID, `${file}: ${text}`);
  }
});
