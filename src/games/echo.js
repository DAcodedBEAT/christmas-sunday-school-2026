import { higherScoreIfAnyoneScored } from "../scoring.js";
import { PALETTE } from "../art/palette.js";
import { spriteCanvas } from "../art/raster.js";
import {
  PIXEL,
  PLAYER_COLORS,
  STAGE,
  drawHalo,
  drawSecondsLeft,
  drawSprite,
  drawText,
  fillPanel,
  laneY,
  snap,
} from "../stage.js";

const SYMBOLS = [
  { sprite: "messageStar", color: PALETTE.gold },
  { sprite: "messageHeart", color: PALETTE.ruby },
  { sprite: "messageHouse", color: PALETTE.green2 },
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
const ENTERING = "entering";
const REMEMBERED = "remembered";
const OOPS = "oops";

const LEAD_IN_SECONDS = 0.8;
const GAP_SHARE = 0.5;
const REPEAT_BASE_SECONDS = 2;
const REPEAT_SECONDS_PER_SYMBOL = 1.2;
const PAUSE_SECONDS = 1;

const HEADING_Y = 105;
const HEADING_COLOR = PALETTE.light;
const LISTEN_WORDS = "Listen";
const REPEAT_WORDS = "Your turn";
const LISTEN_WINDOW = { x: 230, y: 200, width: 1140, height: 570, color: PALETTE.night1 };
const ANGEL_Y = 290;
const SHOWN_Y = 525;
const SHOWN_SPACING = 340;
const SHOWN_PANE_SIZE = 260;
const SHOWN_SCALE = 2;
const SHOWN_HALO_RADIUS = 150;
const COUNT_Y = 715;
const COUNT_PANE_SIZE = 30;
const COUNT_SPACING = 50;
const BUTTON_XS = [420, 590, 760];
const BUTTON_SIZE = 150;
const BUTTON_COLOR = PALETTE.night1;
const BUTTON_HELD_HALO_RADIUS = 90;
const SLOTS_LEFT = 900;
const SLOTS_WIDTH = 620;
const SLOT_GAP = 20;
const LARGEST_SLOT = 90;
const EMPTY_SLOT_COLOR = PALETTE.unlitDark;
const VERDICT_OFFSET_Y = -85;
const VERDICT_WORDS = { [REMEMBERED]: "Remembered!", [OOPS]: "Oops!" };
const VERDICT_COLORS = { [REMEMBERED]: PALETTE.green3, [OOPS]: PALETTE.ruby };
const PLAYING_SCORE = { left: 70, offsetY: 75, size: 25, spacing: 40 };
const RESTING_SCORE = { left: 330, offsetY: 0, size: 60, spacing: 85 };
const UNLIT_SCORE_COLOR = PALETTE.unlitDark;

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
    Boolean(input.action),
    directionHeld(input.x, before[RIGHT]),
  ];
}

function freshAttempt() {
  return { entered: [], status: ENTERING };
}

function drawLargeSprite(ctx, id, x, y, scale) {
  const sprite = spriteCanvas(id);
  const width = sprite.width * PIXEL * scale;
  const height = sprite.height * PIXEL * scale;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite, snap(x - width / 2), snap(y - height / 2), width, height);
}

function drawSquare(ctx, x, y, size, color) {
  fillPanel(ctx, { x: x - size / 2, y: y - size / 2, width: size, height: size, color });
}

function drawPaneRow(ctx, { count, lit, x, y, size, spacing, color }) {
  for (let index = 0; index < count; index += 1) {
    const paneColor = index < lit ? color : UNLIT_SCORE_COLOR;
    drawSquare(ctx, x + index * spacing, y, size, paneColor);
  }
}

