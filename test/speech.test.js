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

test("a recognition error stops listening without breaking the game", () => {
  const { Recognition, made } = fakeRecognition();
  const listener = createLineListener(Recognition);
  listener.listenFor("Jesus is born!");
  made[0].onerror();
  assert.equal(made[0].started, false);
});
