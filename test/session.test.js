import assert from "node:assert/strict";
import { test } from "node:test";
import { BOTH, NONE } from "../src/scoring.js";
import { CRASHED, OVERRAN, createSession } from "../src/session.js";

const steps = [
  { kind: "title" },
  { kind: "story", beat: {} },
  { kind: "duel", game: { type: "fake" } },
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

test("skipping a card also lands wherever the pacing rule sends it", () => {
  const finaleIndex = steps.length - 1;
  const session = createSession({
    steps,
    createGame: () => ({ update: () => {}, winner: () => null }),
    notify: () => {},
    chooseNextStep: (stepIndex) => (steps[stepIndex].kind === "quiz" ? finaleIndex : stepIndex),
  });
  reachDuel(session);
  session.skip();
  assert.equal(session.snapshot().step.kind, "finale");
});

const SHOUTING = 0.9;

function listeningSession() {
  const cues = [];
  const session = createSession({
    steps,
    createGame: () => ({ update: () => {}, winner: () => null }),
    notify: (cue) => cues.push(cue),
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

const busy = [{ pressed: true }, { energy: 0 }];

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
  for (let second = 0; second < 18; second += 1) session.tick(1, busy);
  assert.equal(session.snapshot().phase, "playing");
  session.tick(0.5, busy);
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

const showSteps = [
  { kind: "title" },
  { kind: "duel", game: { type: "fake" } },
  { kind: "bonus", beat: { bonus: { id: "statues" } } },
  { kind: "duel", game: { type: "fake" } },
  { kind: "duel", game: { type: "fake" } },
  { kind: "scoreboard" },
  { kind: "finale" },
];

function roundThatEndsAfter(seconds) {
  let elapsed = 0;
  return {
    update: (inputs, dt) => (elapsed += dt),
    winner: () => (elapsed >= seconds ? NONE : null),
    longestSeconds: seconds,
  };
}

function showSession(extras = {}) {
  const cues = [];
  const session = createSession({
    steps: showSteps,
    createGame: () => ({ update: () => {}, winner: () => null }),
    createBonus: () => roundThatEndsAfter(5),
    notify: (cue) => cues.push(cue),
    ...extras,
  });
  return { session, cues };
}

test("the snapshot lists each game's result in story order, unplayed ones undefined", () => {
  const { session } = showSession();
  assert.deepEqual(session.snapshot().beatResults, [undefined, undefined, undefined]);
  session.jumpTo(1);
  session.awardByHand(0);
  session.jumpTo(4);
  session.awardByHand(BOTH);
  assert.deepEqual(session.snapshot().beatResults, [0, undefined, BOTH]);
});

test("a bonus round explains itself, plays with no countdown, and ends without a star", () => {
  const { session } = showSession();
  session.jumpTo(2);
  assert.equal(session.snapshot().phase, "howTo");
  session.advance();
  assert.equal(session.snapshot().phase, "round");
  session.tick(3, []);
  assert.equal(session.snapshot().phase, "round");
  session.tick(3, []);
  assert.equal(session.snapshot().phase, "roundOver");
  assert.deepEqual(session.snapshot().starOwners, []);
  assert.deepEqual(session.snapshot().beatResults, [undefined, undefined, undefined]);
  session.advance();
  assert.equal(session.snapshot().stepIndex, 3);
});

test("the host can end a bonus round at any time with Space or skip it with 0", () => {
  const { session } = showSession();
  session.jumpTo(2);
  session.advance();
  session.advance();
  assert.equal(session.snapshot().stepIndex, 3);
  session.jumpTo(2);
  session.skip();
  assert.equal(session.snapshot().stepIndex, 3);
});

test("a bonus round cannot be awarded or replayed", () => {
  const { session } = showSession();
  session.jumpTo(2);
  session.advance();
  session.awardByHand(0);
  session.replay();
  assert.equal(session.snapshot().phase, "round");
  assert.deepEqual(session.snapshot().starOwners, []);
});

test("a bonus round that breaks is reported and the session moves past it", () => {
  const reported = [];
  const { session } = showSession({
    createBonus: () => ({
      update: () => {
        throw new Error("broken round");
      },
      winner: () => null,
    }),
    reportGameError: (error) => reported.push(error.message),
  });
  session.jumpTo(2);
  session.advance();
  session.tick(0.016, []);
  assert.equal(session.snapshot().phase, "roundOver");
  assert.deepEqual(reported, ["broken round"]);
});

test("a bonus round that cannot be made is passed over", () => {
  const { session } = showSession({
    createBonus: () => {
      throw new Error("no round");
    },
  });
  session.jumpTo(2);
  session.advance();
  assert.equal(session.snapshot().stepIndex, 3);
});

test("the scoreboard is a card the host moves on from to the closing", () => {
  const { session } = showSession();
  session.jumpTo(5);
  assert.equal(session.snapshot().phase, null);
  session.advance();
  assert.equal(session.snapshot().step.kind, "finale");
});

test("the room is always cued, and Space moves on when nobody can hear it", () => {
  const { session } = startSession();
  session.advance();
  session.advance();
  assert.equal(session.snapshot().phase, "shout");
  session.tick(30, [], { level: 0, saidTheLine: false });
  assert.equal(session.snapshot().phase, "shout");
  assert.equal(session.snapshot().shoutWaitedLong, true);
  session.advance();
  assert.equal(session.snapshot().step.kind, "duel");
});

function sessionPlayingIdleGame(extras = {}) {
  const { session } = sessionWithGame(() => ({
    update: () => {},
    winner: () => null,
    longestSeconds: 300,
    ...extras,
  }));
  session.advance();
  session.tick(3, []);
  return session;
}

test("when neither player does anything the game pauses and re-explains itself", () => {
  const session = sessionPlayingIdleGame();
  session.tick(11, []);
  assert.equal(session.snapshot().phase, "stuck");
});

test("any input keeps the game running", () => {
  const session = sessionPlayingIdleGame();
  for (let second = 0; second < 30; second += 1) session.tick(1, busy);
  assert.equal(session.snapshot().phase, "playing");
});

test("a paused game waits, then carries on from where it was", () => {
  const session = sessionPlayingIdleGame();
  session.tick(11, []);
  session.tick(60, []);
  assert.equal(session.snapshot().phase, "stuck");
  session.advance();
  assert.equal(session.snapshot().phase, "playing");
  session.tick(5, []);
  assert.equal(session.snapshot().phase, "playing");
});

test("a game where staying still is the point is never paused for it", () => {
  const session = sessionPlayingIdleGame({ stillnessIsPlay: true });
  session.tick(30, []);
  assert.equal(session.snapshot().phase, "playing");
});

test("a game where players press but nothing moves forward is paused too", () => {
  const { session } = sessionWithGame(() => ({
    update: () => {},
    winner: () => null,
    progress: () => 0,
    longestSeconds: 300,
  }));
  session.advance();
  session.tick(3, []);
  for (let second = 0; second < 14; second += 1) session.tick(1, busy);
  assert.equal(session.snapshot().phase, "playing");
  session.tick(2, busy);
  assert.equal(session.snapshot().phase, "stuck");
});

test("a game that keeps making progress is never paused", () => {
  let made = 0;
  const { session } = sessionWithGame(() => ({
    update: () => (made += 1),
    winner: () => null,
    progress: () => made,
    longestSeconds: 300,
  }));
  session.advance();
  session.tick(3, []);
  for (let second = 0; second < 60; second += 1) session.tick(1, busy);
  assert.equal(session.snapshot().phase, "playing");
});

test("the room cheering during a duel fills the cheer bar and counts a cheer", () => {
  const cues = [];
  const createGame = () => ({ update: () => {}, winner: () => null, progress: () => 0 });
  const session = createSession({ steps, createGame, notify: (cue) => cues.push(cue) });
  reachDuel(session);
  session.advance();
  session.tick(3.1, []);
  const busy = { pressed: true };
  for (let second = 0; second < 5; second += 0.1) session.tick(0.1, [busy, busy], { level: 1 });
  assert.equal(session.snapshot().cheer.count, 1);
  assert.ok(cues.includes("cheer"));
});

test("restarting the session clears the cheer count", () => {
  const createGame = () => ({ update: () => {}, winner: () => null, progress: () => 0 });
  const session = createSession({ steps, createGame, notify: () => {} });
  reachDuel(session);
  session.advance();
  session.tick(3.1, []);
  const busy = { pressed: true };
  for (let second = 0; second < 5; second += 0.1) session.tick(0.1, [busy, busy], { level: 1 });
  session.restart();
  assert.equal(session.snapshot().cheer.count, 0);
});

test("a frame time or room level that is not a usable number changes nothing", () => {
  const seen = [];
  const createGame = () => ({ update: (inputs, dt) => seen.push(dt), winner: () => null });
  const session = createSession({ steps, createGame, notify: () => {} });
  reachDuel(session);
  session.advance();
  session.tick(-1, [], { level: Number.NaN });
  session.tick(Number.NaN, []);
  assert.equal(session.snapshot().countdownShown, 3);
  session.tick(3.1, []);
  session.tick(-0.5, [], { level: Number.NaN });
  assert.deepEqual(seen, [0]);
  assert.equal(session.snapshot().shout.loudness, 0);
});

const extraGame = { type: "extra" };
const stepsWithAnExtraGame = [
  { kind: "title" },
  { kind: "duel", game: { type: "fake" } },
  { kind: "duel", game: extraGame, optional: true },
  { kind: "duel", game: { type: "fake" } },
  { kind: "scoreboard" },
  { kind: "finale" },
];

function sessionWithAnExtraGame(gameResult, chooseNextStep) {
  const made = [];
  const createGame = (game) => {
    made.push(game);
    let result = null;
    return { update: () => (result = gameResult), winner: () => result };
  };
  const session = createSession({
    steps: stepsWithAnExtraGame,
    createGame,
    notify: () => {},
    chooseNextStep,
  });
  return { session, made };
}

test("an extra game is made from its own step and plays like any other duel", () => {
  const { session, made } = sessionWithAnExtraGame(1);
  session.jumpTo(2);
  assert.deepEqual(made.at(-1), extraGame);
  assert.equal(session.snapshot().phase, "howTo");
  playDuel(session);
  assert.deepEqual([session.snapshot().phase, session.snapshot().result], ["result", 1]);
  assert.deepEqual(session.snapshot().beatResults, [undefined, 1, undefined]);
  assert.deepEqual(session.snapshot().starOwners, [1]);
});

test("a shared extra game gives both a star and one with no winner gives none", () => {
  const shared = sessionWithAnExtraGame(BOTH).session;
  shared.jumpTo(2);
  playDuel(shared);
  assert.deepEqual(shared.snapshot().starOwners, [0, 1]);
  const missed = sessionWithAnExtraGame(NONE).session;
  missed.jumpTo(2);
  playDuel(missed);
  assert.deepEqual(missed.snapshot().starOwners, []);
  assert.deepEqual(missed.snapshot().beatResults, [undefined, NONE, undefined]);
});

test("an extra game dropped for time is never made and leaves no result or star", () => {
  const dropExtraGames = (index) => (stepsWithAnExtraGame[index].optional ? index + 1 : index);
  const { session, made } = sessionWithAnExtraGame(0, dropExtraGames);
  session.jumpTo(1);
  playDuel(session);
  session.advance();
  assert.equal(session.snapshot().stepIndex, 3);
  assert.ok(!made.includes(extraGame));
  assert.deepEqual(session.snapshot().beatResults, [0, undefined, undefined]);
  assert.deepEqual(session.snapshot().starOwners, [0]);
});

test("an extra game can be awarded by hand, replayed and skipped like any duel", () => {
  const { session } = sessionWithAnExtraGame(null);
  session.jumpTo(2);
  session.awardByHand(0);
  assert.equal(session.snapshot().result, 0);
  session.replay();
  assert.deepEqual([session.snapshot().phase, session.snapshot().result], ["howTo", undefined]);
  session.skip();
  assert.equal(session.snapshot().stepIndex, 3);
  assert.deepEqual(session.snapshot().beatResults, [undefined, undefined, undefined]);
});
