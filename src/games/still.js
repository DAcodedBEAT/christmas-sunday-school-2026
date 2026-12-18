import { BOTH, NONE, clamp, decayed, lowerScore } from "../scoring.js";
import {
  CAPTION_SIZE,
  PLAYER_COLORS,
  STAGE,
  drawEmoji,
  drawHalo,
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
const VISITOR_Y = 100;
const VISITOR_HALO_RADIUS = 190;
const ANGEL_LIGHT = "255, 246, 176";
const HOVER_SPEED = 1.6;
const HOVER_PIXELS = 8;
const METER_X = 560;
const METER_WIDTH = 800;
const METER_HEIGHT = 34;
const CAPTION_X = METER_X + METER_WIDTH / 2;
const CAPTION_OFFSET_Y = 52;
const CAPTION_COLOR = "#b9c0dc";
const CAREFUL_FROM = 0.6;
const WARNING_COLOR = "#ff8a5c";
const STILLNESS_WORDS = "Wobble meter: keep it empty";
const CAREFUL_WORDS = "Careful!";
const MOVED_WORDS = "Moved!";
const PROMPT_PANEL_COLOR = "rgba(6, 11, 36, 0.88)";
const PROMPT_COLOR = "#ffe9a8";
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
    return excess(input.energy, deadZone) + pressing;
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
    if (flinched[0] && flinched[1]) return NONE;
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
    const hover = Math.sin((seconds - secondsLeft) * HOVER_SPEED) * HOVER_PIXELS;
    drawHalo(ctx, STAGE.width / 2, VISITOR_Y + hover, VISITOR_HALO_RADIUS, ANGEL_LIGHT, 0.6);
    drawEmoji(ctx, visitor, STAGE.width / 2, VISITOR_Y + hover, VISITOR_SIZE);
  }

  function drawFigure(ctx, player) {
    const x = FIGURE_X + jitterOffset(player);
    drawEmoji(ctx, figure, x, laneY(player) + jitterOffset(player) / 2, FIGURE_SIZE);
  }

  function warningFor(amount) {
    if (amount >= FLINCHED) return MOVED_WORDS;
    return amount >= CAREFUL_FROM ? CAREFUL_WORDS : STILLNESS_WORDS;
  }

  function drawWobble(ctx, amount, player) {
    const y = laneY(player);
    const worried = amount >= CAREFUL_FROM;
    drawMeter(ctx, {
      x: METER_X,
      y: y - METER_HEIGHT / 2,
      width: METER_WIDTH,
      height: METER_HEIGHT,
      fraction: amount,
      color: worried ? WARNING_COLOR : PLAYER_COLORS[player],
    });
    const captionColor = worried ? WARNING_COLOR : CAPTION_COLOR;
    drawText(ctx, warningFor(amount), CAPTION_X, y + CAPTION_OFFSET_Y, CAPTION_SIZE, captionColor);
  }

  function drawHostVerdictPrompt(ctx) {
    const y = (laneY(0) + laneY(1)) / 2;
    ctx.fillStyle = PROMPT_PANEL_COLOR;
    ctx.beginPath();
    ctx.roundRect(60, y - 60, STAGE.width - 120, 120, 60);
    ctx.fill();
    drawText(ctx, HOST_VERDICT_PROMPT, STAGE.width / 2, y, 56, PROMPT_COLOR);
  }

  function draw(ctx, { decided }) {
    drawSparkles(ctx);
    drawVisitor(ctx);
    wobble.forEach((amount, player) => {
      drawFigure(ctx, player);
      drawWobble(ctx, amount, player);
    });
    drawSecondsLeft(ctx, secondsLeft, seconds);
    if (timeIsUp() && !decided) drawHostVerdictPrompt(ctx);
  }

  return { update, draw, winner: () => result, longestSeconds: seconds };
}
