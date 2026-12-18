import { higherScoreIfAnyoneScored } from "../scoring.js";
import { PALETTE } from "../art/palette.js";
import { drawCast, feetBelow } from "./cast.js";
import {
  PLAYER_COLORS,
  SHARED_SCENE,
  UNLIT_PANE_COLOR,
  WORD_COLORS,
  drawHalo,
  drawHeading,
  drawScorePanes,
  drawSecondsLeft,
  drawSprite,
  drawText,
  fillPanel,
  laneY,
} from "../stage.js";
import { BAD, BIG, GOOD, createEventLog } from "./events.js";
import { bothPlayers } from "./inputs.js";
import { drawTwinkles } from "./twinkle.js";

const SYMBOLS = [
  { sprite: "messageLamp", mark: "markLamp" },
  { sprite: "messageHeart", mark: "markHeart" },
  { sprite: "messageHouse", mark: "markHouse" },
];
const LEFT = 0;
const MIDDLE = 1;
const RIGHT = 2;
const SYMBOL_IDS = [LEFT, MIDDLE, RIGHT];
const MOST_IN_A_ROW = 2;
const DIRECTION_PRESS = 0.5;
const DIRECTION_RELEASE = 0.3;

const LISTEN = "listen";
const REPEAT = "repeat";
const PAUSE = "pause";
const ROUND_WEIGHT = 1000;
const SCORE_WEIGHT = 100;
const ENTERING = "entering";
const REMEMBERED = "remembered";
const OOPS = "oops";
const STREAK_BONUS_FROM = 2;

const LEAD_IN_SECONDS = 0.8;
const GAP_SHARE = 0.5;
const REPEAT_BASE_SECONDS = 2;
const REPEAT_SECONDS_PER_SYMBOL = 1.2;
const PAUSE_SECONDS = 1;

const LISTEN_WORDS = "Watch";
const REPEAT_WORDS = "Your turn";
const LISTEN_WINDOW = { ...SHARED_SCENE, color: PALETTE.night1 };
const ANGEL = {
  sprite: "angel",
  x: 420,
  feet: feetBelow("angel", 475, 2),
  scale: 2,
  motions: [
    { kind: "enter", from: "unfold", clock: "listening" },
    { kind: "bob", every: 0.6 },
  ],
};
const SHOWN_XS = [760, 1050, 1340];
const SHOWN_Y = 465;
const SHOWN_PANE_SIZE = 260;
const SHOWN_SCALE = 2;
const SHOWN_HALO_RADIUS = 150;
const COUNT_Y = 685;
const COUNT_PANE_SIZE = 35;
const COUNT_SPACING = 50;
const COUNT_COLOR = PALETTE.light;
const BUTTON_XS = [420, 590, 760];
const BUTTON_SIZE = 150;
const BUTTON_COLOR = PALETTE.night1;
const BUTTON_HELD_HALO_RADIUS = 90;
const SLOTS_LEFT = 900;
const SLOTS_WIDTH = 620;
const SLOT_GAP = 20;
const LARGEST_SLOT = 90;
const FILLED_SLOT_COLOR = PALETTE.night1;
const VERDICT_OFFSET_Y = -85;
const VERDICT_WORDS = { [REMEMBERED]: "Remembered!", [OOPS]: "Oops!" };
const STREAK_WORDS = "In a row: ";
const STREAK_OFFSET_Y = 95;
const SWING_LABEL = { words: "flick", offsetY: 100 };
const LISTEN_STARS = [
  [300, 250],
  [560, 300],
  [900, 245],
  [1180, 280],
  [1480, 250],
  [1500, 650],
  [650, 690],
].map(([x, y]) => ({ x, y }));
const RESET_WORDS = "Back to the middle";
const RESET_OFFSET_Y = 100;
const SHOWN_LIT_COLOR = PALETTE.night3;
const SHOWN_OUTER_HALO_RADIUS = 210;
const VERDICT_COLORS = { [REMEMBERED]: WORD_COLORS.praise, [OOPS]: WORD_COLORS.warning };
const FEEL_OF_ENTRY = { [ENTERING]: GOOD, [REMEMBERED]: BIG, [OOPS]: BAD };
const SLOTS_CENTER_X = SLOTS_LEFT + SLOTS_WIDTH / 2;

