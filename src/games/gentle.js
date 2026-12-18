import { BOTH, clamp, higherScoreIfAnyoneScored } from "../scoring.js";
import {
  CAPTION_SIZE,
  PLAYER_COLORS,
  drawEmoji,
  drawMeter,
  drawSecondsLeft,
  drawText,
  laneY,
} from "../stage.js";

const FULL = 1;
const WAKE_DRAIN_FACTOR = 3;
const SOFT_DRAIN_FACTOR = 1 / 3;
const CRYING_SECONDS = 1;
const TIE_MARGIN = 0.02;
const SWAY_SPEED = 8;
const MAX_SWAY_PIXELS = 70;
const BABY_X = 400;
const BABY_SIZE = 130;
const BABY_OFFSET_Y = -14;
const MANGER = { offsetY: 30, topHalfWidth: 92, baseHalfWidth: 64, height: 56, hayHeight: 16 };
const MANGER_COLOR = "#8a5a2b";
const HAY_COLOR = "#e8c15a";
const TOO_HARD_WORDS = "Too hard!";
const CRY_WORDS_OFFSET_Y = -100;
const CRY_COLOR = "#ff8a5c";
const BAR_X = 650;
const BAR_WIDTH = 760;
const SLEEP_METER_OFFSET = -66;
const SLEEP_METER_HEIGHT = 38;
const SLEEP_ICON_GAP = 56;
const SLEEP_ICON_OFFSET_Y = -47;
const SLEEP_ICON_SIZE = 58;
const GAUGE_OFFSET = 14;
const GAUGE_HEIGHT = 30;
const ZONE_WORDS_OFFSET_Y = 26;
const ZONE_WORDS_COLOR = "#dfe4f5";
const MARKER_COLOR = "#ffffff";
const MARKER_STEM_WIDTH = 6;
const MARKER_RISE = 8;
const MARKER_REACH = GAUGE_HEIGHT + 16;
const MARKER_HEAD = 14;
const TOO_SOFT_COLOR = "rgba(255, 255, 255, 0.22)";
const TOO_HARD_COLOR = "rgba(230, 70, 70, 0.7)";
const GENTLE_COLOR = "#4cd964";