export function createEcho({
  rounds = 4,
  firstLength = 3,
  showSeconds = 0.6,
  random = Math.random,
} = {}) {
  const lengths = roundLengths(rounds, firstLength);
  const sequences = lengths.map(newSequence);
  const scores = [0, 0];
  let attempts = [freshAttempt(), freshAttempt()];
  let held = null;
  let round = 0;
  let phase = LISTEN;
  let phaseElapsed = 0;
  let result = null;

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
    if (attempt.status === REMEMBERED) scores[player] += 1;
  }

  function startPhase(next) {
    phase = next;
    if (next === LISTEN) attempts = [freshAttempt(), freshAttempt()];
  }

  function finishPhase(duration, next) {
    phaseElapsed -= duration;
    startPhase(next);
  }

  function everyoneFinished() {
    return attempts.every((attempt) => attempt.status !== ENTERING);
  }

  function finishRepeat() {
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

  function update(inputs, dt) {
    if (result !== null) return;
    const presses = freshPresses(inputs);
    phaseElapsed += dt;
    if (phase === REPEAT) {
      presses.forEach((symbols, player) => symbols.forEach((symbol) => enter(player, symbol)));
    }
    advancePhase();
  }

  function shownIndex() {
    const slot = showSeconds * (1 + GAP_SHARE);
    const sinceLeadIn = phaseElapsed - LEAD_IN_SECONDS;
    if (sinceLeadIn < 0) return { index: -1, lit: false };
    const index = Math.floor(sinceLeadIn / slot);
    return { index, lit: sinceLeadIn - index * slot < showSeconds };
  }

  function drawShownSymbol(ctx, symbol, position) {
    const x = STAGE.width / 2 + (position - MIDDLE) * SHOWN_SPACING;
    drawSquare(ctx, x, SHOWN_Y, SHOWN_PANE_SIZE, PALETTE.night2);
    if (symbol === null) return;
    drawHalo(ctx, x, SHOWN_Y, SHOWN_HALO_RADIUS);
    drawLargeSprite(ctx, SYMBOLS[symbol].sprite, x, SHOWN_Y, SHOWN_SCALE);
  }

  function drawListen(ctx) {
    const sequence = sequences[round];
    const { index, lit } = shownIndex();
    const current = lit ? sequence[index] : null;
    fillPanel(ctx, LISTEN_WINDOW);
    drawText(ctx, LISTEN_WORDS, STAGE.width / 2, HEADING_Y, HEADING_COLOR);
    drawSprite(ctx, "angel", STAGE.width / 2, ANGEL_Y);
    SYMBOL_IDS.forEach((position) =>
      drawShownSymbol(ctx, current === position ? current : null, position),
    );
    drawPaneRow(ctx, {
      count: sequence.length,
      lit: Math.max(index + 1, 0),
      x: STAGE.width / 2 - ((sequence.length - 1) * COUNT_SPACING) / 2,
      y: COUNT_Y,
      size: COUNT_PANE_SIZE,
      spacing: COUNT_SPACING,
      color: HEADING_COLOR,
    });
  }

  function drawButtons(ctx, player) {
    const y = laneY(player);
    SYMBOL_IDS.forEach((symbol) => {
      const x = BUTTON_XS[symbol];
      drawSquare(ctx, x, y, BUTTON_SIZE, BUTTON_COLOR);
      if (held?.[player][symbol]) drawHalo(ctx, x, y, BUTTON_HELD_HALO_RADIUS);
      drawSprite(ctx, SYMBOLS[symbol].sprite, x, y);
    });
  }

  function drawSlots(ctx, player) {
    const { entered, status } = attempts[player];
    const count = lengths[round];
    const size = Math.min(LARGEST_SLOT, SLOTS_WIDTH / count - SLOT_GAP);
    const spacing = size + SLOT_GAP;
    const left = SLOTS_LEFT + (SLOTS_WIDTH - count * spacing) / 2 + spacing / 2;
    const y = laneY(player);
    for (let slot = 0; slot < count; slot += 1) {
      const symbol = entered[slot];
      const color = symbol === undefined ? EMPTY_SLOT_COLOR : SYMBOLS[symbol].color;
      drawSquare(ctx, left + slot * spacing, y, size, color);
    }
    if (status !== ENTERING) {
      const centre = SLOTS_LEFT + SLOTS_WIDTH / 2;
      drawText(ctx, VERDICT_WORDS[status], centre, y + VERDICT_OFFSET_Y, VERDICT_COLORS[status]);
    }
  }

  function drawScore(ctx, player, { left, offsetY, size, spacing }) {
    drawPaneRow(ctx, {
      count: rounds,
      lit: scores[player],
      x: left,
      y: laneY(player) + offsetY,
      size,
      spacing,
      color: PLAYER_COLORS[player],
    });
  }

  function drawRepeat(ctx) {
    const length = lengths[round];
    drawText(ctx, REPEAT_WORDS, STAGE.width / 2, HEADING_Y, HEADING_COLOR);
    drawSecondsLeft(ctx, repeatSeconds(length) - phaseElapsed, repeatSeconds(length));
    [0, 1].forEach((player) => {
      drawButtons(ctx, player);
      drawSlots(ctx, player);
      drawScore(ctx, player, PLAYING_SCORE);
    });
  }

  function drawRest(ctx) {
    if (result === null) drawText(ctx, nextRoundWords(), STAGE.width / 2, HEADING_Y, HEADING_COLOR);
    [0, 1].forEach((player) => {
      drawSlots(ctx, player);
      drawScore(ctx, player, RESTING_SCORE);
    });
  }

  function nextRoundWords() {
    return `Round ${round + 2} of ${rounds}`;
  }

  function draw(ctx) {
    if (result !== null || phase === PAUSE) drawRest(ctx);
    else if (phase === LISTEN) drawListen(ctx);
    else drawRepeat(ctx);
  }

  return {
    update,
    draw,
    winner: () => result,
    longestSeconds: longestRunSeconds(lengths, showSeconds),
  };
}
