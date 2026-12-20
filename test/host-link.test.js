import assert from "node:assert/strict";
import { test } from "node:test";
import { connectHostView, serveHostView } from "../src/host-link.js";
import { hostStatus } from "../src/host-status.js";
import { buildSteps } from "../src/steps.js";
import { beats } from "../src/story.js";
import { questions } from "../src/quiz.js";

function pairedChannels() {
  const game = { postMessage: (data) => remote.onmessage?.({ data }) };
  const remote = { postMessage: (data) => game.onmessage?.({ data }) };
  return { game, remote };
}

test("host view sends commands the game runs, and the game answers with status", () => {
  const { game, remote } = pairedChannels();
  const ran = [];
  const seen = [];
  serveHostView({
    channel: game,
    commands: { advance: () => ran.push("advance"), jumpTo: (index) => ran.push(index) },
    status: () => ({ ok: true }),
    every: () => {},
  });
  const link = connectHostView({ channel: remote, onStatus: (status) => seen.push(status) });
  link.send("advance");
  link.send("jumpTo", 4);
  assert.deepEqual(ran, ["advance", 4]);
  assert.deepEqual(seen, [{ ok: true }, { ok: true }, { ok: true }]);
});

test("unknown commands and inherited names are ignored", () => {
  const { game, remote } = pairedChannels();
  const ran = [];
  serveHostView({
    channel: game,
    commands: { advance: () => ran.push("advance") },
    status: () => ({}),
    every: () => {},
  });
  const link = connectHostView({ channel: remote, onStatus: () => {} });
  ["toString", "constructor", "launchMissiles", "back"].forEach((name) => link.send(name));
  assert.deepEqual(ran, []);
});

test("status names the current card, the next card and what to say", () => {
  const steps = buildSteps({ beats, questions });
  const now = { stepIndex: 1, phase: "telling", step: steps[1], starOwners: [0, 0, 1] };
  const status = hostStatus({
    steps,
    now,
    pace: { elapsedSeconds: 0, plannedSeconds: 0 },
    level: 0,
    endByNote: "",
    secondsLeft: 1500,
    endBy: "9:50",
    sessionSeconds: 0,
    limitSeconds: 60 * 60,
    controllers: { joyCons: [], gamepads: [] },
    microphone: false,
    error: null,
  });
  assert.equal(status.labels.length, steps.length);
  assert.equal(status.nextLabel, status.labels[2]);
  assert.deepEqual(status.notes, [beats[0].narration]);
  assert.deepEqual(status.stars, [2, 1]);
  assert.equal(status.secondsLeft, 1500);
  assert.equal(status.endBy, "9:50");
  assert.deepEqual(status.dropping, []);
  assert.deepEqual(Object.keys(status.reading), ["core", "all", "plannedSeconds"]);
});
