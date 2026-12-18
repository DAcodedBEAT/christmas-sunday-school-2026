import assert from "node:assert/strict";
import { test } from "node:test";
import { arrange } from "../src/music/arrangement.js";
import { hitsStartingBetween } from "../src/music/notation.js";
import { createMusicPlayer, loudestPossibleOutput } from "../src/music/player.js";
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
    exponentialRampToValueAtTime: () => {},
  });
  const node = () => ({ gain: param(), connect: (next) => next, disconnect: () => {} });
  const source = () => ({
    ...node(),
    frequency: param(),
    start: (at) => started.push(at),
    stop: () => {},
  });
  class FakeAudioContext {
    currentTime = 0;
    state = "running";
    destination = node();
    sampleRate = 8;
    createGain = node;
    createOscillator = source;
    createBufferSource = source;
    createBiquadFilter = source;
    createBuffer = (_channels, length) => ({ getChannelData: () => new Float32Array(length) });
  }
  return { FakeAudioContext, started };
}

function startsHeard(style) {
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
  const tune = arrange(TUNES[0], style);
  createMusicPlayer().play(tune.id, style);
  const firstNoteAt = audio.currentTime + 0.05;
  for (let seconds = 0; seconds <= PLAYED_SECONDS; seconds += SECONDS_BETWEEN_HIDDEN_TICKS) {
    audio.currentTime = seconds;
    scheduler();
  }
  const parts = ["melody", "bass", "drums"].filter((part) => tune[part]);
  const expected = parts.flatMap((part) =>
    hitsStartingBetween(tune, part, 0, PLAYED_SECONDS).map((note) => firstNoteAt + note.start),
  );
  const ascending = (a, b) => a - b;
  return {
    heard: started.filter((at) => at < firstNoteAt + PLAYED_SECONDS).toSorted(ascending),
    expected: expected.toSorted(ascending),
  };
}

test("a hidden window that runs the scheduler once a second loses no notes", () => {
  const { heard, expected } = startsHeard("story");
  assert.ok(expected.length > PLAYED_SECONDS);
  assert.deepEqual(heard, expected);
});

test("the game arrangement schedules every melody note, bass note and drum hit once", () => {
  const story = startsHeard("story");
  const game = startsHeard("game");
  assert.ok(game.expected.length > 2 * story.expected.length);
  assert.deepEqual(game.heard, game.expected);
});

test("every voice and drum sounding at once stays far below clipping", () => {
  assert.ok(loudestPossibleOutput() < 0.5);
});
