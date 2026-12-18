import { BOTH, NONE, clamp } from "../scoring.js";
import { PALETTE } from "../art/palette.js";
import { LARGE_TEXT, STAGE, drawHalo, drawSprite, drawText, laneY } from "../stage.js";

const SHOWN_Y = 116;
const WATCHER_X = 800;
const AWAKE_FORMS = { josephAsleep: "joseph" };
const OUT_FORMS = { josephAsleep: "josephOut", shepherd: "shepherdOut" };
const OUT_WORDS = "Too soon!";
const OUT_WORDS_X_OFFSET = 330;
const OUT_COLOR = PALETTE.ruby;
const SHOWN_HALO_RADIUS = 120;
const POP_IN_SECONDS = 0.18;
const POP_IN_START_SCALE = 0.6;
const BREATHING_SPEED = 2;
const BREATHING_PIXELS = 5;
const AWAKE_HALO_RADIUS = 120;

export function createDraw({
  target = "angel",
  decoys = [],
  maxDecoys = 3,
  minWait = 2,
  maxWait = 5,
  decoySeconds = 0.9,
  watcher = "josephAsleep",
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
      ...pickDecoys().map((sprite) => ({ sprite, seconds: decoySeconds })),
      { sprite: target, seconds: Infinity, isTarget: true },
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

  function formFor(player) {
    if (out[player]) return OUT_FORMS[watcher] ?? watcher;
    return isAwake(player) ? (AWAKE_FORMS[watcher] ?? watcher) : watcher;
  }

  function drawShowing(ctx, showing) {
    const arriving = clamp((elapsed - showing.start) / POP_IN_SECONDS, 0, 1);
    const spread = POP_IN_START_SCALE + (1 - POP_IN_START_SCALE) * arriving;
    drawHalo(ctx, STAGE.width / 2, SHOWN_Y, SHOWN_HALO_RADIUS * spread);
    drawSprite(ctx, showing.sprite, STAGE.width / 2, SHOWN_Y);
  }

  function isAwake(player) {
    return result === player || result === BOTH;
  }

  function drawWatcher(ctx, player) {
    const y = laneY(player);
    const breathing = out[player] ? 0 : Math.sin(elapsed * BREATHING_SPEED) * BREATHING_PIXELS;
    if (isAwake(player)) drawHalo(ctx, WATCHER_X, y, AWAKE_HALO_RADIUS);
    drawSprite(ctx, formFor(player), WATCHER_X, y + breathing);
    if (out[player]) {
      drawText(ctx, OUT_WORDS, WATCHER_X + OUT_WORDS_X_OFFSET, y, LARGE_TEXT, OUT_COLOR);
    }
  }

  function draw(ctx) {
    const showing = currentShowing();
    if (showing) drawShowing(ctx, showing);
    [0, 1].forEach((player) => drawWatcher(ctx, player));
  }

  const longestSeconds = (maxDecoys + 1) * maxWait + maxDecoys * decoySeconds;

  return { update, draw, winner: () => result, longestSeconds };
}
