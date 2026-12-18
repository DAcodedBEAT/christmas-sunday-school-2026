import assert from "node:assert/strict";
import { test } from "node:test";
import { BOTH, NONE } from "../src/scoring.js";
import { CRASHED, OVERRAN, createSession } from "../src/session.js";

const steps = [
  { kind: "title" },
  { kind: "story", beat: {} },
  { kind: "duel", beat: { game: { type: "fake" } } },
  { kind: "quiz" },
  { kind: "finale" },
];

function startSession(gameResult = 1) {
  const cues = [];
  const createGame = () => {
    let result = null;
    return { update: () => (result = gameResult), winner: () => result };
  };
  const session = createSession({ steps, createGame, notify: (cue) => cues.push(cue) });
  return { session, cues };
}

function reachDuel(session) {
  session.advance();
  session.advance();
}

function playDuel(session) {
  session.advance();
  session.tick(3, []);
  session.tick(0.016, []);
}

test("advancing walks title, story, then the duel's how-to card", () => {
  const { session } = startSession();
  reachDuel(session);
  assert.deepEqual([session.snapshot().step.kind, session.snapshot().phase], ["duel", "howTo"]);
});

test("a duel counts down, plays, and awards the winner a star", () => {
  const { session, cues } = startSession(1);
  reachDuel(session);
  session.advance();
  assert.equal(session.snapshot().countdownShown, 3);
  session.tick(1.5, []);
  assert.equal(session.snapshot().countdownShown, 2);
  session.tick(2, []);
  assert.equal(session.snapshot().phase, "playing");
  session.tick(0.016, []);
  assert.deepEqual([session.snapshot().phase, session.snapshot().result], ["result", 1]);
  assert.deepEqual(session.snapshot().starOwners, [1]);
  assert.deepEqual(cues.slice(-4), ["tick", "tick", "go", "win"]);
});

test("advance is ignored while a duel is being played", () => {
  const { session } = startSession(null);
  reachDuel(session);
  session.advance();
  session.advance();
  assert.equal(session.snapshot().step.kind, "duel");
});

test("a shared win gives both players a star and a miss gives none", () => {
  const shared = startSession(BOTH).session;
  reachDuel(shared);
  playDuel(shared);
  assert.deepEqual(shared.snapshot().starOwners, [0, 1]);

  const { session: missed, cues } = startSession(NONE);
  reachDuel(missed);
  playDuel(missed);
  assert.deepEqual(missed.snapshot().starOwners, []);
  assert.equal(cues.at(-1), "miss");
});

test("the host can award a duel by hand, once", () => {
  const { session } = startSession(null);
  reachDuel(session);
  session.awardByHand(0);
  session.awardByHand(1);
  assert.deepEqual(session.snapshot().starOwners, [0]);
});

test("replaying a duel takes its star back", () => {
  const { session } = startSession(1);
  reachDuel(session);
  playDuel(session);
  session.replay();
  assert.deepEqual([session.snapshot().phase, session.snapshot().starOwners], ["howTo", []]);
});

test("a quiz step reveals its answer before moving on", () => {
  const { session } = startSession();
  reachDuel(session);
  session.skip();
  assert.equal(session.snapshot().phase, "ask");
  session.advance();
  assert.equal(session.snapshot().phase, "reveal");
  session.advance();
  assert.equal(session.snapshot().step.kind, "finale");
});

test("stepping stops at the first and last steps", () => {
  const { session } = startSession();
  session.back();
  assert.equal(session.snapshot().stepIndex, 0);
  for (let presses = 0; presses < 10; presses += 1) session.skip();
  assert.equal(session.snapshot().stepIndex, steps.length - 1);
});

test("going back to a finished duel keeps its star and its result", () => {
  const { session } = startSession(1);
  reachDuel(session);
  playDuel(session);
  session.advance();
  session.back();
  assert.deepEqual([session.snapshot().phase, session.snapshot().starOwners], ["result", [1]]);
  session.advance();
  assert.equal(session.snapshot().step.kind, "quiz");
});

test("advancing lands wherever the pacing rule sends it", () => {
  const finaleIndex = steps.length - 1;
  const session = createSession({
    steps,
    createGame: () => ({ update: () => {}, winner: () => null }),
    notify: () => {},
    chooseNextStep: (stepIndex) => (steps[stepIndex].kind === "quiz" ? finaleIndex : stepIndex),
  });
  reachDuel(session);
  session.awardByHand(0);
  session.advance();
  assert.equal(session.snapshot().step.kind, "finale");
});

test("inputs pass through the pacing hook with the time played so far", () => {
  const seen = [];
  const session = createSession({
    steps,
    createGame: () => ({ update: (inputs) => seen.push(inputs), winner: () => null }),
    notify: () => {},
    adjustInputs: (inputs, { secondsPlaying }) => [...inputs, secondsPlaying],
  });
  reachDuel(session);
  session.advance();
  session.tick(3, []);
  session.tick(0.5, ["raw"]);
  session.tick(0.25, ["raw"]);
  assert.deepEqual(seen, [
    ["raw", 0.5],
    ["raw", 0.75],
  ]);
});

const SHOUTING = 0.9;

function listeningSession() {
  const cues = [];
  const session = createSession({
    steps,
    createGame: () => ({ update: () => {}, winner: () => null }),
    notify: (cue) => cues.push(cue),
    roomIsListening: () => true,
  });
  session.advance();
  return { session, cues };
}

