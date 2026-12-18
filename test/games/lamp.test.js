import assert from "node:assert/strict";
import { test } from "node:test";
import { createLamp } from "../../src/games/lamp.js";
import { BOTH, NONE } from "../../src/scoring.js";

const FRAME = 1 / 60;
const GOLD = 0;
const BLUE = 1;
const LOOK_AHEAD = 60;
const STEER_GAIN = 1 / 40;
const STEADY_ENERGY = 0.5;
const FLARE_REACH = 430;
const SWAP_SECONDS = 2;
const CRAWL_SHARE = 0.3;
const CYCLE = [0.1, 0.7, 0.4, 0.9, 0.2];

const idle = { pressed: false, action: false, swing: false, x: 0, energy: 0 };
const flare = { ...idle, pressed: true, action: true, swing: true };

function cycling(values) {
  let next = 0;
  return () => values[next++ % values.length];
}

function lampGame(settings = {}) {
  return createLamp({ random: cycling(CYCLE), ...settings });
}

function steering(game) {
  const ahead = game.pathX(game.travelled() + LOOK_AHEAD);
  return Math.max(-1, Math.min(1, (ahead - game.familyX()) * STEER_GAIN));
}

function teamInputs(game, { lampWorks = true, guideWorks = true } = {}) {
  const lamp = { ...idle, energy: lampWorks ? STEADY_ENERGY : 0 };
  const guide = { ...idle, x: guideWorks ? steering(game) : 0 };
  return game.lampCarrier() === GOLD ? [lamp, guide] : [guide, lamp];
}

function play(game, chooseInputs, seconds) {
  for (let elapsed = 0; elapsed < seconds && game.winner() === null; elapsed += FRAME) {
    game.update(chooseInputs(game), FRAME);
  }
}

function hold(game, inputs, seconds) {
  play(game, () => inputs, seconds);
}

test("a team that keeps the lamp lit and follows the path arrives before dawn", () => {
  const game = lampGame();
  play(game, teamInputs, game.longestSeconds);
  assert.equal(game.winner(), BOTH);
});

test("a team whose lamp carrier does nothing is caught by the dawn", () => {
  const game = lampGame();
  play(game, (current) => teamInputs(current, { lampWorks: false }), game.longestSeconds + 1);
  assert.equal(game.winner(), NONE);
});

test("a team whose guide does nothing is caught by the dawn", () => {
  const game = lampGame();
  play(game, (current) => teamInputs(current, { guideWorks: false }), game.longestSeconds + 1);
  assert.equal(game.winner(), NONE);
});

test("the lamp reaches further with more oil and less far as it burns", () => {
  const game = lampGame();
  const full = game.reach();
  hold(game, [idle, idle], 3);
  const burnt = game.reach();
  assert.ok(game.oil() < 1 && burnt < full, `${full} ${burnt}`);
  hold(game, [{ ...idle, energy: 1 }, idle], 1);
  assert.ok(game.reach() > burnt);
  hold(game, [idle, idle], 30);
  assert.equal(game.reach(), 0);
});

test("the family walks on the path and only crawls off it", () => {
  const game = lampGame();
  hold(game, [{ ...idle, energy: 1 }, idle], 0.5);
  const walked = game.travelled();
  hold(
    game,
    [
      { ...idle, energy: 1 },
      { ...idle, x: -1 },
    ],
    2,
  );
  const before = game.travelled();
  hold(
    game,
    [
      { ...idle, energy: 1 },
      { ...idle, x: -1 },
    ],
    0.5,
  );
  const crawled = game.travelled() - before;
  assert.ok(Math.abs(crawled - walked * CRAWL_SHARE) < 1, `${walked} ${crawled}`);
});

test("a flare lights far ahead once per press and then needs to cool down", () => {
  const game = lampGame();
  hold(game, [flare, idle], FRAME);
  assert.equal(game.reach(), FLARE_REACH);
  hold(game, [flare, idle], 2);
  assert.ok(game.reach() < FLARE_REACH);
  hold(game, [idle, idle], FRAME);
  hold(game, [flare, idle], FRAME);
  assert.ok(game.reach() < FLARE_REACH);
  hold(game, [idle, idle], 2);
  hold(game, [flare, idle], FRAME);
  assert.equal(game.reach(), FLARE_REACH);
});

test("a held action button without a swing does not flare", () => {
  const game = lampGame();
  hold(game, [{ ...idle, action: true }, idle], FRAME);
  assert.ok(game.reach() < FLARE_REACH);
});

