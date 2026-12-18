import { BOTH, clamp, higherScoreIfAnyoneScored } from "../scoring.js";
import { PALETTE } from "../art/palette.js";
import {
  PIXEL,
  PLAYER_COLORS,
  SMALL_TEXT,
  drawMeter,
  drawSecondsLeft,
  drawSprite,
  drawText,
  fillPanel,
  laneY,
  snap,
} from "../stage.js";

const FULL = 1;
const WAKE_DRAIN_FACTOR = 3;
const SOFT_DRAIN_FACTOR = 1 / 3;
const CRYING_SECONDS = 1;
const TIE_MARGIN = 0.02;
const SWAY_SPEED = 8;
const MAX_SWAY_PIXELS = 70;
const BABY_X = 400;
const BABY_OFFSET_Y = 10;
const ASLEEP_MARK = { sprite: "zzz", offsetX: 70, offsetY: -50 };
const TOO_HARD_WORDS = "Too hard!";
const CRY_WORDS_OFFSET_Y = -70;
const CRY_COLOR = PALETTE.ruby;
const BAR_X = 650;
const BAR_WIDTH = 760;
const SLEEP_METER_OFFSET = -65;
const SLEEP_METER_HEIGHT = 40;
const SLEEP_ICON_GAP = 56;
const SLEEP_ICON_OFFSET_Y = -47;
const GAUGE_OFFSET = 15;
const GAUGE_HEIGHT = 30;
const ZONE_WORDS_OFFSET_Y = 30;
const ZONE_WORDS_COLOR = PALETTE.white;
const MARKER_COLOR = PALETTE.light;
const MARKER_STEM_WIDTH = 2 * PIXEL;
const MARKER_RISE = 10;
const MARKER_REACH = GAUGE_HEIGHT + 20;
const MARKER_HEAD = 4 * PIXEL;
const TOO_SOFT_COLOR = PALETTE.unlitMid;
const TOO_HARD_COLOR = PALETTE.ruby;
const GENTLE_COLOR = PALETTE.green3;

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

  function isRockedWell(player) {
    const energy = currentEnergy[player];
    return !isCrying(player) && energy >= gentleMin && energy <= gentleMax;
  }

  const toX = (energy) => BAR_X + BAR_WIDTH * clamp(energy, 0, FULL);
  const isCrying = (player) => cryingLeft[player] > 0;

  function fillZone(ctx, { from, to, color }, y) {
    ctx.fillStyle = color;
    ctx.fillRect(snap(toX(from)), y, snap(toX(to)) - snap(toX(from)), GAUGE_HEIGHT);
  }

  function labelZone(ctx, { from, to, words }, y) {
    const wordsY = y + GAUGE_HEIGHT + ZONE_WORDS_OFFSET_Y;
    drawText(ctx, words, (toX(from) + toX(to)) / 2, wordsY, SMALL_TEXT, ZONE_WORDS_COLOR);
  }

  function drawMarker(ctx, x, y) {
    const stemLeft = snap(x) - MARKER_STEM_WIDTH / 2;
    fillPanel(ctx, {
      x: stemLeft,
      y: y - MARKER_RISE,
      width: MARKER_STEM_WIDTH,
      height: MARKER_REACH,
      color: MARKER_COLOR,
    });
    fillPanel(ctx, {
      x: snap(x) - MARKER_HEAD / 2,
      y: y - MARKER_RISE - MARKER_HEAD / 2,
      width: MARKER_HEAD,
      height: MARKER_HEAD / 2,
      color: MARKER_COLOR,
    });
  }

  function drawGauge(ctx, player, y) {
    fillPanel(ctx, { x: BAR_X, y, width: BAR_WIDTH, height: GAUGE_HEIGHT, color: TOO_SOFT_COLOR });
    zones.forEach((zone) => fillZone(ctx, zone, y));
    zones.forEach((zone) => labelZone(ctx, zone, y));
    drawMarker(ctx, toX(currentEnergy[player]), y);
  }

  function drawBaby(ctx, player, y) {
    const sway = Math.sin(swayPhase) * currentEnergy[player] * MAX_SWAY_PIXELS;
    drawSprite(ctx, "manger", BABY_X + sway, y + BABY_OFFSET_Y);
    if (isRockedWell(player)) {
      const { sprite, offsetX, offsetY } = ASLEEP_MARK;
      drawSprite(ctx, sprite, BABY_X + sway + offsetX, y + offsetY);
    }
    if (isCrying(player)) {
      drawText(ctx, TOO_HARD_WORDS, BABY_X, y + CRY_WORDS_OFFSET_Y, SMALL_TEXT, CRY_COLOR);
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
    drawSprite(ctx, "zzz", BAR_X + BAR_WIDTH + SLEEP_ICON_GAP, y + SLEEP_ICON_OFFSET_Y);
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
