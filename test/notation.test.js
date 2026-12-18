import assert from "node:assert/strict";
import { test } from "node:test";
import { notesStartingBetween, pitchToHertz, tuneSeconds } from "../src/music/notation.js";

const twoSecondTune = { beatsPerMinute: 60, beatsPerBar: 2, melody: "C4:1 rest:0.5 D4:0.5" };

function startsAndPitches(notes) {
  return notes.map((note) => [note.start, Math.round(note.hertz)]);
}

test("A4 is 440 hertz", () => {
  assert.equal(pitchToHertz("A4"), 440);
});

test("middle C is about 261.63 hertz", () => {
  assert.ok(Math.abs(pitchToHertz("C4") - 261.63) < 0.01);
});

test("each octave doubles the frequency", () => {
  assert.equal(pitchToHertz("A5"), 880);
  assert.ok(Math.abs(pitchToHertz("C5") / pitchToHertz("C4") - 2) < 1e-9);
});

test("sharps and flats name the same pitch", () => {
  assert.equal(pitchToHertz("F#4"), pitchToHertz("Gb4"));
});

test("a tune lasts its beats at its tempo", () => {
  assert.equal(tuneSeconds(twoSecondTune), 2);
});

test("notes in a window come with start, duration and frequency", () => {
  assert.deepEqual(notesStartingBetween(twoSecondTune, "melody", 0, 1), [
    { start: 0, duration: 1, hertz: pitchToHertz("C4") },
  ]);
});

test("rests make no notes", () => {
  assert.deepEqual(notesStartingBetween(twoSecondTune, "melody", 1, 1.5), []);
});

test("the window wraps around the end of the loop", () => {
  const notes = notesStartingBetween(twoSecondTune, "melody", 1.4, 2.1);
  assert.deepEqual(startsAndPitches(notes), [
    [1.5, 294],
    [2, 262],
  ]);
});

test("a window spanning several loops finds every repeat", () => {
  const notes = notesStartingBetween(twoSecondTune, "melody", 3.9, 6.1);
  assert.deepEqual(startsAndPitches(notes), [
    [4, 262],
    [5.5, 294],
    [6, 262],
  ]);
});

test("a note exactly at the end of a window waits for the next window", () => {
  assert.deepEqual(notesStartingBetween(twoSecondTune, "melody", 1.6, 2), []);
});
