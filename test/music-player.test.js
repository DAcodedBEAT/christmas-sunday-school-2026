import assert from "node:assert/strict";
import { test } from "node:test";
import { notesStartingBetween } from "../src/music/notation.js";
import { createMusicPlayer } from "../src/music/player.js";
import { TUNES } from "../src/music/tunes.js";

const PLAYED_SECONDS = 20;
const SECONDS_BETWEEN_HIDDEN_TICKS = 1;

function fakeAudio() {
  const started = [];
  const param = () => ({
    value: 0,
    cancelScheduledValues: () => {},
    setValueAtTime: () => {},
    linearRampToValueAtTime: () => {},
  });
  const node = () => ({ gain: param(), connect: (next) => next, disconnect: () => {} });
  class FakeAudioContext {
    currentTime = 0;
    state = "running";
    destination = node();
    createGain = node;
    createOscillator = () => ({
      ...node(),
      frequency: param(),
      start: (at) => started.push(at),
      stop: () => {},
    });
  }
  return { FakeAudioContext, started };
}

test("a hidden window that runs the scheduler once a second loses no notes", () => {
  const { FakeAudioContext, started } = fakeAudio();
  let audio = null;
  let scheduler = null;
  globalThis.AudioContext = class extends FakeAudioContext {
    constructor() {
      super();
      audio = this;
    }
  };
  globalThis.setInterval = (run) => (scheduler = run);
  const tune = TUNES[0];
  createMusicPlayer().play(tune.id);
  const firstNoteAt = audio.currentTime + 0.05;
  for (let seconds = 0; seconds <= PLAYED_SECONDS; seconds += SECONDS_BETWEEN_HIDDEN_TICKS) {
    audio.currentTime = seconds;
    scheduler();
  }
  const parts = ["melody", "bass"].filter((part) => tune[part]);
  const expected = parts.flatMap((part) =>
    notesStartingBetween(tune, part, 0, PLAYED_SECONDS).map((note) => firstNoteAt + note.start),
  );
  const startedInTime = started.filter((at) => at < firstNoteAt + PLAYED_SECONDS);
  assert.ok(expected.length > PLAYED_SECONDS);
  const ascending = (a, b) => a - b;
  assert.deepEqual(startedInTime.toSorted(ascending), expected.toSorted(ascending));
});
