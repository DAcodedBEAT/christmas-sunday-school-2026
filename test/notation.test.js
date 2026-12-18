import assert from "node:assert/strict";
import { test } from "node:test";
import {
  hitsStartingBetween,
  notesStartingBetween,
  pitchToHertz,
  transpose,
  tuneSeconds,
} from "../src/music/notation.js";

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

test("transposing moves a pitch by semitones across octaves", () => {
  assert.equal(transpose("G2", 12), "G3");
  assert.equal(transpose("G2", 7), "D3");
  assert.equal(pitchToHertz(transpose("Bb2", 7)), pitchToHertz("F3"));
});

test("drum hits keep their names and take their place in the bar", () => {
  const beat = { beatsPerMinute: 60, melody: "C4:2", drums: "kick:0.5 hat:0.5 snare:1" };
  const hits = hitsStartingBetween(beat, "drums", 0, 2).map((hit) => [hit.pitch, hit.start]);
  assert.deepEqual(hits, [
    ["kick", 0],
    ["hat", 0.5],
    ["snare", 1],
  ]);
});

test("swing delays the off-beat and leaves the beat and the loop length alone", () => {
  const swung = { beatsPerMinute: 60, swing: 0.75, melody: "C4:0.5 D4:0.5 E4:1" };
  const notes = notesStartingBetween(swung, "melody", 0, 2);
  assert.deepEqual(
    notes.map((note) => [note.start, note.duration]),
    [
      [0, 0.75],
      [0.75, 0.25],
      [1, 1],
    ],
  );
  assert.equal(tuneSeconds(swung), 2);
});
