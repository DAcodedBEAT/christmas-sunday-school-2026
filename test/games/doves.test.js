import assert from "node:assert/strict";
import { test } from "node:test";
import { createDoves } from "../../src/games/doves.js";
import { BOTH, NONE } from "../../src/scoring.js";

const FRAME = 1 / 64;
const LOCK_SECONDS = 0.9;
const SHORTEST_DWELL_SECONDS = 1.1;
const TAP_AGAIN_AFTER_SECONDS = 1;
const HARDEST_PACE = { startInterval: 2.6, endInterval: 1.1 };
const SEEDS = [1, 2, 3, 4, 5];

const PERFECT_SCORE = 14;
const GOLDEN_SCORE_ALONE = 3;

const idle = { pressed: false, action: false, swing: false, x: 0, energy: 0 };
const down = { ...idle, pressed: true, action: true, swing: true };
const wave = { ...idle, swing: true };

function seeded(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

function step(game, inputs) {
  game.update(inputs, FRAME);
}

function runUntil(game, isReady, inputs = [idle, idle]) {
  let frames = 0;
  while (!isReady(game) && game.winner() === null) {
    step(game, inputs);
    frames += 1;
  }
  return frames * FRAME;
}

function waitFor(game, kind) {
  runUntil(game, (current) => current.inGateway() !== kind);
  runUntil(game, (current) => current.inGateway() === kind);
}

function tap(game, inputs) {
  step(game, inputs);
  step(game, [idle, idle]);
}

function onTheRightFamily(now, previous) {
  return now === "family" && previous !== "family" ? down : idle;
}

function onEveryArrival(now, previous) {
  return now !== null && now !== previous ? down : idle;
}

function play(game, choosers) {
  let previous = null;
  let time = 0;
  while (game.winner() === null) {
    const now = game.inGateway();
    game.update(
      choosers.map((choose) => choose(now, previous)),
      FRAME,
    );
    previous = now;
    time += FRAME;
  }
  return time;
}

function never() {
  return idle;
}

function arrivals(game) {
  const times = [];
  let previous = null;
  let time = 0;
  while (game.winner() === null) {
    step(game, [idle, idle]);
    time += FRAME;
    const now = game.inGateway();
    if (now !== null && now !== previous) times.push({ time, kind: now });
    previous = now;
  }
  return times;
}

test("a press on the right family scores for the first presser only", () => {
  const game = createDoves({ random: seeded(1) });
  waitFor(game, "family");
  tap(game, [down, idle]);
  step(game, [idle, down]);
  assert.deepEqual(game.scores(), [1, 0]);
});

test("presses on the same frame both score", () => {
  const game = createDoves({ random: seeded(2) });
  waitFor(game, "family");
  tap(game, [down, down]);
  assert.deepEqual(game.scores(), [1, 1]);
});

test("a press on a decoy costs a point, never below zero", () => {
  const game = createDoves({ random: seeded(3) });
  waitFor(game, "family");
  tap(game, [down, idle]);
  runUntil(game, (current) => !["family", null].includes(current.inGateway()));
  tap(game, [down, down]);
  assert.deepEqual(game.scores(), [0, 0]);
});

test("a press on an empty gate locks the player out, so the family then scores nothing", () => {
  const firstFamily = arrivals(createDoves({ random: seeded(4) })).find(
    ({ kind }) => kind === "family",
  );
  const game = createDoves({ random: seeded(4) });
  runUntil(game, (current) => current.inGateway() === null);
  const emptyGateAt = firstFamily.time - LOCK_SECONDS / 2;
  let time = 0;
  while (time < emptyGateAt) {
    step(game, [idle, idle]);
    time += FRAME;
  }
  assert.equal(game.inGateway(), null);
  tap(game, [down, idle]);
  waitFor(game, "family");
  tap(game, [down, idle]);
  step(game, [idle, down]);
  assert.deepEqual(game.scores(), [0, 1]);
});

test("every group stands in the gateway long enough for a child to react", () => {
  SEEDS.forEach((seed) => {
    [{}, HARDEST_PACE].forEach((settings) => {
      const game = createDoves({ random: seeded(seed), ...settings });
      let since = 0;
      let previous = null;
      while (game.winner() === null) {
        step(game, [idle, idle]);
        const now = game.inGateway();
        if (now !== previous && previous !== null) {
          assert.ok(since >= SHORTEST_DWELL_SECONDS - FRAME, `${since}s`);
        }
        since = now === previous ? since + FRAME : FRAME;
        previous = now;
      }
    });
  });
});

test("a wrong press locks a player out for less time than a family stays", () => {
  const firstFamily = arrivals(createDoves({ random: seeded(4) })).find(
    ({ kind }) => kind === "family",
  );
  const game = createDoves({ random: seeded(4) });
  const missAt = firstFamily.time - SHORTEST_DWELL_SECONDS / 2;
  let time = 0;
  while (time < missAt) {
    step(game, [idle, idle]);
    time += FRAME;
  }
  tap(game, [down, idle]);
  runUntil(game, () => (time += FRAME) >= missAt + TAP_AGAIN_AFTER_SECONDS);
  assert.equal(game.inGateway(), "family");
  tap(game, [down, idle]);
  assert.deepEqual(game.scores(), [1, 0]);
});

test("a button held from before does not count", () => {
  const game = createDoves({ random: seeded(1) });
  const held = { ...down, swing: false };
  runUntil(game, (current) => current.inGateway() === "family", [held, idle]);
  step(game, [held, idle]);
  assert.deepEqual(game.scores(), [0, 0]);
  step(game, [idle, idle]);
  step(game, [down, idle]);
  assert.deepEqual(game.scores(), [1, 0]);
});

test("the right family comes through exactly as many times as asked", () => {
  SEEDS.forEach((seed) => {
    [6, 4, 9].forEach((families) => {
      const game = createDoves({ families, random: seeded(seed) });
      const seen = arrivals(game).filter(({ kind }) => kind === "family");
      assert.equal(seen.length, families, `seed ${seed}, ${families} families`);
    });
  });
});

test("the groups come faster as the game goes on", () => {
  SEEDS.forEach((seed) => {
    const times = arrivals(createDoves({ random: seeded(seed) })).map(({ time }) => time);
    const gaps = times.slice(1).map((time, index) => time - times[index]);
    const third = Math.floor(gaps.length / 3);
    const average = (list) => list.reduce((total, gap) => total + gap, 0) / list.length;
    const early = average(gaps.slice(0, third));
    const late = average(gaps.slice(-third));
    assert.ok(late < 0.6 * early, `${early} then ${late}`);
  });
});

test("early groups are easy to tell apart and near misses come later", () => {
  SEEDS.forEach((seed) => {
    const seen = arrivals(createDoves({ random: seeded(seed) }));
    const nearMiss = ({ kind }) => kind === "oneDove" || kind === "noBaby";
    assert.ok(!seen.slice(0, 4).some(nearMiss));
    assert.ok(seen.slice(-6).some(nearMiss));
  });
});

test("a perfect player beats one who presses on everything", () => {
  SEEDS.forEach((seed) => {
    const game = createDoves({ random: seeded(seed) });
    play(game, [onEveryArrival, onTheRightFamily]);
    const [eager, perfect] = game.scores();
    assert.equal(perfect, PERFECT_SCORE);
    assert.ok(eager < perfect, `${eager} vs ${perfect}`);
    assert.equal(game.winner(), 1);
  });
});

test("equal scores are a shared win and no scores are no winner", () => {
  const shared = createDoves({ random: seeded(2) });
  play(shared, [onTheRightFamily, onTheRightFamily]);
  assert.deepEqual(shared.scores(), [PERFECT_SCORE, PERFECT_SCORE]);
  assert.equal(shared.winner(), BOTH);
  const empty = createDoves({ random: seeded(2) });
  play(empty, [never, never]);
  assert.equal(empty.winner(), NONE);
});

test("update does nothing after a result", () => {
  const game = createDoves({ seconds: 20, random: seeded(1) });
  play(game, [onTheRightFamily, never]);
  const result = game.winner();
  const scores = game.scores();
  for (let frame = 0; frame < 600; frame += 1) tap(game, [down, down]);
  assert.equal(game.winner(), result);
  assert.deepEqual(game.scores(), scores);
});

test("a game with no input ends by its longest time", () => {
  [{}, { seconds: 30 }, { families: 3, startInterval: 5, endInterval: 2 }].forEach((settings) => {
    const game = createDoves({ random: seeded(1), ...settings });
    const ran = play(game, [never, never]);
    assert.ok(ran <= game.longestSeconds + FRAME, `${ran} > ${game.longestSeconds}`);
  });
  const perfect = createDoves({ random: seeded(3) });
  const ran = play(perfect, [onTheRightFamily, never]);
  assert.ok(ran <= perfect.longestSeconds + FRAME, `${ran} > ${perfect.longestSeconds}`);
  assert.ok(createDoves().longestSeconds >= 45 && createDoves().longestSeconds <= 60);
});

function welcomeEveryFamily(game, upTo) {
  let welcomed = 0;
  let previous = null;
  while (game.winner() === null && welcomed < upTo) {
    const now = game.inGateway();
    const arrived = now === "family" && previous !== "family";
    game.update([arrived ? wave : idle, idle], FRAME);
    welcomed += arrived ? 1 : 0;
    previous = now;
  }
}

test("a flick alone is a wave, and Joy-Con and key players are judged the same", () => {
  const game = createDoves({ random: seeded(1) });
  waitFor(game, "family");
  step(game, [wave, idle]);
  assert.deepEqual(game.scores(), [1, 0]);
});

test("welcoming families in a row builds a streak that adds bonus points", () => {
  const game = createDoves({ random: seeded(1) });
  welcomeEveryFamily(game, 3);
  assert.deepEqual(game.streaks(), [3, 0]);
  assert.deepEqual(game.scores(), [4, 0]);
});

test("a wrong press ends the streak and costs one point", () => {
  const game = createDoves({ random: seeded(1) });
  welcomeEveryFamily(game, 2);
  runUntil(game, (current) => !["family", null].includes(current.inGateway()));
  tap(game, [down, idle]);
  assert.deepEqual(game.streaks(), [0, 0]);
  assert.deepEqual(game.scores(), [1, 0]);
});

test("the golden family is worth more and comes late", () => {
  const game = createDoves({ random: seeded(1) });
  let goldenAt = 0;
  let families = 0;
  let previous = null;
  while (game.winner() === null) {
    step(game, [idle, idle]);
    const now = game.inGateway();
    if (now === "family" && previous !== "family") families += 1;
    if (game.goldenInGateway()) goldenAt = families;
    previous = now;
  }
  assert.equal(goldenAt, 5);
  const alone = createDoves({ random: seeded(1) });
  runUntil(alone, (current) => current.goldenInGateway());
  tap(alone, [wave, idle]);
  assert.ok(alone.scores()[0] >= GOLDEN_SCORE_ALONE);
});

test("a player far behind gets a comeback point on a welcome", () => {
  const game = createDoves({ random: seeded(1) });
  welcomeEveryFamily(game, 3);
  waitFor(game, "family");
  step(game, [idle, wave]);
  assert.deepEqual(game.scores(), [4, 2]);
});

test("a welcome shows the points it earned until the family moves on", () => {
  const game = createDoves({ random: seeded(1) });
  waitFor(game, "family");
  tap(game, [down, idle]);
  assert.deepEqual(game.justEarned(), [1, 0]);
  runUntil(game, (current) => current.inGateway() !== "family");
  step(game, [idle, idle]);
  assert.deepEqual(game.justEarned(), [0, 0]);
});
