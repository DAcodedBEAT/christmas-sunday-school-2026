import assert from "node:assert/strict";
import { test } from "node:test";
import { createRoad } from "../../src/games/road.js";
import { BOTH, NONE } from "../../src/scoring.js";

const FRAME = 1 / 64;
const SETTLE = 2 * FRAME;
const STUMBLE_SECONDS = 1;
const STEADY = 0.3;
const NO_OBSTACLES = { obstacleSpacing: 1e9 };
const SPREAD = [0.2, 0.7, 0.5, 0.9, 0.1, 0.4];
const STEADY_SPEED = 150;
const LATE_START_SECONDS = 6;
const MOST_CATCH_UP = 0.3;
const JUMP_LEAD = 60;
const WEAK = 0.08;

const idle = { pressed: false, action: false, swing: false, x: 0, energy: 0 };

function cycling(values) {
  let next = 0;
  return () => values[next++ % values.length];
}

function road(settings = {}) {
  return createRoad({ random: cycling(SPREAD), ...settings });
}

function still() {
  return idle;
}

function walk(energy = STEADY) {
  return () => ({ ...idle, pressed: true, energy });
}

function walkAndKeepJumping(energy = STEADY) {
  return (frame) => ({ ...idle, pressed: true, energy, swing: frame % 2 === 0 });
}

function walkHoldingAction(energy = STEADY) {
  return () => ({ ...idle, pressed: true, energy, action: true });
}

function walkJumpingInTime(game, energy = STEADY) {
  return () => {
    const swing = game.obstacleGaps()[0] < JUMP_LEAD;
    return { ...idle, pressed: true, energy, swing };
  };
}

function startingAfter(seconds, script) {
  return (frame) => (frame * FRAME < seconds ? idle : script(frame));
}

function stoppingAfter(seconds, script) {
  return (frame) => (frame * FRAME < seconds ? script(frame) : idle);
}

function play(game, scripts, limit = game.longestSeconds + 1, onFrame = () => {}) {
  let frame = 0;
  while (game.winner() === null && frame * FRAME < limit) {
    game.update(
      scripts.map((script) => script(frame)),
      FRAME,
    );
    frame += 1;
    onFrame();
  }
  return frame * FRAME;
}

test("a player who walks and jumps beats one who only walks", () => {
  const game = road();
  play(game, [walkJumpingInTime(game), walk()]);
  assert.equal(game.winner(), 0);
});

test("steady tapping on a clear road reaches Bethlehem in about 40 to 50 seconds", () => {
  const game = road(NO_OBSTACLES);
  const arrival = play(game, [walk(), still]);
  assert.equal(game.winner(), 0);
  assert.ok(arrival >= 40 && arrival <= 50, String(arrival));
});

test("jumping again needs a landing and a short rest, so jumping nonstop meets obstacles", () => {
  const clearRoad = play(road(NO_OBSTACLES), [walk(), still]);
  const nonstop = play(road(), [walkAndKeepJumping(), still]);
  assert.ok(nonstop >= clearRoad + STUMBLE_SECONDS, `${nonstop} vs ${clearRoad}`);
});

test("a player who never moves gets nowhere", () => {
  const game = road();
  play(game, [still, walk()]);
  assert.equal(game.winner(), 1);
  const jumpingOnTheSpot = road();
  play(jumpingOnTheSpot, [walkAndKeepJumping(0), still]);
  assert.equal(jumpingOnTheSpot.winner(), NONE);
});

test("hitting an obstacle costs time", () => {
  const withObstacles = play(road(), [walk(), still]);
  const clearRoad = play(road(NO_OBSTACLES), [walk(), still]);
  assert.ok(withObstacles >= clearRoad + STUMBLE_SECONDS, `${withObstacles} vs ${clearRoad}`);
});

test("a held action button does not jump, only a fresh swing does", () => {
  const game = road();
  play(game, [walkHoldingAction(), walk()]);
  assert.equal(game.winner(), BOTH);
});

test("both players meet the same obstacles", () => {
  const goldAlone = road();
  const blueAlone = road();
  const goldTime = play(goldAlone, [walk(), still]);
  const blueTime = play(blueAlone, [still, walk()]);
  assert.equal(goldAlone.winner(), 0);
  assert.equal(blueAlone.winner(), 1);
  assert.equal(goldTime, blueTime);
  const together = road();
  play(together, [walk(), walk()]);
  assert.equal(together.winner(), BOTH);
});

test("the catch-up bonus closes a large gap for the player behind", () => {
  const game = road({ ...NO_OBSTACLES, seconds: 30 });
  play(game, [walk(), startingAfter(LATE_START_SECONDS, walk())]);
  const [leader, trailer] = game.distances();
  assert.ok(leader - trailer < LATE_START_SECONDS * STEADY_SPEED, `${leader} vs ${trailer}`);
});

