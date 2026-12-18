import assert from "node:assert/strict";
import { test } from "node:test";
import { createWatch } from "../../src/games/watch.js";
import { createMashMeter } from "../../src/input/mash.js";
import { BOTH, NONE } from "../../src/scoring.js";
import { BIG } from "../../src/games/events.js";

const FRAME = 1 / 64;
const PATROL_PERIOD = 6;
const PATROL_TURNS = [1.5, 4.5];
const SEEDS = [1, 2, 3, 4, 5];

const idle = { pressed: false, action: false, swing: false, x: 0, energy: 0 };
const pressing = { ...idle, pressed: true, action: true };
const TAPS_PER_SECOND = 8;
const LONGEST_LIGHT_SECONDS = 3;
const steadyTilt = { ...idle, x: 0.1, energy: 0.05 };

function seeded(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

function patrolling(time) {
  const along = time % PATROL_PERIOD;
  const goingRight = along < PATROL_TURNS[0] || along >= PATROL_TURNS[1];
  return { ...idle, pressed: true, x: goingRight ? 1 : -1 };
}

function stillInLight(chooser) {
  return (time, game) => (game.lightShining() ? idle : chooser(time, game));
}

const keeper = stillInLight(patrolling);
const stand = () => idle;

function play(game, choosers, duration = Infinity) {
  let time = 0;
  while (game.winner() === null && time < duration - 1e-9) {
    game.update(
      choosers.map((choose) => choose(time, game)),
      FRAME,
    );
    time += FRAME;
  }
  return time;
}

function always(input) {
  return () => input;
}

function shaking(time) {
  return { ...idle, energy: Math.round(time / FRAME) % 2 === 0 ? 0.6 : 0.8 };
}

function tappingUntilTheLight() {
  const meter = createMashMeter();
  return (time, game) => {
    const tapTime =
      Math.floor(time * TAPS_PER_SECOND) !== Math.floor((time - FRAME) * TAPS_PER_SECOND);
    const tapping = tapTime && !game.lightShining();
    if (tapping) meter.tap();
    return { ...idle, pressed: tapping, action: tapping, energy: meter.read(FRAME) };
  };
}

const FLICK_RANGE = 230;
const FLICK_GAP_SECONDS = 0.5;
const HOME_SPOT = 800;
const TILT = 0.7;

function towardNearestStray(game, player) {
  const me = game.shepherdsAt()[player];
  const strays = game.strayingAt()[player];
  if (strays.length === 0) return { me, distance: null };
  const target = strays.reduce((best, x) => (Math.abs(x - me) < Math.abs(best - me) ? x : best));
  return { me, distance: target - me };
}

function crookKeeper(player, { flicks = true } = {}) {
  let lastFlick = -Infinity;
  return (time, game) => {
    if (game.lightShining()) return idle;
    const { me, distance } = towardNearestStray(game, player);
    if (distance === null) return { ...idle, x: Math.sign(HOME_SPOT - me) * 0.3 };
    const inRange = Math.abs(distance) <= FLICK_RANGE;
    const flick = flicks && inRange && time - lastFlick > FLICK_GAP_SECONDS;
    if (flick) lastFlick = time;
    return { ...idle, x: Math.sign(distance) * TILT, swing: flick };
  };
}

function jiggling(time) {
  return { ...idle, pressed: true, x: Math.round(time / FRAME) % 2 === 0 ? 1 : -1 };
}

test("a player who tends the flock ends with more sheep than one who does nothing", () => {
  SEEDS.forEach((seed) => {
    const game = createWatch({ random: seeded(seed) });
    play(game, [keeper, stand]);
    const [tended, untended] = game.safeSheep();
    assert.ok(tended > untended, `${tended} vs ${untended}`);
    assert.equal(game.winner(), 0);
  });
});

test("an untended sheep is lost at the edge and stays lost", () => {
  const game = createWatch({ flockSize: 1, strayEvery: 100, random: seeded(3) });
  play(game, [stand, stand], 20);
  assert.deepEqual(game.safeSheep(), [0, 0]);
  play(game, [keeper, stand]);
  assert.deepEqual(game.safeSheep(), [0, 0]);
  assert.equal(game.winner(), NONE);
});

test("moving, pressing or shaking in the light costs exactly one sheep per light", () => {
  [always(pressing), shaking].forEach((chooser) => {
    const game = createWatch({ strayEvery: 100, lights: 3, random: seeded(2) });
    play(game, [chooser, stand]);
    const [moved, still] = game.safeSheep();
    assert.equal(still - moved, 3);
  });
});

test("key presses that stopped before the light are not counted as moving", () => {
  const game = createWatch({ strayEvery: 100, lights: 3, random: seeded(2) });
  play(game, [tappingUntilTheLight(), stand]);
  const [tapped, still] = game.safeSheep();
  assert.equal(tapped, still);
});

test("steering back and forth in the light costs one sheep per light", () => {
  const game = createWatch({ strayEvery: 100, lights: 2, random: seeded(4) });
  play(game, [jiggling, stand]);
  const [moved, still] = game.safeSheep();
  assert.equal(still - moved, 2);
});

test("staying still in the light costs nothing, and steady tilt in the dead zone is still", () => {
  const game = createWatch({ strayEvery: 100, random: seeded(2) });
  play(game, [always(steadyTilt), stand]);
  const [tilted, still] = game.safeSheep();
  assert.equal(tilted, still);
  assert.ok(still >= 7);
});

test("no light lasts longer than a late stray takes to reach the edge", () => {
  SEEDS.forEach((seed) => {
    const game = createWatch({ random: seeded(seed) });
    let shining = 0;
    let longest = 0;
    while (game.winner() === null) {
      game.update([idle, idle], FRAME);
      shining = game.lightShining() ? shining + FRAME : 0;
      longest = Math.max(longest, shining);
    }
    assert.ok(longest <= LONGEST_LIGHT_SECONDS + FRAME, String(longest));
  });
});

test("both players get the same straying and the same lights", () => {
  SEEDS.forEach((seed) => {
    const forward = createWatch({ random: seeded(seed) });
    play(forward, [keeper, stand]);
    const swapped = createWatch({ random: seeded(seed) });
    play(swapped, [stand, keeper]);
    assert.deepEqual(swapped.safeSheep(), [...forward.safeSheep()].reverse());
  });
});

test("sheep stray more often as the game goes on", () => {
  const game = createWatch({ flockSize: 200, random: seeded(1) });
  play(game, [stand, stand], 15);
  const earlyStrays = 200 - game.safeSheep()[0];
  play(game, [stand, stand], 15);
  const before = game.safeSheep()[0];
  play(game, [stand, stand], 15);
  const lateStrays = before - game.safeSheep()[0];
  assert.ok(lateStrays > 2 * earlyStrays, `${earlyStrays} then ${lateStrays}`);
});

test("equal safe flocks are a shared win", () => {
  const game = createWatch({ seconds: 30, random: seeded(5) });
  play(game, [keeper, keeper]);
  assert.ok(game.safeSheep()[0] > 0);
  assert.equal(game.winner(), BOTH);
});

test("empty folds on both sides are no winner", () => {
  const game = createWatch({ random: seeded(5) });
  play(game, [stand, stand]);
  assert.deepEqual(game.safeSheep(), [0, 0]);
  assert.equal(game.winner(), NONE);
});

test("the larger safe flock wins", () => {
  const game = createWatch({ random: seeded(1) });
  play(game, [stand, keeper]);
  assert.equal(game.winner(), 1);
});

test("update does nothing after a result", () => {
  const game = createWatch({ seconds: 20, random: seeded(1) });
  play(game, [keeper, stand]);
  const result = game.winner();
  const counts = game.safeSheep();
  for (let frame = 0; frame < 600; frame += 1) game.update([pressing, jiggling(0)], FRAME);
  assert.equal(game.winner(), result);
  assert.deepEqual(game.safeSheep(), counts);
});

test("a game with no input never runs past its longest time", () => {
  [{}, { seconds: 30 }].forEach((settings) => {
    const game = createWatch({ random: seeded(1), ...settings });
    const ran = play(game, [stand, stand]);
    assert.ok(game.winner() !== null);
    assert.ok(ran <= game.longestSeconds + FRAME, `${ran} > ${game.longestSeconds}`);
  });
  assert.equal(createWatch().longestSeconds, 50);
  assert.equal(createWatch({ seconds: 30 }).longestSeconds, 30);
});

test("a flick hooks a sheep from farther away than walking up to it", () => {
  SEEDS.forEach((seed) => {
    const hooked = createWatch({ random: seeded(seed) });
    play(hooked, [crookKeeper(0), stand]);
    const walked = createWatch({ random: seeded(seed) });
    play(walked, [crookKeeper(0, { flicks: false }), stand]);
    assert.ok(hooked.safeSheep()[0] > walked.safeSheep()[0], `seed ${seed}`);
  });
});

test("a flick with nothing straying costs nothing", () => {
  const game = createWatch({ strayEvery: 100, lights: 0, random: seeded(2) });
  const flick = { ...idle, swing: true };
  play(game, [always(flick), stand], 0.9);
  assert.deepEqual(game.safeSheep(), [8, 8]);
});

test("a flick in the light counts as moving", () => {
  const game = createWatch({ strayEvery: 100, lights: 3, random: seeded(2) });
  const flickInLight = (time, current) =>
    current.lightShining() ? { ...idle, swing: true } : idle;
  play(game, [flickInLight, stand]);
  const [flicked, still] = game.safeSheep();
  assert.equal(still - flicked, 3);
});

test("three hooks in a row make a big cheer", () => {
  const game = createWatch({ lights: 0, random: seeded(1) });
  play(game, [crookKeeper(0), stand]);
  const cheers = game.takeEvents().filter(({ kind, player }) => kind === BIG && player === 0);
  assert.ok(cheers.length > 0);
});

test("every light, not only the first, reminds the players to be still", () => {
  const game = createWatch({ random: seeded(1) });
  let lights = 0;
  let reminded = 0;
  let wasShining = false;
  while (game.winner() === null) {
    game.update([idle, idle], FRAME);
    const shining = game.lightShining();
    if (shining && !wasShining) {
      lights += 1;
      if (game.messages().every((words) => words === "Be still")) reminded += 1;
    }
    wasShining = shining;
  }
  assert.ok(lights >= 2, String(lights));
  assert.equal(reminded, lights);
});

test("a hook that reaches no sheep says too far until the crook is ready again", () => {
  const game = createWatch({ random: () => 0.9 });
  play(game, [always({ ...idle, x: -1 }), always(idle)], 1.5);
  game.update([{ ...idle, swing: true }, idle], FRAME);
  assert.equal(game.messages()[0], "Too far!");
  assert.notEqual(game.messages()[1], "Too far!");
  play(game, [always(idle), always(idle)], 0.6);
  assert.notEqual(game.messages()[0], "Too far!");
});