test("a flare is a big cue and fills the team meter", () => {
  const game = lampGame();
  hold(game, [flare, idle], FRAME);
  assert.ok(game.takeEvents().some(({ kind }) => kind === "big"));
  assert.ok(game.team() > 0);
});

test("walking well together fills the team meter into a burst of speed and light", () => {
  const game = lampGame();
  while (!game.boosted() && game.winner() === null) game.update(teamInputs(game), FRAME);
  assert.ok(game.boosted());
  assert.ok(game.reach() === FLARE_REACH);
  const before = game.travelled();
  hold(
    game,
    [
      { ...idle, energy: 1 },
      { ...idle, x: steering(game) },
    ],
    1,
  );
  assert.ok(game.travelled() - before > 130 * 1.2);
});

test("a team that does nothing never gets the burst", () => {
  const game = lampGame();
  hold(game, [idle, idle], 20);
  assert.equal(game.boosted(), false);
});

test("the swap is celebrated with a big cue and a burst of light", () => {
  const game = lampGame();
  while (game.lampCarrier() === GOLD && game.winner() === null) {
    game.update(teamInputs(game), FRAME);
  }
  assert.ok(game.takeEvents().some(({ kind }) => kind === "big"));
  assert.equal(game.boosted(), true);
});

test("the guide's button does not flare", () => {
  const game = lampGame();
  hold(game, [idle, flare], FRAME);
  assert.ok(game.reach() < FLARE_REACH);
});

test("the jobs swap at halfway and the other inputs then drive the lamp and the steering", () => {
  const game = lampGame();
  assert.equal(game.lampCarrier(), GOLD);
  while (game.lampCarrier() === GOLD && game.winner() === null) {
    game.update(teamInputs(game), FRAME);
  }
  assert.equal(game.lampCarrier(), BLUE);
  assert.ok(game.travelled() >= 5400 / 2);
  const atSwap = game.travelled();
  hold(game, [idle, idle], SWAP_SECONDS);
  assert.equal(game.travelled(), atSwap);
  const oil = game.oil();
  hold(game, [{ ...idle, energy: 1 }, idle], 0.5);
  assert.ok(game.oil() < oil);
  const familyX = game.familyX();
  hold(game, [idle, { ...idle, x: 1, energy: 1 }], 0.5);
  assert.equal(game.familyX(), familyX);
  assert.ok(game.oil() > 0);
  hold(
    game,
    [
      { ...idle, x: 1 },
      { ...idle, energy: 1 },
    ],
    0.2,
  );
  assert.ok(game.familyX() > familyX);
});

test("the same random gives the same path", () => {
  const first = lampGame();
  const second = lampGame();
  const other = createLamp({ random: cycling([0.9, 0.3]) });
  const distances = [0, 500, 1700, 3000, 4800];
  assert.deepEqual(distances.map(first.pathX), distances.map(second.pathX));
  assert.notDeepEqual(distances.map(first.pathX), distances.map(other.pathX));
});

test("dawn arrives exactly when the time runs out", () => {
  const game = lampGame({ seconds: 10 });
  hold(game, [idle, idle], 10 - 2 * FRAME);
  assert.equal(game.winner(), null);
  hold(game, [idle, idle], 3 * FRAME);
  assert.equal(game.winner(), NONE);
});

test("a short path is reached and ends the game with both players winning", () => {
  const game = lampGame({ pathLength: 600 });
  play(game, teamInputs, game.longestSeconds);
  assert.equal(game.winner(), BOTH);
});

test("update does nothing after a result", () => {
  const game = lampGame({ seconds: 5 });
  hold(game, [idle, idle], 6);
  const travelled = game.travelled();
  hold(game, [flare, { ...idle, x: 1, energy: 1 }], 5);
  assert.equal(game.winner(), NONE);
  assert.equal(game.travelled(), travelled);
  assert.equal(game.familyX(), 0);
});

test("a run with no input never lasts longer than its longest time", () => {
  [{}, { seconds: 35 }].forEach((settings) => {
    const game = lampGame(settings);
    hold(game, [idle, idle], game.longestSeconds + FRAME);
    assert.equal(game.winner(), NONE);
  });
});

test("the longest time follows the seconds and includes the swap pause", () => {
  assert.equal(createLamp().longestSeconds, 55 + SWAP_SECONDS);
  assert.equal(createLamp({ seconds: 35 }).longestSeconds, 35 + SWAP_SECONDS);
});
