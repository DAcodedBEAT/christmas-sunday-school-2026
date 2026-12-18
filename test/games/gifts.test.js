import assert from "node:assert/strict";
import { test } from "node:test";
import { createGifts } from "../../src/games/gifts.js";
import { BOTH, NONE } from "../../src/scoring.js";

const FRAME = 1 / 64;
const SETTLE = 2 * FRAME;
const PICK_UP_SECONDS = 1;
const SEEDS = [1, 2, 3, 4, 5];
const ROAD_LENGTH = 8000;
const STRETCH_COUNT = 3;
const NO_BUMPS = { bumpEvery: 1e9 };
const STEADY_GAIN = 3;
const KEY_DEAD_ZONE = 0.1;
const SLOPPY_DEAD_ZONE = 0.5;
const SLOPPY_LAG_SECONDS = 0.4;
const PRESS_EVERY_SECONDS = 0.25;
const IGNORE_SECONDS = 8;

const idle = { pressed: false, action: false, x: 0, energy: 0 };

function seeded(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

function gifts(settings = {}) {
  return createGifts({ random: seeded(1), ...settings });
}

function pressingNowAndThen(time) {
  return Math.floor(time / PRESS_EVERY_SECONDS) % 2 === 0;
}

function tilting(gain) {
  return (time, lean) => ({
    ...idle,
    pressed: true,
    x: Math.max(-1, Math.min(1, -gain * lean)),
    action: pressingNowAndThen(time),
  });
}

function tapping(deadZone) {
  return (time, lean) => ({
    ...idle,
    pressed: true,
    x: Math.abs(lean) > deadZone ? -Math.sign(lean) : 0,
    action: pressingNowAndThen(time),
  });
}

function lagging(script, lagSeconds) {
  const seen = [];
  return (time, lean) => {
    seen.push(lean);
    const back = Math.max(seen.length - 1 - Math.round(lagSeconds / FRAME), 0);
    return script(time, seen[back]);
  };
}

const steady = tilting(STEADY_GAIN);
const keys = tapping(KEY_DEAD_ZONE);
const still = () => idle;
const steadyLate = waitingFor(IGNORE_SECONDS, steady);
const holdingAction = (time, lean) => ({ ...steadyLate(time, lean), action: true });

function waitingFor(seconds, script) {
  return (time, lean) => (time < seconds ? idle : script(time, lean));
}

function play(game, scripts, { limit = game.longestSeconds + 1, onFrame = () => {} } = {}) {
  let time = 0;
  while (game.winner() === null && time < limit - 1e-9) {
    const leans = game.leans();
    game.update(
      scripts.map((script, player) => script(time, leans[player])),
      FRAME,
    );
    time += FRAME;
    onFrame(game, time);
  }
  return time;
}

function stretchOf(distance) {
  return Math.min(Math.floor((distance * STRETCH_COUNT) / ROAD_LENGTH), STRETCH_COUNT - 1);
}

function dropsByStretch(seed, script) {
  const counts = Array(STRETCH_COUNT).fill(0);
  const game = createGifts({ random: seeded(seed) });
  let before = 0;
  play(game, [script(), still], {
    onFrame: () => {
      const drops = game.drops()[0];
      if (drops > before) counts[stretchOf(game.distances()[0])] += 1;
      before = drops;
    },
  });
  return counts;
}

test("a player who counters the lean reaches the house before one who does nothing", () => {
  SEEDS.forEach((seed) => {
    const game = createGifts({ random: seeded(seed) });
    play(game, [steady, still]);
    assert.equal(game.winner(), 0);
    assert.equal(game.distances()[0], ROAD_LENGTH);
    assert.ok(game.distances()[1] < ROAD_LENGTH / STRETCH_COUNT);
  });
});

test("tapping left and right balances as well as smooth tilt", () => {
  SEEDS.forEach((seed) => {
    const game = createGifts({ random: seeded(seed) });
    play(game, [steady, keys]);
    assert.equal(game.winner(), BOTH);
    assert.deepEqual(game.drops(), [0, 0]);
  });
});

test("ignoring the lean drops a gift, and a drop costs time", () => {
  const game = gifts();
  play(game, [still, steady]);
  assert.ok(game.drops()[0] >= 1);
  const clean = play(gifts(), [steady, still]);
  const dropped = gifts();
  const late = play(dropped, [waitingFor(IGNORE_SECONDS, steady), still]);
  assert.equal(dropped.drops()[0], 1);
  assert.ok(late >= clean + PICK_UP_SECONDS, `${late} vs ${clean}`);
});

test("a gift is only picked up by a fresh press of the action button", () => {
  const game = gifts({ seconds: 20 });
  play(game, [holdingAction, steadyLate]);
  const [held, pressed] = game.distances();
  assert.equal(game.drops()[0], 1);
  assert.ok(pressed > held, `${pressed} vs ${held}`);
  assert.equal(game.winner(), 1);
});

test("both players meet the same bumps and the same wind", () => {
  SEEDS.forEach((seed) => {
    const game = createGifts({ random: seeded(seed) });
    play(game, [steady, steady], {
      onFrame: () => {
        const [gold, blue] = game.leans();
        assert.equal(gold, blue);
      },
    });
    const forward = createGifts({ random: seeded(seed) });
    play(forward, [still, steady]);
    const swapped = createGifts({ random: seeded(seed) });
    play(swapped, [steady, still]);
    assert.deepEqual(swapped.distances(), [...forward.distances()].reverse());
  });
});

test("the wind rises in the hills and not on the plain", () => {
  const game = gifts(NO_BUMPS);
  let firstDropAt = null;
  play(game, [still, still], {
    onFrame: () => {
      if (firstDropAt === null && game.drops()[0] > 0) firstDropAt = game.distances()[0];
    },
  });
  assert.equal(game.drops()[1], game.drops()[0]);
  assert.ok(firstDropAt >= ROAD_LENGTH / STRETCH_COUNT, String(firstDropAt));
});

test("later stretches are harder for a slow, sloppy player", () => {
  const sloppy = () => lagging(tapping(SLOPPY_DEAD_ZONE), SLOPPY_LAG_SECONDS);
  const totals = Array(STRETCH_COUNT).fill(0);
  SEEDS.forEach((seed) => {
    dropsByStretch(seed, sloppy).forEach((count, stretch) => {
      totals[stretch] += count;
    });
  });
  assert.ok(totals[0] < totals[1] && totals[1] < totals[2], totals.join(", "));
});

test("the catch-up helps the player behind close the gap", () => {
  const game = gifts();
  let gapAfterPickUp = null;
  play(game, [steady, waitingFor(IGNORE_SECONDS, steady)], {
    onFrame: (_, time) => {
      const [gold, blue] = game.distances();
      if (gapAfterPickUp === null && time > IGNORE_SECONDS + 4) gapAfterPickUp = gold - blue;
    },
  });
  const [gold, blue] = game.distances();
  assert.equal(game.winner(), 0);
  assert.ok(gold - blue < gapAfterPickUp / 2, `${gold - blue} vs ${gapAfterPickUp}`);
});

test("the catch-up never lets a player win by doing less", () => {
  SEEDS.forEach((seed) => {
    const idler = createGifts({ random: seeded(seed), seconds: 30 });
    play(idler, [steady, still]);
    assert.equal(idler.winner(), 0);
    const sloppier = createGifts({ random: seeded(seed) });
    play(sloppier, [keys, lagging(tapping(SLOPPY_DEAD_ZONE), SLOPPY_LAG_SECONDS)]);
    assert.equal(sloppier.winner(), 0);
  });
});

test("when time runs out the player further along wins", () => {
  const game = gifts({ seconds: 20 });
  play(game, [waitingFor(IGNORE_SECONDS, steady), steady]);
  assert.equal(game.winner(), 1);
  assert.ok(game.distances()[1] < ROAD_LENGTH);
});

test("level players when time runs out share the win", () => {
  const game = gifts({ seconds: 20 });
  play(game, [steady, keys]);
  assert.equal(game.winner(), BOTH);
});

test("nobody tending their camel is no winner", () => {
  const game = gifts({ seconds: 20 });
  play(game, [still, still]);
  assert.equal(game.winner(), NONE);
});

test("update does nothing after a result", () => {
  const game = gifts({ seconds: 20 });
  play(game, [steady, still]);
  const result = game.winner();
  const distances = game.distances();
  play(game, [still, steady], { limit: 30 });
  assert.equal(game.winner(), result);
  assert.deepEqual(game.distances(), distances);
});

test("a run with no input never exceeds its longest time", () => {
  [{}, { seconds: 30 }].forEach((settings) => {
    const game = gifts(settings);
    let elapsed = 0;
    while (elapsed < game.longestSeconds - SETTLE) {
      game.update([idle, idle], FRAME);
      elapsed += FRAME;
    }
    assert.equal(game.winner(), null);
    game.update([idle, idle], FRAME);
    game.update([idle, idle], FRAME);
    assert.equal(game.winner(), NONE);
  });
  assert.equal(createGifts().longestSeconds, 55);
  assert.equal(createGifts({ seconds: 30 }).longestSeconds, 30);
});
