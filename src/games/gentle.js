import { BOTH, clamp, higherScoreIfAnyoneScored } from "../scoring.js";
import { PLAYER_COLORS, drawEmoji, drawMeter, drawSecondsLeft, laneY } from "../stage.js";

const FULL = 1;
const WAKE_DRAIN_FACTOR = 3;
const SOFT_DRAIN_FACTOR = 1 / 3;
const CRYING_SECONDS = 1;
const TIE_MARGIN = 0.02;
const SWAY_SPEED = 8;
const MAX_SWAY_PIXELS = 70;
const BABY_X = 400;
const BABY_SIZE = 130;
const BAR_X = 650;
const BAR_WIDTH = 800;
const SLEEP_METER_OFFSET = -50;
const SLEEP_METER_HEIGHT = 36;
const GAUGE_OFFSET = 50;
const GAUGE_HEIGHT = 28;
const MARKER_SIZE = 50;
const TOO_SOFT_COLOR = "rgba(255, 255, 255, 0.15)";
const TOO_HARD_COLOR = "rgba(230, 70, 70, 0.6)";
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
    if (cryingLeft[player] > 0) return "😭";
    const rockedWell = currentEnergy[player] >= gentleMin && currentEnergy[player] <= gentleMax;
    return rockedWell ? "😴" : "👶";
  }

  function drawGauge(ctx, player, y) {
    const toX = (energy) => BAR_X + BAR_WIDTH * clamp(energy, 0, FULL);
    ctx.fillStyle = TOO_SOFT_COLOR;
    ctx.fillRect(BAR_X, y, BAR_WIDTH, GAUGE_HEIGHT);
    ctx.fillStyle = TOO_HARD_COLOR;
    ctx.fillRect(toX(gentleMax), y, toX(FULL) - toX(gentleMax), GAUGE_HEIGHT);
    ctx.fillStyle = GENTLE_COLOR;
    ctx.fillRect(toX(gentleMin), y, toX(gentleMax) - toX(gentleMin), GAUGE_HEIGHT);
    drawEmoji(ctx, "🔻", toX(currentEnergy[player]), y - GAUGE_HEIGHT / 2, MARKER_SIZE);
  }

  function draw(ctx) {
    sleep.forEach((meter, player) => {
      const y = laneY(player);
      const sway = Math.sin(swayPhase) * currentEnergy[player] * MAX_SWAY_PIXELS;
      drawEmoji(ctx, babyFace(player), BABY_X + sway, y, BABY_SIZE);
      drawMeter(ctx, {
        x: BAR_X,
        y: y + SLEEP_METER_OFFSET,
        width: BAR_WIDTH,
        height: SLEEP_METER_HEIGHT,
        fraction: meter,
        color: PLAYER_COLORS[player],
      });
      drawGauge(ctx, player, y + GAUGE_OFFSET);
    });
    drawSecondsLeft(ctx, secondsLeft);
  }

  return { update, draw, winner: () => result, longestSeconds: seconds };
}