test("with a microphone, the host cues the room and a loud shout moves the story on", () => {
  const { session, cues } = listeningSession();
  session.advance();
  assert.equal(session.snapshot().phase, "shout");
  session.tick(0.5, [], { level: 0.2, saidTheLine: false });
  assert.equal(session.snapshot().phase, "shout");
  session.tick(1, [], { level: SHOUTING, saidTheLine: false });
  assert.deepEqual([session.snapshot().phase, cues.at(-1)], ["shouted", "cheer"]);
  session.tick(2, []);
  assert.equal(session.snapshot().step.kind, "duel");
});

test("the host can move on without waiting for the room", () => {
  const { session } = listeningSession();
  session.advance();
  session.advance();
  assert.equal(session.snapshot().step.kind, "duel");
});

test("the snapshot reports how full the shout meter is", () => {
  const { session } = listeningSession();
  session.advance();
  session.tick(0.35, [], { level: SHOUTING, saidTheLine: false });
  const { filled, loudness } = session.snapshot().shout;
  assert.ok(filled > 0.4 && filled < 0.6);
  assert.equal(loudness, 1);
});

test("hearing the words of the line moves the story on even when the room is quiet", () => {
  const { session } = listeningSession();
  session.advance();
  session.tick(0.1, [], { level: 0.3, saidTheLine: true });
  assert.equal(session.snapshot().phase, "shouted");
});

function sessionWithGame(makeGame, extras = {}) {
  const cues = [];
  const session = createSession({
    steps,
    createGame: makeGame,
    notify: (cue) => cues.push(cue),
    ...extras,
  });
  reachDuel(session);
  return { session, cues };
}

const endlessGame = (longestSeconds) => () => ({
  update: () => {},
  winner: () => null,
  longestSeconds,
});

test("space during the countdown starts the game at once", () => {
  const { session, cues } = sessionWithGame(endlessGame(10));
  session.advance();
  session.advance();
  assert.equal(session.snapshot().phase, "playing");
  assert.equal(cues.at(-1), "go");
});

test("a game that runs well past its longest time ends with no winner and a hint", () => {
  const { session, cues } = sessionWithGame(endlessGame(10));
  session.advance();
  session.tick(3, []);
  for (let second = 0; second < 18; second += 1) session.tick(1, []);
  assert.equal(session.snapshot().phase, "playing");
  session.tick(0.5, []);
  assert.deepEqual(
    [session.snapshot().phase, session.snapshot().result, session.snapshot().problem],
    ["result", NONE, OVERRAN],
  );
  assert.equal(cues.at(-1), "miss");
});

test("replaying a stuck game clears its problem", () => {
  const { session } = sessionWithGame(endlessGame(0));
  session.advance();
  session.tick(3, []);
  session.tick(9, []);
  assert.equal(session.snapshot().problem, OVERRAN);
  session.replay();
  assert.deepEqual([session.snapshot().phase, session.snapshot().problem], ["howTo", null]);
});

test("a game that throws is marked failed, reported, and the session keeps ticking", () => {
  const reported = [];
  const throwingGame = () => ({
    update: () => {
      throw new Error("broken game");
    },
    winner: () => null,
    longestSeconds: 10,
  });
  const { session } = sessionWithGame(throwingGame, {
    reportGameError: (error) => reported.push(error.message),
  });
  session.advance();
  session.tick(3, []);
  assert.doesNotThrow(() => session.tick(0.016, []));
  assert.deepEqual(
    [session.snapshot().phase, session.snapshot().result, session.snapshot().problem],
    ["result", NONE, CRASHED],
  );
  assert.deepEqual(reported, ["broken game"]);
  session.tick(0.016, []);
  session.advance();
  assert.equal(session.snapshot().step.kind, "quiz");
});

test("a game that cannot even be made shows as failed instead of stopping the session", () => {
  const { session } = sessionWithGame(() => {
    throw new Error("no such game");
  });
  assert.deepEqual([session.snapshot().phase, session.snapshot().problem], ["result", CRASHED]);
  session.advance();
  assert.equal(session.snapshot().step.kind, "quiz");
});

test("a failure reported from outside, such as drawing, ends only an undecided game", () => {
  const { session } = sessionWithGame(endlessGame(10));
  session.failGame();
  session.advance();
  session.tick(3, []);
  session.failGame();
  assert.deepEqual([session.snapshot().result, session.snapshot().problem], [NONE, CRASHED]);
});

test("the snapshot says when the room has been waited on for a long time", () => {
  const { session } = listeningSession();
  session.advance();
  session.tick(19, [], { level: 0, saidTheLine: false });
  assert.equal(session.snapshot().shoutWaitedLong, false);
  session.tick(1.5, [], { level: 0, saidTheLine: false });
  assert.equal(session.snapshot().shoutWaitedLong, true);
  session.advance();
  assert.equal(session.snapshot().shoutWaitedLong, false);
});

test("jumping to any step keeps the stars already earned", () => {
  const { session } = startSession(1);
  reachDuel(session);
  playDuel(session);
  session.jumpTo(steps.length - 1);
  assert.deepEqual([session.snapshot().step.kind, session.snapshot().starOwners], ["finale", [1]]);
  session.jumpTo(1);
  assert.equal(session.snapshot().phase, "telling");
});

test("restarting goes back to the title and clears every star", () => {
  const { session } = startSession(1);
  reachDuel(session);
  playDuel(session);
  session.restart();
  assert.deepEqual([session.snapshot().stepIndex, session.snapshot().starOwners], [0, []]);
});
