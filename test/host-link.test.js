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

test("a second game window is warned about and never obeys the host window's commands", () => {
  const ran = [];
  const hostHeard = [];
  const warned = [];
  const listeners = { host: null, games: [] };
  const toGames = { postMessage: (data) => listeners.games.forEach((game) => game({ data })) };
  const toHost = { postMessage: (data) => listeners.host?.({ data }) };
  const gameChannel = (name) => ({
    postMessage: toHost.postMessage,
    set onmessage(handler) {
      listeners.games.push(handler);
    },
    name,
  });
  ["first", "second"].forEach((id) =>
    serveHostView({
      channel: gameChannel(id),
      commands: { advance: () => ran.push(id) },
      status: () => ({ id }),
      every: () => {},
      gameId: id,
    }),
  );
  const hostChannel = {
    postMessage: toGames.postMessage,
    set onmessage(handler) {
      listeners.host = handler;
    },
  };
  const link = connectHostView({
    channel: hostChannel,
    onStatus: (status) => hostHeard.push(status.id),
    onOtherGame: () => warned.push(true),
  });
  link.send("advance");
  assert.deepEqual(ran, ["first"]);
  assert.ok(hostHeard.every((id) => id === "first"));
  assert.ok(warned.length >= 1);
});

test("the host window sends nothing before it has heard a game", () => {
  const sent = [];
  const link = connectHostView({
    channel: { postMessage: (data) => sent.push(data) },
    onStatus: () => {},
  });
  link.send("advance");
  assert.deepEqual(
    sent.map((message) => message.type),
    ["hello"],
  );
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
    pace: { elapsedSeconds: 0, plannedSeconds: 0, plannedThroughSeconds: 0 },
    level: 0,
    endByNote: "",
    secondsLeft: 1500,
    endBy: "9:50",
    sessionSeconds: 0,
    limitSeconds: 60 * 60,
    controllers: { joyCons: [], gamepads: [] },
    microphone: false,
    error: null,
    gameHasKeys: true,
    fullScreen: false,
    musicOn: true,
    soundOff: false,
    webHid: true,
  });
  assert.equal(status.labels.length, steps.length);
  assert.equal(status.nextLabel, status.labels[2]);
  assert.deepEqual(status.notes, [beats[0].narration]);
  assert.deepEqual(status.onScreenReading, beats[0].scripture);
  assert.deepEqual(status.stars, [2, 1]);
  assert.equal(status.secondsLeft, 1500);
  assert.equal(status.endBy, "9:50");
  assert.deepEqual(status.dropping, []);
  assert.equal(status.gameHasKeys, true);
  assert.equal(status.musicOn, true);
  assert.deepEqual(Object.keys(status.reading), ["core", "all", "plannedSeconds", "skipGrey"]);
});

test("setup commands reach the game", () => {
  const { game, remote } = pairedChannels();
  const names = [
    "calibrateLevel",
    "calibrateTiltedRight",
    "adoptJoyCons",
    "startMicrophone",
    "testChime",
  ];
  const ran = [];
  serveHostView({
    channel: game,
    commands: Object.fromEntries(names.map((name) => [name, () => ran.push(name)])),
    status: () => ({}),
    every: () => {},
  });
  const link = connectHostView({ channel: remote, onStatus: () => {} });
  names.forEach((name) => link.send(name));
  assert.deepEqual(ran, names);
});

function hostWithClock() {
  let now = 0;
  const channel = { postMessage: (data) => channel.sent.push(data), sent: [] };
  const heard = [];
  const warned = [];
  const link = connectHostView({
    channel,
    onStatus: (status) => heard.push(status.name),
    onOtherGame: (info) => warned.push(info),
    clock: () => now,
  });
  const hear = (id, visible) =>
    channel.onmessage({ data: { type: "status", id, status: { name: id, visible } } });
  return { link, channel, heard, warned, hear, tick: (ms) => (now += ms) };
}

test("a hidden game window never steals the host from the visible one", () => {
  const { heard, warned, hear } = hostWithClock();
  hear("mine", true);
  hear("old", false);
  hear("mine", true);
  assert.deepEqual(heard, ["mine", "mine"]);
  assert.ok(warned.length > 0 && warned.every((info) => info.hiddenOnly));
});

test("the host moves to the visible window when the one it followed is hidden", () => {
  const { heard, hear } = hostWithClock();
  hear("old", true);
  hear("mine", true);
  hear("old", false);
  hear("mine", true);
  assert.deepEqual(heard, ["old", "mine"]);
});

test("the host follows the other window when it is told to, and keeps to that choice", () => {
  const { link, channel, heard, warned, hear } = hostWithClock();
  hear("a", true);
  hear("b", true);
  assert.deepEqual(warned, [{ hiddenOnly: false }]);
  link.followOther();
  hear("b", true);
  hear("a", true);
  assert.deepEqual(heard, ["a", "b"]);
  link.send("advance");
  assert.equal(channel.sent.at(-1).id, "b");
});

test("a game window that goes quiet is dropped and the host moves to the one still talking", () => {
  const { heard, hear, tick } = hostWithClock();
  hear("gone", true);
  hear("here", true);
  tick(3000);
  hear("here", true);
  assert.deepEqual(heard, ["gone", "here"]);
});
