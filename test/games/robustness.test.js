import assert from "node:assert/strict";
import { test } from "node:test";
import { createGame } from "../../src/games/index.js";
import { pacedGame } from "../../src/pacing.js";
import { BOTH, NONE } from "../../src/scoring.js";
import { beats } from "../../src/story.js";

const FRAME = 1 / 64;
const HUGE_STEP_SECONDS = 1000;
const HUGE_STEPS = 100;
const STILL_STEPS = 600;
const SHORT_RUN_SECONDS = 5;
const PACE_LEVELS = [-2, 2];
const RESULTS = [0, 1, BOTH, NONE];

const idle = { pressed: false, action: false, x: 0, energy: 0 };
const busy = { pressed: true, action: true, x: 1, energy: 0.5 };
const broken = { pressed: true, action: true, x: Number.NaN, energy: Number.NaN };

function seeded(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

function storyGame(game) {
  return { ...game, settings: { ...game.settings, random: seeded(1) } };
}

function flickering(frame) {
  return frame % 3 === 0 ? busy : idle;
}

function runFor(game, seconds, inputsAt) {
  for (let frame = 0; frame * FRAME < seconds && game.winner() === null; frame += 1) {
    game.update(inputsAt(frame), FRAME);
  }
}

function playToTheEnd(game, inputsAt) {
  let seconds = 0;
  for (let frame = 0; game.winner() === null; frame += 1) {
    game.update(inputsAt(frame), FRAME);
    seconds += FRAME;
    if (seconds > game.longestSeconds + 1) break;
  }
  return seconds;
}

const games = beats.flatMap((beat) => [beat.game, beat.extraGame]).filter(Boolean);

for (const game of games) {
  test(`${game.name}: missing players are treated as idle`, () => {
    [[], [busy], undefined].forEach((inputs) => {
      const running = createGame(storyGame(game));
      runFor(running, SHORT_RUN_SECONDS, () => inputs);
      assert.ok(running.winner() === null || RESULTS.includes(running.winner()));
    });
  });

  test(`${game.name}: readings that are not numbers do no harm`, () => {
    const running = createGame(storyGame(game));
    playToTheEnd(running, (frame) => (frame % 2 === 0 ? [broken, broken] : [idle, busy]));
    assert.ok(RESULTS.includes(running.winner()), String(running.winner()));
  });

  test(`${game.name}: a frame with no time passing changes nothing`, () => {
    const running = createGame(storyGame(game));
    for (let step = 0; step < STILL_STEPS; step += 1) running.update([busy, busy], 0);
    assert.equal(running.winner(), null);
  });

  test(`${game.name}: a huge frame finishes the game cleanly`, () => {
    const running = createGame(storyGame(game));
    for (let step = 0; step < HUGE_STEPS && running.winner() === null; step += 1) {
      running.update([idle, idle], HUGE_STEP_SECONDS);
    }
    assert.ok(RESULTS.includes(running.winner()), String(running.winner()));
  });

  for (const level of PACE_LEVELS) {
    test(`${game.name}: at pace level ${level} a game ends within its longest time`, () => {
      [() => [idle, idle], (frame) => [flickering(frame), flickering(frame + 1)]].forEach(
        (inputsAt) => {
          const running = createGame(storyGame(pacedGame(game, level)));
          const seconds = playToTheEnd(running, inputsAt);
          assert.ok(RESULTS.includes(running.winner()), String(running.winner()));
          assert.ok(seconds <= running.longestSeconds + FRAME, `${seconds}s`);
        },
      );
    });
  }
}
