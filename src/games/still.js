import { clamp, decayed, higherScoreIfAnyoneScored, lowerScore, winnersOf } from "../scoring.js";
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
const VISITOR_X = 1480;
const VISITOR_Y = 150;
const VISITOR_HALO_RADIUS = 90;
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
const ROUND_SENSITIVITY = [1, 1.6, 2.4];
const ROUND_LABELS = [
  "Round 1: quiet room",
  "Round 2: room may whisper, wave",
  "Round 3: the room may cheer!",
];
const HEADING_Y = 105;
const HEADING_COLOR = PALETTE.light;
const PANES_X = 110;
const PANES_OFFSET_Y = 75;
const PANE_SIZE = 30;
const PANE_SPACING = 50;
const UNLIT_PANE_COLOR = PALETTE.unlitDark;

function excess(value, deadZone) {
  return Math.max(0, Math.abs(value) - deadZone);
}

const PLAYING = "playing";
const RESTING = "resting";

function roundIndexFor(round, list) {
  return Math.min(round, list.length - 1);
}

export function createStill({
  rounds = 3,
  seconds = 12,
  pause = 3,
  figure = "mary",
  visitor = "angel",
  deadZone = 0.05,
  random = Math.random,
} = {}) {
  const roundsWon = [0, 0];
  let wobble = [0, 0];
  let recentMovement = [0, 0];
  let round = 0;
  let phase = PLAYING;
  let secondsLeft = seconds;
  let result = null;

  const timeIsUp = () => secondsLeft <= 0;
  const sensitivity = () => ROUND_SENSITIVITY[roundIndexFor(round, ROUND_SENSITIVITY)];

  function movementOf(input) {
    const pressing = input.pressed ? PRESS_MOVEMENT : 0;
    return excess(input.energy, deadZone) + pressing;
  }

  function settle(player, movement, dt) {
    const rise = movement * WOBBLE_PER_MOVEMENT_SECOND * sensitivity();
    const change = rise - (movement === 0 ? CALM_RECOVERY_PER_SECOND : 0);
    wobble[player] = clamp(wobble[player] + change * dt, 0, FLINCHED);
    recentMovement[player] =
      decayed(recentMovement[player], dt, JITTER_HALF_LIFE_SECONDS) + movement * dt;
  }

  function roundWinners() {
    const flinched = wobble.map((amount) => amount >= FLINCHED);
    if (flinched[0] && flinched[1]) return [];
    if (flinched[0]) return [1];
    if (flinched[1]) return [0];
    return timeIsUp() ? winnersOf(lowerScore(wobble, TIE_MARGIN)) : null;
  }

  function startRound() {
    wobble = [0, 0];
    recentMovement = [0, 0];
    secondsLeft = seconds;
    phase = PLAYING;
  }

  function endRound(winners) {
    winners.forEach((player) => {
      roundsWon[player] += 1;
    });
    if (round === rounds - 1) {
      result = higherScoreIfAnyoneScored(roundsWon);
      return;
    }
    round += 1;
    secondsLeft = pause;
    phase = RESTING;
  }

  function updatePlay(inputs, dt) {
    inputs.forEach((input, player) => settle(player, movementOf(input), dt));
    secondsLeft -= dt;
    const winners = roundWinners();
    if (winners !== null) endRound(winners);
  }

  function updateRest(dt) {
    secondsLeft -= dt;
    if (timeIsUp()) startRound();
  }

  function update(inputs, dt) {
    if (result !== null) return;
    if (phase === PLAYING) updatePlay(inputs, dt);
    else updateRest(dt);
  }

  function jitterOffset(player) {
    const amount = clamp(recentMovement[player] * JITTER_GAIN, 0, 1) * MAX_JITTER_PIXELS;
    return (random() - 0.5) * 2 * amount;
  }

  function drawVisitor(ctx) {
    const hover = Math.sin(elapsedSeconds() * HOVER_SPEED) * HOVER_PIXELS;
    drawHalo(ctx, VISITOR_X, VISITOR_Y + hover, VISITOR_HALO_RADIUS);
    drawSprite(ctx, visitor, VISITOR_X, VISITOR_Y + hover);
  }

  function elapsedSeconds() {
    return round * (seconds + pause) + (phase === PLAYING ? seconds - secondsLeft : seconds);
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

  function drawRoundsWon(ctx, player) {
    for (let pane = 0; pane < rounds; pane += 1) {
      const x = PANES_X + (pane - (rounds - 1) / 2) * PANE_SPACING;
      fillPanel(ctx, {
        x: x - PANE_SIZE / 2,
        y: laneY(player) + PANES_OFFSET_Y - PANE_SIZE / 2,
        width: PANE_SIZE,
        height: PANE_SIZE,
        color: pane < roundsWon[player] ? PLAYER_COLORS[player] : UNLIT_PANE_COLOR,
      });
    }
  }

  function headingWords() {
    if (phase === RESTING) return `Round ${round + 1} of ${rounds}`;
    return ROUND_LABELS[roundIndexFor(round, ROUND_LABELS)];
  }

  function draw(ctx) {
    drawVisitor(ctx);
    drawText(ctx, headingWords(), STAGE.width / 2, HEADING_Y, HEADING_COLOR);
    wobble.forEach((amount, player) => {
      drawFigure(ctx, player);
      if (phase === PLAYING) drawWobble(ctx, amount, player);
      drawRoundsWon(ctx, player);
    });
    if (phase === PLAYING) drawSecondsLeft(ctx, secondsLeft, seconds);
  }

  return {
    update,
    draw,
    winner: () => result,
    longestSeconds: rounds * seconds + (rounds - 1) * pause,
  };
}
