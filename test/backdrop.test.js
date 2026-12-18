import assert from "node:assert/strict";
import { test } from "node:test";
import { rowsRevealed, sceneShown, wallPixels } from "../src/backdrop.js";
import { beats } from "../src/story.js";

const magi = beats.find((beat) => beat.id === "magi");

test("a story card shows the window of its beat", () => {
  assert.equal(sceneShown({ step: { kind: "story", beat: magi }, phase: null }), "magi");
});

test("the explainer card and the duel use the whole wall, with no window", () => {
  const duel = { kind: "duel", beat: magi };
  ["howTo", "countdown", "playing", "result"].forEach((phase) =>
    assert.equal(sceneShown({ step: duel, phase }), null),
  );
});

test("the bonus round and the scoreboard use the whole wall, with no window", () => {
  const shepherds = beats.find((beat) => beat.id === "shepherds");
  ["howTo", "round", "roundOver"].forEach((phase) =>
    assert.equal(sceneShown({ step: { kind: "bonus", beat: shepherds }, phase }), null),
  );
  assert.equal(sceneShown({ step: { kind: "scoreboard" }, phase: null }), null);
});

test("a new window wipes in row by row and then stays whole", () => {
  assert.equal(rowsRevealed(0), 0);
  assert.ok(rowsRevealed(0.1) > 0);
  assert.equal(rowsRevealed(1), rowsRevealed(60));
  assert.equal(rowsRevealed(Infinity), rowsRevealed(60));
});

test("the wall gets a stone surround only where a window hangs", () => {
  assert.ok(wallPixels({ niche: true }).cells.includes("stone"));
  assert.ok(!wallPixels({ niche: false }).cells.includes("stone"));
});
