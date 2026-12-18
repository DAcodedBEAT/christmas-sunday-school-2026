import { BOTH, clamp, decayed, lowerScore } from "../scoring.js";
import {
  PLAYER_COLORS,
  STAGE,
  drawEmoji,
  drawMeter,
  drawSecondsLeft,
  drawText,
  laneY,
} from "../stage.js";

const FLINCHED = 1;
const WOBBLE_PER_MOVEMENT_SECOND = 1.1;
const PRESS_MOVEMENT = 0.5;
const CALM_RECOVERY_PER_SECOND = 0.01;
const TIE_MARGIN = 0.02;
const JITTER_HALF_LIFE_SECONDS = 0.2;
const JITTER_GAIN = 3;
const MAX_JITTER_PIXELS = 40;
const SPARKLE_CHANCE_PER_SECOND = 2;
const SPARKLE_LIFETIME_SECONDS = 1;
const SPARKLE_SIZE = 70;
const FIGURE_X = 400;
const FIGURE_SIZE = 140;
const VISITOR_SIZE = 150;
const METER_X = 560;
const METER_WIDTH = 800;
const METER_HEIGHT = 28;
const HOST_VERDICT_PROMPT = "Too close to call! Host: 1 Gold · 2 Blue · 3 both";

function excess(value, deadZone) {
  return Math.max(0, Math.abs(value) - deadZone);
}

export function createStill({
  seconds = 10,
  figure = "🧍‍♀️",
  visitor = "👼",
  deadZone = 0.05,
  random = Math.random,
} = {}) {
  const wobble = [0, 0];
  const recentMovement = [0, 0];
  let sparkles = [];
  let secondsLeft = seconds;
  let result = null;

  function movementOf(input) {
    const pressing = input.pressed ? PRESS_MOVEMENT : 0;
    return excess(input.energy, deadZone) + excess(input.x, deadZone) + pressing;
  }

  function settle(player, movement, dt) {
    const change =
      movement * WOBBLE_PER_MOVEMENT_SECOND - (movement === 0 ? CALM_RECOVERY_PER_SECOND : 0);
    wobble[player] = clamp(wobble[player] + change * dt, 0, FLINCHED);
    recentMovement[player] =
      decayed(recentMovement[player], dt, JITTER_HALF_LIFE_SECONDS) + movement * dt;
  }

  function updateSparkles(dt) {
    sparkles = sparkles.filter((sparkle) => (sparkle.age += dt) < SPARKLE_LIFETIME_SECONDS);
    if (random() < SPARKLE_CHANCE_PER_SECOND * dt) {
      sparkles.push({
        x: random() * STAGE.width,
        y: random() * STAGE.height,
        age: 0,
      });
    }
  }

  const timeIsUp = () => secondsLeft <= 0;

  function update(inputs, dt) {
    if (result !== null || timeIsUp()) return;
    inputs.forEach((input, player) => settle(player, movementOf(input), dt));
    updateSparkles(dt);
    secondsLeft -= dt;
    result = resultNow();
  }

  function resultNow() {
    const flinched = wobble.map((amount) => amount >= FLINCHED);
    if (flinched[0] && flinched[1]) return BOTH;
    if (flinched[0]) return 1;
    if (flinched[1]) return 0;
    return timeIsUp() ? stillerPlayer() : null;
  }

  function stillerPlayer() {
    const stiller = lowerScore(wobble, TIE_MARGIN);
    return stiller === BOTH ? null : stiller;
  }

  function jitterOffset(player) {
    const amount = clamp(recentMovement[player] * JITTER_GAIN, 0, 1) * MAX_JITTER_PIXELS;
    return (random() - 0.5) * 2 * amount;
  }

  function drawSparkles(ctx) {
    sparkles.forEach((sparkle) => {
      ctx.globalAlpha = 1 - sparkle.age / SPARKLE_LIFETIME_SECONDS;
      drawEmoji(ctx, "✨", sparkle.x, sparkle.y, SPARKLE_SIZE);
    });
    ctx.globalAlpha = 1;
  }

  function drawVisitor(ctx) {
    ctx.shadowColor = "#fff6b0";
    ctx.shadowBlur = 60;
    drawEmoji(ctx, visitor, STAGE.width / 2, 90, VISITOR_SIZE);
    ctx.shadowBlur = 0;
  }

  function draw(ctx) {
    drawSparkles(ctx);
    drawVisitor(ctx);
    wobble.forEach((amount, player) => {
      const y = laneY(player);
      drawEmoji(
        ctx,
        figure,
        FIGURE_X + jitterOffset(player),
        y + jitterOffset(player) / 2,
        FIGURE_SIZE,
      );
      drawMeter(ctx, {
        x: METER_X,
        y,
        width: METER_WIDTH,
        height: METER_HEIGHT,
        fraction: amount,
        color: PLAYER_COLORS[player],
      });
    });
    drawSecondsLeft(ctx, secondsLeft);
    if (timeIsUp() && result === null) {
      drawText(ctx, HOST_VERDICT_PROMPT, STAGE.width / 2, STAGE.height / 2, 56);
    }
  }

  return { update, draw, winner: () => result, longestSeconds: seconds };
}