function listenSeconds(length, showSeconds) {
  return LEAD_IN_SECONDS + length * showSeconds * (1 + GAP_SHARE);
}

function repeatSeconds(length) {
  return REPEAT_BASE_SECONDS + REPEAT_SECONDS_PER_SYMBOL * length;
}

function roundLengths(rounds, firstLength) {
  return Array.from({ length: rounds }, (_, round) => firstLength + round);
}

function longestRunSeconds(lengths, showSeconds) {
  const playing = lengths.reduce(
    (total, length) => total + listenSeconds(length, showSeconds) + repeatSeconds(length),
    0,
  );
  return playing + (lengths.length - 1) * PAUSE_SECONDS;
}

function directionHeld(reach, wasHeld) {
  return reach > (wasHeld ? DIRECTION_RELEASE : DIRECTION_PRESS);
}

function heldSymbols(input, before = []) {
  return [
    directionHeld(-input.x, before[LEFT]),
    input.swing,
    directionHeld(input.x, before[RIGHT]),
  ];
}

function freshAttempt() {
  return { entered: [], status: ENTERING };
}

function drawSquare(ctx, x, y, size, color) {
  fillPanel(ctx, { x: x - size / 2, y: y - size / 2, width: size, height: size, color });
}

function drawShownCount(ctx, count, lit) {
  const left = LISTEN_WINDOW.x + LISTEN_WINDOW.width / 2 - ((count - 1) * COUNT_SPACING) / 2;
  for (let index = 0; index < count; index += 1) {
    const color = index < lit ? COUNT_COLOR : UNLIT_PANE_COLOR;
    drawSquare(ctx, left + index * COUNT_SPACING, COUNT_Y, COUNT_PANE_SIZE, color);
  }
}