export function createGentle({
  seconds = 25,
  gentleMin = 0.15,
  gentleMax = 0.5,
  fillSeconds = 8,
} = {}) {
  const fillRate = 1 / fillSeconds;
  const sleep = [0, 0];
  const cryingLeft = [0, 0];
  const currentEnergy = [0, 0];
  let secondsLeft = seconds;
  let swayPhase = 0;
  let result = null;
  const zones = [
    { from: 0, to: gentleMin, color: TOO_SOFT_COLOR, words: "soft" },
    { from: gentleMin, to: gentleMax, color: GENTLE_COLOR, words: "just right" },
    { from: gentleMax, to: FULL, color: TOO_HARD_COLOR, words: "too hard" },
  ];

  function meterChange(energy) {
    if (energy > gentleMax) return -fillRate * WAKE_DRAIN_FACTOR;
    if (energy < gentleMin) return -fillRate * SOFT_DRAIN_FACTOR;
    return fillRate;
  }

  function rock(player, energy, dt) {
    currentEnergy[player] = energy;
    if (energy > gentleMax) cryingLeft[player] = CRYING_SECONDS;
    else cryingLeft[player] = Math.max(cryingLeft[player] - dt, 0);
    sleep[player] = clamp(sleep[player] + meterChange(energy) * dt, 0, FULL);
  }

  function update(inputs, dt) {
    if (result !== null) return;
    inputs.forEach((input, player) => rock(player, input.energy, dt));
    secondsLeft -= dt;
    swayPhase += dt * SWAY_SPEED;
    result = decide();
  }

  function decide() {
    const asleep = sleep.map((meter) => meter >= FULL);
    if (asleep.some(Boolean)) return asleep.every(Boolean) ? BOTH : asleep.indexOf(true);
    return secondsLeft <= 0 ? higherScoreIfAnyoneScored(sleep, TIE_MARGIN) : null;
  }

  function babyFace(player) {
    if (isCrying(player)) return "😭";
    const rockedWell = currentEnergy[player] >= gentleMin && currentEnergy[player] <= gentleMax;
    return rockedWell ? "😴" : "👶";
  }

  const toX = (energy) => BAR_X + BAR_WIDTH * clamp(energy, 0, FULL);
  const isCrying = (player) => cryingLeft[player] > 0;

  function fillZone(ctx, { from, to, color }, y) {
    ctx.fillStyle = color;
    ctx.fillRect(toX(from), y, toX(to) - toX(from), GAUGE_HEIGHT);
  }

  function labelZone(ctx, { from, to, words }, y) {
    const wordsY = y + GAUGE_HEIGHT + ZONE_WORDS_OFFSET_Y;
    drawText(ctx, words, (toX(from) + toX(to)) / 2, wordsY, CAPTION_SIZE, ZONE_WORDS_COLOR);
  }

  function drawMarker(ctx, x, y) {
    ctx.fillStyle = MARKER_COLOR;
    ctx.fillRect(x - MARKER_STEM_WIDTH / 2, y - MARKER_RISE, MARKER_STEM_WIDTH, MARKER_REACH);
    ctx.beginPath();
    ctx.moveTo(x - MARKER_HEAD, y - MARKER_RISE - MARKER_HEAD);
    ctx.lineTo(x + MARKER_HEAD, y - MARKER_RISE - MARKER_HEAD);
    ctx.lineTo(x, y - MARKER_RISE + MARKER_HEAD / 2);
    ctx.fill();
  }

  function drawGauge(ctx, player, y) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(BAR_X, y, BAR_WIDTH, GAUGE_HEIGHT, GAUGE_HEIGHT / 2);
    ctx.clip();
    zones.forEach((zone) => fillZone(ctx, zone, y));
    ctx.restore();
    zones.forEach((zone) => labelZone(ctx, zone, y));
    drawMarker(ctx, toX(currentEnergy[player]), y);
  }

  function drawManger(ctx, x, y) {
    ctx.fillStyle = MANGER_COLOR;
    ctx.beginPath();
    ctx.moveTo(x - MANGER.topHalfWidth, y);
    ctx.lineTo(x + MANGER.topHalfWidth, y);
    ctx.lineTo(x + MANGER.baseHalfWidth, y + MANGER.height);
    ctx.lineTo(x - MANGER.baseHalfWidth, y + MANGER.height);
    ctx.fill();
    ctx.fillStyle = HAY_COLOR;
    ctx.beginPath();
    ctx.ellipse(x, y, MANGER.topHalfWidth - 8, MANGER.hayHeight, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBaby(ctx, player, y) {
    const sway = Math.sin(swayPhase) * currentEnergy[player] * MAX_SWAY_PIXELS;
    drawManger(ctx, BABY_X + sway, y + MANGER.offsetY);
    drawEmoji(ctx, babyFace(player), BABY_X + sway, y + BABY_OFFSET_Y, BABY_SIZE);
    if (isCrying(player)) {
      drawText(ctx, TOO_HARD_WORDS, BABY_X, y + CRY_WORDS_OFFSET_Y, CAPTION_SIZE, CRY_COLOR);
    }
  }

  function drawSleepMeter(ctx, meter, player, y) {
    drawMeter(ctx, {
      x: BAR_X,
      y: y + SLEEP_METER_OFFSET,
      width: BAR_WIDTH,
      height: SLEEP_METER_HEIGHT,
      fraction: meter,
      color: PLAYER_COLORS[player],
    });
    drawEmoji(
      ctx,
      "💤",
      BAR_X + BAR_WIDTH + SLEEP_ICON_GAP,
      y + SLEEP_ICON_OFFSET_Y,
      SLEEP_ICON_SIZE,
    );
  }

  function draw(ctx) {
    sleep.forEach((meter, player) => {
      const y = laneY(player);
      drawBaby(ctx, player, y);
      drawSleepMeter(ctx, meter, player, y);
      drawGauge(ctx, player, y + GAUGE_OFFSET);
    });
    drawSecondsLeft(ctx, secondsLeft, seconds);
  }

  return { update, draw, winner: () => result, longestSeconds: seconds };
}
