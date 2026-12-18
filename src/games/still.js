import { BOTH, NONE, clamp, decayed, lowerScore } from "../scoring.js";
import { PALETTE } from "../art/palette.js";
import {
  PLAYER_COLORS,
  STAGE,
  drawHalo,
  drawMeter,
  drawSecondsLeft,
  drawSprite,
  drawText,
  fillPanel,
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
const FIGURE_X = 400;
const VISITOR_Y = 100;
const VISITOR_HALO_RADIUS = 120;
const HOVER_SPEED = 1.6;
const HOVER_PIXELS = 8;
const METER_X = 560;
const METER_WIDTH = 800;
const METER_HEIGHT = 40;
const CAPTION_X = METER_X + METER_WIDTH / 2;
const CAPTION_OFFSET_Y = 70;
const CAPTION_COLOR = PALETTE.stone;
const CAREFUL_FROM = 0.6;
const WARNING_COLOR = PALETTE.ruby;
const STILLNESS_WORDS = "Wobble meter: keep it empty";
const CAREFUL_WORDS = "Careful!";
const MOVED_WORDS = "Moved!";
const PROMPT_PANEL = { x: 250, width: STAGE.width - 500, height: 170 };
const PROMPT_LINE_SPACING = 70;
const PROMPT_PANEL_COLOR = PALETTE.lead;
const PROMPT_COLOR = PALETTE.light;
const HOST_VERDICT_PROMPT = ["Too close to call!", "Host: 1 Gold · 2 Blue · 3 both"];

function excess(value, deadZone) {
  return Math.max(0, Math.abs(value) - deadZone);
}

export function createStill({
  seconds = 10,
  figure = "mary",
  visitor = "angel",
  deadZone = 0.05,
  random = Math.random,
} = {}) {
  const wobble = [0, 0];
  const recentMovement = [0, 0];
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

  const timeIsUp = () => secondsLeft <= 0;

  function update(inputs, dt) {
    if (result !== null || timeIsUp()) return;
    inputs.forEach((input, player) => settle(player, movementOf(input), dt));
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

  function drawVisitor(ctx) {
    const hover = Math.sin((seconds - secondsLeft) * HOVER_SPEED) * HOVER_PIXELS;
    drawHalo(ctx, STAGE.width / 2, VISITOR_Y + hover, VISITOR_HALO_RADIUS);
    drawSprite(ctx, visitor, STAGE.width / 2, VISITOR_Y + hover);
  }

  function drawFigure(ctx, player) {
    const x = FIGURE_X + jitterOffset(player);
    drawSprite(ctx, figure, x, laneY(player) + jitterOffset(player) / 2);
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
    drawText(ctx, warningFor(amount), CAPTION_X, y + CAPTION_OFFSET_Y, captionColor);
  }

  function drawHostVerdictPrompt(ctx) {
    const y = (laneY(0) + laneY(1)) / 2;
    const { x, width, height } = PROMPT_PANEL;
    fillPanel(ctx, {
      x,
      y: y - height / 2,
      width,
      height,
      color: PROMPT_PANEL_COLOR,
      edge: PROMPT_COLOR,
    });
    HOST_VERDICT_PROMPT.forEach((line, row) => {
      const lineY = y + (row - (HOST_VERDICT_PROMPT.length - 1) / 2) * PROMPT_LINE_SPACING;
      drawText(ctx, line, STAGE.width / 2, lineY, PROMPT_COLOR);
    });
  }

  function draw(ctx, { decided }) {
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
