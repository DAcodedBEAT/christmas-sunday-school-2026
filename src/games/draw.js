import { BOTH, NONE } from "../scoring.js";
import { STAGE, drawEmoji, drawText, laneY } from "../stage.js";

const SHOWN_Y = 150;
const SHOWN_SIZE = 220;
const WATCHER_X = 800;
const WATCHER_SIZE = 150;
const ALERT_FACE = "😳";
const OUT_FACE = "😵";
const OUT_WORDS = "Too soon!";
const OUT_WORDS_Y_OFFSET = 110;
const OUT_WORDS_SIZE = 60;

export function createDraw({
  target = "👼",
  decoys = [],
  maxDecoys = 3,
  minWait = 2,
  maxWait = 5,
  decoySeconds = 0.9,
  watcher = "😴",
  random = Math.random,
} = {}) {
  const showings = planShowings();
  const out = [false, false];
  let held = null;
  let elapsed = 0;
  let result = null;

  function randomBetween(low, high) {
    return low + random() * (high - low);
  }

  function pickDecoys() {
    if (decoys.length === 0) return [];
    const count = Math.floor(random() * (maxDecoys + 1));
    return Array.from({ length: count }, () => decoys[Math.floor(random() * decoys.length)]);
  }

  function planShowings() {
    const things = [
      ...pickDecoys().map((emoji) => ({ emoji, seconds: decoySeconds })),
      { emoji: target, seconds: Infinity, isTarget: true },
    ];
    let clock = 0;
    return things.map((thing) => {
      const start = clock + randomBetween(minWait, maxWait);
      clock = start + thing.seconds;
      return { ...thing, start, end: clock };
    });
  }

  function currentShowing() {
    return showings.find((showing) => elapsed >= showing.start && elapsed < showing.end);
  }

  function update(inputs, dt) {
    if (result !== null) return;
    held ??= inputs.map((input) => input.pressed);
    elapsed += dt;
    const presses = inputs.map((input, player) => input.pressed && !held[player]);
    held = inputs.map((input) => input.pressed);
    const livePressers = presses.map((pressed, player) => pressed && !out[player]);
    if (currentShowing()?.isTarget) {
      result = targetResult(livePressers);
    } else {
      livePressers.forEach((pressed, player) => (out[player] ||= pressed));
    }
    if (result === null && out.every(Boolean)) result = NONE;
  }

  function targetResult(pressers) {
    if (pressers[0] && pressers[1]) return BOTH;
    if (pressers[0]) return 0;
    return pressers[1] ? 1 : null;
  }

  function faceFor(player) {
    if (out[player]) return OUT_FACE;
    return result === player || result === BOTH ? ALERT_FACE : watcher;
  }

  function draw(ctx) {
    const showing = currentShowing();
    if (showing) drawEmoji(ctx, showing.emoji, STAGE.width / 2, SHOWN_Y, SHOWN_SIZE);
    [0, 1].forEach((player) => {
      drawEmoji(ctx, faceFor(player), WATCHER_X, laneY(player), WATCHER_SIZE);
      if (out[player]) {
        const y = laneY(player) + OUT_WORDS_Y_OFFSET;
        drawText(ctx, OUT_WORDS, WATCHER_X, y, OUT_WORDS_SIZE);
      }
    });
  }

  const longestSeconds = (maxDecoys + 1) * maxWait + maxDecoys * decoySeconds;

  return { update, draw, winner: () => result, longestSeconds };
}
