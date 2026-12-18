import assert from "node:assert/strict";
import { test } from "node:test";
import { isNoteName, lineBeats, parseLine } from "../src/music/notation.js";
import { GROOVES } from "../src/music/arrangement.js";
import { MOMENT_TUNES, TUNES, tuneById } from "../src/music/tunes.js";
import { beats } from "../src/story.js";

const MINIMUM_DIFFERENT_TUNES = 7;
const moments = ["title", ...beats.map((beat) => beat.id), "quiz", "finale"];
const lines = (tune) => [tune.melody, tune.bass].filter(Boolean);

test("every tune uses only valid note names", () => {
  for (const tune of TUNES) {
    for (const note of lines(tune).flatMap(parseLine)) {
      assert.ok(isNoteName(note.pitch), `${tune.id}: ${note.pitch}`);
    }
  }
});

test("every note lasts a positive number of beats", () => {
  for (const tune of TUNES) {
    for (const note of lines(tune).flatMap(parseLine)) {
      assert.ok(note.beats > 0, `${tune.id}: ${note.pitch}`);
    }
  }
});

test("every melody fills a whole number of bars", () => {
  for (const tune of TUNES) {
    assert.ok(Number.isInteger(lineBeats(tune.melody) / tune.beatsPerBar), tune.id);
  }
});

test("every tune has a bass line that lasts exactly as long as its melody", () => {
  for (const tune of TUNES) {
    assert.equal(lineBeats(tune.bass), lineBeats(tune.melody), tune.id);
  }
});

test("every tune names a groove whose drum pattern fits its bars and its loop", () => {
  for (const tune of TUNES) {
    const patternBeats = lineBeats(GROOVES[tune.groove].drums);
    assert.ok(Number.isInteger(patternBeats / tune.beatsPerBar), tune.id);
    assert.ok(Number.isInteger(lineBeats(tune.melody) / patternBeats), tune.id);
  }
});

test("every tune has a title and a source address", () => {
  for (const tune of TUNES) {
    assert.ok(tune.title, tune.id);
    assert.match(tune.source, /^https:\/\//, tune.id);
  }
});

test("tune ids are unique", () => {
  assert.equal(new Set(TUNES.map((tune) => tune.id)).size, TUNES.length);
});

test("every game moment maps to an existing tune", () => {
  for (const moment of moments) {
    assert.ok(tuneById(MOMENT_TUNES[moment]?.tune), moment);
  }
});

test("every game moment says why its tune fits", () => {
  for (const moment of moments) {
    assert.ok(MOMENT_TUNES[moment].fits, moment);
  }
});

test("the game uses at least seven different tunes", () => {
  const used = new Set(Object.values(MOMENT_TUNES).map((entry) => entry.tune));
  assert.ok(used.size >= MINIMUM_DIFFERENT_TUNES);
});
