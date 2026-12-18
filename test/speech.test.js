import assert from "node:assert/strict";
import { test } from "node:test";
import { createLineListener } from "../src/input/speech.js";

function fakeRecognition() {
  const made = [];
  class Recognition {
    constructor() {
      made.push(this);
      this.started = false;
    }
    start() {
      this.started = true;
    }
    abort() {
      this.started = false;
      setTimeout(() => {
        this.onerror?.({ error: "aborted" });
        this.onend?.();
      }, 0);
    }
    ends(error) {
      this.started = false;
      if (error) this.onerror({ error });
      this.onend();
    }
    hears(...phrases) {
      this.onresult({ results: phrases.map((transcript) => [{ transcript }]) });
    }
  }
  return { Recognition, made };
}

test("it listens for the line and reports when a key word is heard", () => {
  const { Recognition, made } = fakeRecognition();
  const listener = createLineListener(Recognition);
  listener.listenFor("Glory to God in the highest heaven!");
  assert.equal(made[0].started, true);
  made[0].hears("lorry to god");
  assert.equal(listener.saidTheLine(), false);
  made[0].hears("lorry to god", "in the highest");
  assert.equal(listener.saidTheLine(), true);
});

test("stopping ends the recognition, and a new line starts fresh", () => {
  const { Recognition, made } = fakeRecognition();
  const listener = createLineListener(Recognition);
  listener.listenFor("Jesus is born!");
  made[0].hears("jesus is born");
  listener.stop();
  assert.equal(made[0].started, false);
  listener.listenFor("They were overjoyed!");
  assert.equal(listener.saidTheLine(), false);
});

test("without speech recognition in the browser it stays quiet and never throws", () => {
  const listener = createLineListener(undefined);
  listener.listenFor("Do not be afraid!");
  listener.stop();
  assert.equal(listener.saidTheLine(), false);
});

function fakeTimers() {
  const state = { ms: 0, waiting: [] };
  return {
    state,
    clock: () => state.ms,
    wait: (run, delay) => state.waiting.push({ run, at: state.ms + delay }),
    runDue() {
      const due = state.waiting.filter(({ at }) => at <= state.ms);
      state.waiting = state.waiting.filter((timer) => !due.includes(timer));
      due.forEach(({ run }) => run());
    },
  };
}

const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

function listening(line = "Jesus is born!") {
  const fake = fakeRecognition();
  const timers = fakeTimers();
  const listener = createLineListener(fake.Recognition, timers);
  listener.listenFor(line);
  return { ...fake, timers, listener };
}

test("a fatal recognition error stops listening for the rest of the card", () => {
  for (const error of ["not-allowed", "network", "service-not-allowed", "audio-capture"]) {
    const { made, timers, listener } = listening();
    made[0].ends(error);
    timers.state.ms = 5000;
    timers.runDue();
    listener.listenFor("Jesus is born!");
    listener.listenFor("Jesus is born!");
    assert.equal(made.length, 1, error);
    listener.stop();
    listener.listenFor("They were overjoyed!");
    assert.equal(made.length, 2, error);
  }
});

test("a quiet room ends recognition and it is started again, a few times, not too often", () => {
  const { made, timers } = listening();
  made[0].ends("no-speech");
  timers.runDue();
  assert.equal(made.length, 1);
  timers.state.ms = 300;
  timers.runDue();
  assert.equal(made.length, 2);
  for (let quiet = 0; quiet < 10; quiet += 1) {
    made.at(-1).ends();
    timers.state.ms += 1000;
    timers.runDue();
  }
  assert.equal(made.length, 5);
  assert.equal(made.at(-1).started, false);
});

test("a line the room already said stays said when recognition restarts", () => {
  const { made, timers, listener } = listening();
  made[0].hears("jesus is born");
  made[0].ends("no-speech");
  timers.state.ms = 1000;
  timers.runDue();
  listener.listenFor("Jesus is born!");
  assert.equal(listener.saidTheLine(), true);
});

test("a late abort from the last card never stops the next card", async () => {
  const { made, listener } = listening();
  listener.stop();
  listener.listenFor("They were overjoyed!");
  await settled();
  assert.equal(made[1].started, true);
  made[1].hears("overjoyed");
  assert.equal(listener.saidTheLine(), true);
});

test("held while the page is away, and listening again when it is back", () => {
  const { made, listener } = listening();
  listener.hold(true);
  assert.equal(made[0].started, false);
  listener.hold(true);
  listener.hold(false);
  assert.equal(made.length, 2);
  assert.equal(made[1].started, true);
  listener.stop();
  listener.hold(true);
  listener.hold(false);
  assert.equal(made.length, 2);
});
