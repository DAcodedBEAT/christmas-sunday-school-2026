import assert from "node:assert/strict";
import { test } from "node:test";
import { momentOf, soundForMoment } from "../src/cues.js";

const story = { kind: "story", phase: null, litCount: 2 };

test("duel cues keep their own sounds", () => {
  ["tick", "go", "win", "miss"].forEach((cue) => {
    assert.equal(soundForMoment(cue, story, story), cue);
  });
});

test("a room that shouted its line gets a short happy sound", () => {
  const shouted = { ...story, phase: "shouted" };
  assert.equal(soundForMoment("cheer", { ...story, phase: "shout" }, shouted), "reveal");
});

test("a newly lit stop chimes", () => {
  assert.equal(soundForMoment("changed", story, { ...story, litCount: 3 }), "chime");
});

test("moving on without lighting a stop is silent", () => {
  assert.equal(soundForMoment("changed", story, story), null);
  assert.equal(soundForMoment("changed", story, { ...story, litCount: 1 }), null);
});

test("a quiz answer being revealed has its own cue", () => {
  const ask = { kind: "quiz", phase: "ask", litCount: 8 };
  assert.equal(soundForMoment("changed", ask, { ...ask, phase: "reveal" }), "reveal");
});

test("the finale plays once on arrival", () => {
  const quiz = { kind: "quiz", phase: "reveal", litCount: 8 };
  const finale = { kind: "finale", phase: null, litCount: 8 };
  assert.equal(soundForMoment("changed", quiz, finale), "finale");
  assert.equal(soundForMoment("changed", finale, finale), null);
});

test("the scoreboard plays the win cue once on arrival", () => {
  const quiz = { kind: "quiz", phase: "reveal", litCount: 8 };
  const scoreboard = { kind: "scoreboard", phase: null, litCount: 8 };
  assert.equal(soundForMoment("changed", quiz, scoreboard), "win");
  assert.equal(soundForMoment("changed", scoreboard, scoreboard), null);
});

test("a moment is the card kind, phase and lit stops", () => {
  const snapshot = { step: { kind: "duel" }, phase: "howTo" };
  assert.deepEqual(momentOf(snapshot, 3), { kind: "duel", phase: "howTo", litCount: 3 });
});