export function createEcho({
  rounds = 4,
  firstLength = 3,
  showSeconds = 0.6,
  random = Math.random,
} = {}) {
  const lengths = roundLengths(rounds, firstLength);
  const mostPoints = 2 * rounds - 1;
  const sequences = lengths.map(newSequence);
  const scores = [0, 0];
  const streaks = [0, 0];
  let cuedSymbols = 0;
  let attempts = [freshAttempt(), freshAttempt()];
  let held = null;
  let round = 0;
  let phase = LISTEN;
  let phaseElapsed = 0;
  let elapsed = 0;
  let result = null;
  const events = createEventLog();

  function pickSymbol(sequence) {
    const last = sequence.at(-1);
    const repeatsLast = sequence.slice(-MOST_IN_A_ROW);
    const tooMany = repeatsLast.length === MOST_IN_A_ROW && repeatsLast.every((s) => s === last);
    const choices = tooMany ? SYMBOL_IDS.filter((symbol) => symbol !== last) : SYMBOL_IDS;
    return choices[Math.floor(random() * choices.length)];
  }

  function newSequence(length) {
    const sequence = [];
    while (sequence.length < length) sequence.push(pickSymbol(sequence));
    return sequence;
  }

  function freshPresses(inputs) {
    const now = inputs.map((input, player) => heldSymbols(input, held?.[player]));
    const before = held ?? now;
    held = now;
    return now.map((symbols, player) =>
      SYMBOL_IDS.filter((id) => symbols[id] && !before[player][id]),
    );
  }

  function enter(player, symbol) {
    const attempt = attempts[player];
    if (attempt.status !== ENTERING) return;
    const sequence = sequences[round];
    const expected = sequence[attempt.entered.length];
    attempt.entered.push(symbol);
    if (symbol !== expected) attempt.status = OOPS;
    else if (attempt.entered.length === sequence.length) attempt.status = REMEMBERED;
    if (attempt.status === REMEMBERED) rememberRound(player);
    if (attempt.status === OOPS) streaks[player] = 0;
    events.push(FEEL_OF_ENTRY[attempt.status], player, SLOTS_CENTER_X);
  }

  function rememberRound(player) {
    streaks[player] += 1;
    scores[player] += streaks[player] >= STREAK_BONUS_FROM ? 2 : 1;
  }

  function startPhase(next) {
    phase = next;
    if (next === LISTEN) {
      attempts = [freshAttempt(), freshAttempt()];
      cuedSymbols = 0;
    }
  }

  function finishPhase(duration, next) {
    phaseElapsed -= duration;
    startPhase(next);
  }

  function everyoneFinished() {
    return attempts.every((attempt) => attempt.status !== ENTERING);
  }

  function finishRepeat() {
    attempts.forEach(({ status }, player) => {
      if (status !== REMEMBERED) streaks[player] = 0;
    });
    if (round === rounds - 1) {
      result = higherScoreIfAnyoneScored(scores);
      return;
    }
    finishPhase(Math.min(phaseElapsed, repeatSeconds(lengths[round])), PAUSE);
  }

  function advancePhase() {
    const length = lengths[round];
    if (phase === LISTEN && phaseElapsed >= listenSeconds(length, showSeconds)) {
      finishPhase(listenSeconds(length, showSeconds), REPEAT);
    } else if (phase === REPEAT && (everyoneFinished() || phaseElapsed >= repeatSeconds(length))) {
      finishRepeat();
    } else if (phase === PAUSE && phaseElapsed >= PAUSE_SECONDS) {
      round += 1;
      finishPhase(PAUSE_SECONDS, LISTEN);
    }
  }

  function update(givenInputs, dt) {
    const inputs = bothPlayers(givenInputs);
    if (result !== null) return;
    const presses = freshPresses(inputs);
    phaseElapsed += dt;
    elapsed += dt;
    if (phase === LISTEN) cueShownSymbol();
    if (phase === REPEAT) {
      presses.forEach((symbols, player) => symbols.forEach((symbol) => enter(player, symbol)));
    }
    advancePhase();
  }

  function cueShownSymbol() {
    const { index, lit } = shownIndex();
    if (!lit || index < cuedSymbols || index >= lengths[round]) return;
    cuedSymbols = index + 1;
    events.push(GOOD);
  }

  function shownIndex() {
    const slot = showSeconds * (1 + GAP_SHARE);
    const sinceLeadIn = phaseElapsed - LEAD_IN_SECONDS;
    if (sinceLeadIn < 0) return { index: -1, lit: false };
    const index = Math.floor(sinceLeadIn / slot);
    return { index, lit: sinceLeadIn - index * slot < showSeconds };
  }

  function drawShownSymbol(ctx, symbol, position) {
    const x = SHOWN_XS[position];
    drawSquare(
      ctx,
      x,
      SHOWN_Y,
      SHOWN_PANE_SIZE,
      symbol === null ? PALETTE.night2 : SHOWN_LIT_COLOR,
    );
    if (symbol === null) return;
    drawHalo(ctx, x, SHOWN_Y, SHOWN_OUTER_HALO_RADIUS);
    drawHalo(ctx, x, SHOWN_Y, SHOWN_HALO_RADIUS);
    drawSprite(ctx, SYMBOLS[symbol].sprite, x, SHOWN_Y, SHOWN_SCALE);
  }

  function drawListen(ctx) {
    const sequence = sequences[round];
    const { index, lit } = shownIndex();
    const current = lit ? sequence[index] : null;
    fillPanel(ctx, LISTEN_WINDOW);
    drawTwinkles(ctx, LISTEN_STARS, elapsed);
    drawHeading(ctx, LISTEN_WORDS);
    drawCast(ctx, ANGEL, { seconds: elapsed, listening: phaseElapsed });
    SYMBOL_IDS.forEach((position) =>
      drawShownSymbol(ctx, current === position ? current : null, position),
    );
    drawShownCount(ctx, sequence.length, Math.max(index + 1, 0));
  }

  function drawButtons(ctx, player) {
    const y = laneY(player);
    SYMBOL_IDS.forEach((symbol) => {
      const x = BUTTON_XS[symbol];
      drawSquare(ctx, x, y, BUTTON_SIZE, BUTTON_COLOR);
      if (held?.[player][symbol]) drawHalo(ctx, x, y, BUTTON_HELD_HALO_RADIUS);
      drawSprite(ctx, SYMBOLS[symbol].sprite, x, y);
    });
    drawText(
      ctx,
      SWING_LABEL.words,
      BUTTON_XS[MIDDLE],
      y + SWING_LABEL.offsetY,
      PLAYER_COLORS[player],
    );
  }

  function needsReset(player) {
    const { entered, status } = attempts[player];
    const last = entered.at(-1);
    const next = sequences[round][entered.length];
    return (
      status === ENTERING &&
      last !== undefined &&
      last === next &&
      last !== MIDDLE &&
      held?.[player][last] === true
    );
  }

  function drawSlot(ctx, symbol, x, y, size) {
    drawSquare(ctx, x, y, size, symbol === undefined ? UNLIT_PANE_COLOR : FILLED_SLOT_COLOR);
    if (symbol !== undefined) drawSprite(ctx, SYMBOLS[symbol].mark, x, y);
  }

  function drawSlots(ctx, player) {
    const { entered, status } = attempts[player];
    const count = lengths[round];
    const size = Math.min(LARGEST_SLOT, SLOTS_WIDTH / count - SLOT_GAP);
    const spacing = size + SLOT_GAP;
    const left = SLOTS_CENTER_X - ((count - 1) * spacing) / 2;
    const y = laneY(player);
    for (let slot = 0; slot < count; slot += 1) {
      drawSlot(ctx, entered[slot], left + slot * spacing, y, size);
    }
    if (status !== ENTERING) {
      drawText(
        ctx,
        VERDICT_WORDS[status],
        SLOTS_CENTER_X,
        y + VERDICT_OFFSET_Y,
        VERDICT_COLORS[status],
      );
    }
  }

  function drawScores(ctx) {
    [0, 1].forEach((player) =>
      drawScorePanes(ctx, player, { count: mostPoints, lit: scores[player] }),
    );
  }

  function drawStreak(ctx, player) {
    if (streaks[player] < STREAK_BONUS_FROM || attempts[player].status !== REMEMBERED) return;
    drawText(
      ctx,
      `${STREAK_WORDS}${streaks[player]}`,
      SLOTS_CENTER_X,
      laneY(player) + STREAK_OFFSET_Y,
      WORD_COLORS.praise,
    );
  }

  function drawRepeat(ctx) {
    const length = lengths[round];
    drawHeading(ctx, REPEAT_WORDS);
    drawSecondsLeft(ctx, repeatSeconds(length) - phaseElapsed, repeatSeconds(length));
    [0, 1].forEach((player) => {
      drawButtons(ctx, player);
      drawSlots(ctx, player);
      drawStreak(ctx, player);
      if (needsReset(player)) {
        drawText(
          ctx,
          RESET_WORDS,
          SLOTS_CENTER_X,
          laneY(player) + RESET_OFFSET_Y,
          WORD_COLORS.hint,
        );
      }
    });
  }

  function drawRest(ctx) {
    if (result === null) drawHeading(ctx, nextRoundWords());
    [0, 1].forEach((player) => {
      drawSlots(ctx, player);
      drawStreak(ctx, player);
    });
  }

  function nextRoundWords() {
    return `Round ${round + 2} of ${rounds}`;
  }

  function draw(ctx) {
    if (result !== null || phase === PAUSE) drawRest(ctx);
    else if (phase === LISTEN) drawListen(ctx);
    else drawRepeat(ctx);
    drawScores(ctx);
  }

  return {
    update,
    draw,
    winner: () => result,
    progress: () =>
      round * ROUND_WEIGHT +
      scores.reduce((sum, each) => sum + each, 0) * SCORE_WEIGHT +
      attempts.reduce((sum, each) => sum + each.entered.length, 0),
    streak: (player) => streaks[player],
    needsReset,
    takeEvents: events.take,
    longestSeconds: longestRunSeconds(lengths, showSeconds),
  };
}
