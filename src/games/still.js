import { clamp, decayed, higherScoreIfAnyoneScored, lowerScore, winnersOf } from "../scoring.js";
import { drawCast, feetBelow } from "./cast.js";
import {
  PLAYER_COLORS,
  WORD_COLORS,
  drawHalo,
  drawHeading,
  drawMeter,
  drawScorePanes,
  drawSecondsLeft,
  drawSprite,
  drawText,
  laneY,
} from "../stage.js";
import { BAD, GOOD, createEventLog } from "./events.js";
import { bothPlayers } from "./inputs.js";

const FLINCHED = 1;
const WOBBLE_PER_MOVEMENT_SECOND = 1.1;
const PRESS_MOVEMENT = 0.5;
const CALM_RECOVERY_PER_SECOND = 0.08;
const TIE_MARGIN = 0.02;
const JITTER_HALF_LIFE_SECONDS = 0.2;
const JITTER_GAIN = 3;
const MAX_JITTER_PIXELS = 40;
const FIGURE_X = 400;
const FIGURE_SCALE = 2;
const VISITOR_X = 1470;
const VISITOR_Y = 130;
const VISITOR_HALO_RADIUS = 60;
const HOVERING = [{ kind: "bob", every: 0.6 }];
const METER_X = 560;
const METER_WIDTH = 800;
const METER_HEIGHT = 40;
const CAPTION_X = METER_X + METER_WIDTH / 2;
const CAPTION_OFFSET_Y = 70;
const CAREFUL_FROM = 0.6;
const STILLNESS_WORDS = "Hold still";
const CAREFUL_WORDS = "Careful!";
const MOVED_WORDS = "Moved!";
const STEADY_WORDS = "Steady!";
const ROUND_SENSITIVITY = [1, 1.6, 2.1];
const ROUND_LABELS = [
  "Round 1 of 3: freeze!",
  "Round 2 of 3: freeze, even tinier moves count",
  "Round 3 of 3: freeze, the tiniest moves count!",
];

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
  let totalMovement = [0, 0];
  let round = 0;
  let phase = PLAYING;
  let secondsLeft = seconds;
  let result = null;
  let verdicts = [null, null];
  const events = createEventLog();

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
    totalMovement[player] += movement * dt;
    recentMovement[player] =
      decayed(recentMovement[player], dt, JITTER_HALF_LIFE_SECONDS) + movement * dt;
  }

  function roundWinners() {
    const flinched = wobble.map((amount) => amount >= FLINCHED);
    if (flinched[0] && flinched[1]) return [];
    if (flinched[0]) return [1];
    if (flinched[1]) return [0];
    return timeIsUp() ? timeoutWinners() : null;
  }

  function timeoutWinners() {
    const byWobble = winnersOf(lowerScore(wobble, TIE_MARGIN));
    return byWobble.length === 2 ? winnersOf(lowerScore(totalMovement, TIE_MARGIN)) : byWobble;
  }

  function startRound() {
    wobble = [0, 0];
    recentMovement = [0, 0];
    totalMovement = [0, 0];
    secondsLeft = seconds;
    phase = PLAYING;
  }

  function feelRoundEnd(winners) {
    wobble.forEach((amount, player) => {
      if (amount >= FLINCHED) events.push(BAD, player, FIGURE_X);
    });
    winners.forEach((player) => events.push(GOOD, player, FIGURE_X));
  }

  function verdictFor(player, winners) {
    if (wobble[player] >= FLINCHED) return { words: MOVED_WORDS, color: WORD_COLORS.warning };
    return winners.includes(player) ? { words: STEADY_WORDS, color: WORD_COLORS.praise } : null;
  }

  function endRound(winners) {
    feelRoundEnd(winners);
    verdicts = wobble.map((_, player) => verdictFor(player, winners));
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

  function update(givenInputs, dt) {
    const inputs = bothPlayers(givenInputs);
    if (result !== null) return;
    if (phase === PLAYING) updatePlay(inputs, dt);
    else updateRest(dt);
  }

  function jitterOffset(player) {
    const amount = clamp(recentMovement[player] * JITTER_GAIN, 0, 1) * MAX_JITTER_PIXELS;
    return (random() - 0.5) * 2 * amount;
  }

  function drawVisitor(ctx) {
    drawHalo(ctx, VISITOR_X, VISITOR_Y, VISITOR_HALO_RADIUS);
    drawCast(
      ctx,
      {
        sprite: visitor,
        x: VISITOR_X,
        feet: feetBelow(visitor, VISITOR_Y),
        motions: HOVERING,
      },
      elapsedSeconds(),
    );
  }

  function elapsedSeconds() {
    return round * (seconds + pause) + (phase === PLAYING ? seconds - secondsLeft : seconds);
  }

  function drawFigure(ctx, player) {
    drawSprite(ctx, figure, FIGURE_X + jitterOffset(player), laneY(player), FIGURE_SCALE);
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
      color: worried ? WORD_COLORS.warning : PLAYER_COLORS[player],
    });
    const captionColor = worried ? WORD_COLORS.warning : WORD_COLORS.hint;
    drawText(ctx, warningFor(amount), CAPTION_X, y + CAPTION_OFFSET_Y, captionColor);
  }

  function drawVerdict(ctx, player) {
    const verdict = verdicts[player];
    if (verdict) drawText(ctx, verdict.words, CAPTION_X, laneY(player), verdict.color);
  }

  function headingWords() {
    if (phase === RESTING) return `Round ${round + 1} of ${rounds}`;
    return ROUND_LABELS[roundIndexFor(round, ROUND_LABELS)];
  }

  function draw(ctx) {
    drawVisitor(ctx);
    drawHeading(ctx, headingWords());
    wobble.forEach((amount, player) => {
      drawFigure(ctx, player);
      if (phase === PLAYING) drawWobble(ctx, amount, player);
      else drawVerdict(ctx, player);
      drawScorePanes(ctx, player, { count: rounds, lit: roundsWon[player] });
    });
    if (phase === PLAYING) drawSecondsLeft(ctx, secondsLeft, seconds);
  }

  return {
    update,
    draw,
    winner: () => result,
    roundVerdicts: () => verdicts.map((verdict) => verdict?.words ?? null),
    takeEvents: events.take,
    stillnessIsPlay: true,
    longestSeconds: rounds * seconds + (rounds - 1) * pause,
  };
}
