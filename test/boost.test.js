import assert from "node:assert/strict";
import { test } from "node:test";
import { createBoost, totalProgress, trailingPlayer } from "../src/boost.js";
import { createSession } from "../src/session.js";

test("the player with less progress trails", () => {
  assert.equal(trailingPlayer([5, 2]), 1);
  assert.equal(trailingPlayer([1, 2]), 0);
});

test("ties, unknown and non-per-player progress have no trailing player", () => {
  assert.equal(trailingPlayer([3, 3]), null);
  assert.equal(trailingPlayer([3, undefined]), null);
  assert.equal(trailingPlayer([3, NaN]), null);
  assert.equal(trailingPlayer(7), null);
  assert.equal(trailingPlayer(undefined), null);
});

test("a single number is its own total and an array sums", () => {
  assert.equal(totalProgress(4), 4);
  assert.equal(totalProgress([1, 2]), 3);
});

test("only the trailing player's energy is scaled, and never past full", () => {
  const boost = createBoost();
  boost.onCheer([5, 1]);
  const scaled = boost.scale([
    { energy: 0.5, x: 1 },
    { energy: 0.5, x: 1 },
  ]);
  assert.ok(scaled[1].energy > 0.5);
  assert.equal(scaled[0].energy, 0.5);
  assert.equal(scaled[1].x, 1);
  assert.equal(boost.scale([{ energy: 1 }, { energy: 1 }])[1].energy, 1);
});

test("a boost ends, then a cooldown blocks another", () => {
  const boost = createBoost();
  boost.onCheer([5, 1]);
  assert.equal(boost.state().player, 1);
  boost.onCheer([1, 5]);
  assert.equal(boost.state().player, 1);
  boost.tick(10);
  assert.equal(boost.state(), null);
  boost.onCheer([1, 5]);
  assert.equal(boost.state(), null);
  boost.tick(10);
  boost.onCheer([1, 5]);
  assert.equal(boost.state().player, 0);
});

test("a tied cheer gives no boost", () => {
  const boost = createBoost();
  boost.onCheer([2, 2]);
  assert.equal(boost.state(), null);
});

test("in a session the room boost goes to the trailing player only", () => {
  const seen = [];
  const createGame = () => ({
    update: (inputs) => seen.push(inputs.map((input) => input.energy)),
    winner: () => null,
    progress: () => [9, 1],
  });
  const session = createSession({
    steps: [{ kind: "duel", game: {} }],
    createGame,
    notify: () => {},
  });
  session.advance();
  session.advance();
  session.tick(3, []);
  const inputs = [{ energy: 0.4 }, { energy: 0.4 }];
  const loud = { level: 1, saidTheLine: false };
  for (let i = 0; i < 600 && !session.snapshot().boost; i += 1) session.tick(0.1, inputs, loud);
  const snapshot = session.snapshot();
  assert.equal(snapshot.boost.player, 1);
  assert.ok(snapshot.boost.secondsLeft > 0);
  session.tick(0.1, inputs, { level: 0 });
  const [leader, trailer] = seen.at(-1);
  assert.equal(leader, 0.4);
  assert.ok(trailer > 0.4);
});
