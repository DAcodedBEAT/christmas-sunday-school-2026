import assert from "node:assert/strict";
import { test } from "node:test";
import { createSteer } from "../../src/games/steer.js";
import { BOTH } from "../../src/scoring.js";

const FRAME = 1 / 60;
const STAGE_CENTER = 800;
const TRAVELLER_SPEED = 700;
const idle = { pressed: false, x: 0, energy: 0 };

function seededRandom() {
  let seed = 7;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

function createGame() {
  return createSteer({ random: seededRandom() });
}

function follower(game) {
  let position = STAGE_CENTER;
  return () => {
    const x = Math.max(-1, Math.min(1, (game.starX() - position) / 50));
    position += x * TRAVELLER_SPEED * FRAME;
    return { pressed: false, x, energy: 0 };
  };
}

function play(game, inputsPerFrame, seconds) {
  for (let elapsed = 0; elapsed < seconds && game.winner() === null; elapsed += FRAME) {
    game.update(inputsPerFrame(), FRAME);
  }
  return game.winner();
}

test("the player who follows the star beats one who never moves", () => {
  const game = createGame();
  const follow = follower(game);
  assert.equal(
    play(game, () => [idle, follow()], 30),
    1,
  );
});

test("two players doing the same thing tie", () => {
  assert.equal(
    play(createGame(), () => [idle, idle], 30),
    BOTH,
  );
});

test("there is no result before time is up", () => {
  const game = createGame();
  const follow = follower(game);
  assert.equal(
    play(game, () => [follow(), idle], 19),
    null,
  );
});

test("update does nothing after a result", () => {
  const game = createGame();
  play(game, () => [idle, idle], 30);
  const starAtEnd = game.starX();
  game.update([idle, idle], 1);
  assert.equal(game.starX(), starAtEnd);
  assert.equal(game.winner(), BOTH);
});