test("the catch-up bonus is modest and closes a small gap", () => {
  const small = road({ ...NO_OBSTACLES, seconds: 20 });
  play(small, [walk(), startingAfter(0.5, walk())]);
  const [ahead, behind] = small.distances();
  assert.ok(ahead - behind < (0.5 * STEADY_SPEED) / 4, `${ahead} vs ${behind}`);
  const large = road({ ...NO_OBSTACLES, seconds: 20 });
  play(large, [walk(), startingAfter(10, walk())]);
  const [leader, trailer] = large.distances();
  assert.ok(
    trailer <= (20 - 10) * STEADY_SPEED * (1 + MOST_CATCH_UP) + 1,
    `${leader} vs ${trailer}`,
  );
});

test("the catch-up bonus never lets a player win by doing less", () => {
  const slower = road(NO_OBSTACLES);
  play(slower, [walk(), walk(WEAK)]);
  assert.equal(slower.winner(), 0);
  const idler = road({ seconds: 30 });
  play(idler, [stoppingAfter(2, walk()), still]);
  assert.equal(idler.winner(), 0);
});

test("when time runs out the player further along wins", () => {
  const game = road({ seconds: 10 });
  play(game, [walk(WEAK), walk()]);
  assert.equal(game.winner(), 1);
});

test("a near tie when time runs out is shared", () => {
  const game = road({ seconds: 10 });
  play(game, [walk(), startingAfter(FRAME, walk())]);
  assert.equal(game.winner(), BOTH);
});

test("nobody moving is no winner", () => {
  const game = road({ seconds: 10 });
  play(game, [still, still]);
  assert.equal(game.winner(), NONE);
});

test("update does nothing after a result", () => {
  const game = road({ seconds: 10 });
  play(game, [walk(), still]);
  assert.equal(game.winner(), 0);
  play(game, [still, walk(1)], 60);
  assert.equal(game.winner(), 0);
});

test("a run with no input never exceeds its longest time", () => {
  [{}, { seconds: 30 }].forEach((settings) => {
    const game = road(settings);
    const clock = { now: 0 };
    while (clock.now < game.longestSeconds - SETTLE) {
      game.update([idle, idle], FRAME);
      clock.now += FRAME;
    }
    assert.equal(game.winner(), null);
    game.update([idle, idle], FRAME);
    game.update([idle, idle], FRAME);
    assert.equal(game.winner(), NONE);
  });
});

test("a longer road takes longer to walk", () => {
  const standard = play(road(NO_OBSTACLES), [walk(), still]);
  const longer = play(road({ ...NO_OBSTACLES, roadLength: 8000, seconds: 70 }), [walk(), still]);
  assert.ok(longer > standard);
});

test("three clean jumps in a row give a speed boost", () => {
  const game = road({ obstacleSpacing: 300 });
  let boosted = false;
  play(game, [walkJumpingInTime(game), still], 30, () => {
    boosted ||= game.boosts()[0] > 0;
  });
  assert.ok(boosted);
});

test("boosted jumpers beat steady walkers over the same road", () => {
  const game = road({ obstacleSpacing: 300 });
  play(game, [walkJumpingInTime(game), walk()]);
  assert.equal(game.winner(), 0);
});

test("a stumble loses the boost", () => {
  const game = road({ obstacleSpacing: 300 });
  let wasBoosting = false;
  play(game, [walkJumpingInTime(game), still], 30, () => {
    wasBoosting ||= game.boosts()[0] > 0;
  });
  const clumsy = road({ obstacleSpacing: 300 });
  play(clumsy, [walk(), still], 30);
  assert.ok(wasBoosting);
  assert.equal(clumsy.boosts()[0], 0);
});

test("a player far behind gets back up from a stumble sooner than the leader", () => {
  const game = road();
  const longestStumbles = [0, 0];
  play(game, [walk(), walk(WEAK)], 30, () => {
    game.stumbles().forEach((left, player) => {
      longestStumbles[player] = Math.max(longestStumbles[player], left);
    });
  });
  assert.ok(longestStumbles[0] > 0.5, `leader ${longestStumbles[0]}`);
  assert.ok(longestStumbles[1] > 0.1 && longestStumbles[1] < 0.3, `behind ${longestStumbles[1]}`);
});

test("a gentle shake runs as fast as a hard one, so only a weak shake is slower", () => {
  const gentle = play(road(NO_OBSTACLES), [walk(0.2), still]);
  const hard = play(road(NO_OBSTACLES), [walk(1), still]);
  const weak = play(road(NO_OBSTACLES), [walk(WEAK), still]);
  assert.equal(gentle, hard);
  assert.ok(weak > hard);
});

test("two players who cross the line in the same frame are separated by who stepped further", () => {
  const game = road({ ...NO_OBSTACLES, roadLength: 1 });
  play(game, [walk(WEAK), walk(0.12)]);
  assert.equal(game.winner(), 1);
});

test("progress is one finite number per player and rises only for the player who advances", () => {
  const game = road();
  const before = game.progress();
  play(game, [walk(), still], 3);
  const after = game.progress();
  assert.equal(after.length, 2);
  assert.ok(after.every(Number.isFinite));
  assert.ok(after[0] > before[0]);
  assert.equal(after[1], before[1]);
});
