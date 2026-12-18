export const STAGE = { width: 1600, height: 900 };
export const PLAYER_COLORS = ["#ffb703", "#8ecae6"];
export const PLAYER_NAMES = ["Gold", "Blue"];
export const CAPTION_SIZE = 30;

const LANE_CENTERS = [345, 625];
const LANE_HALF_HEIGHT = 128;
const LANE_LEFT = 30;
const LANE_WIDTH = STAGE.width - 2 * LANE_LEFT;
const LANE_CORNER_RADIUS = 16;
const LANE_TINT_OPACITY = 0.15;
const LANE_FAR_END_SHARE = 0.25;
const WINNER_GLOW_OPACITY = 0.42;
const OPAQUE = "#000000";
const LABEL_X = 110;
const LABEL_OFFSET_Y = -98;
const LABEL_SIZE = 38;
const TEXT_FONT = "system-ui, sans-serif";
const TEXT_OUTLINE = "rgba(4, 8, 28, 0.75)";
const TEXT_OUTLINE_RATIO = 0.16;
const METER_TRACK = "rgba(255, 255, 255, 0.16)";
const METER_EDGE = "rgba(255, 255, 255, 0.35)";
const METER_SHINE = "rgba(255, 255, 255, 0.35)";
const TIMER = { x: 110, y: 105, radius: 62, thickness: 12, numberSize: 64 };
const TIMER_URGENT_SECONDS = 5;
const TIMER_CALM_COLOR = "#ffe9a8";
const TIMER_URGENT_COLOR = "#ff8a5c";
const FULL_TURN = Math.PI * 2;
const QUARTER_TURN = Math.PI / 2;

export function laneY(player) {
  return LANE_CENTERS[player];
}

export function drawEmoji(ctx, emoji, x, y, size) {
  ctx.font = `${size}px sans-serif`;
  ctx.fillStyle = OPAQUE;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(emoji, x, y);
}

export function drawText(ctx, text, x, y, size, color = "#ffffff") {
  ctx.font = `bold ${size}px ${TEXT_FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = size * TEXT_OUTLINE_RATIO;
  ctx.strokeStyle = TEXT_OUTLINE;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function drawHalo(ctx, x, y, radius, rgb, opacity = 0.5) {
  const halo = ctx.createRadialGradient(x, y, 0, x, y, radius);
  halo.addColorStop(0, `rgba(${rgb}, ${opacity})`);
  halo.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = halo;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function fillPill(ctx, x, y, width, height, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, height / 2);
  ctx.fill();
}

export function drawMeter(ctx, { x, y, width, height, fraction, color, track = METER_TRACK }) {
  fillPill(ctx, x, y, width, height, track);
  ctx.strokeStyle = METER_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  const filled = Math.max(width * fraction, fraction > 0 ? height : 0);
  if (filled === 0) return;
  fillPill(ctx, x, y, filled, height, color);
  fillPill(ctx, x + height / 4, y + height / 6, filled - height / 2, height / 4, METER_SHINE);
}

function drawTimerRing(ctx, fraction, color) {
  ctx.lineWidth = TIMER.thickness;
  ctx.lineCap = "round";
  ctx.strokeStyle = METER_TRACK;
  ctx.beginPath();
  ctx.arc(TIMER.x, TIMER.y, TIMER.radius, 0, FULL_TURN);
  ctx.stroke();
  if (fraction <= 0) return;
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.arc(TIMER.x, TIMER.y, TIMER.radius, -QUARTER_TURN, -QUARTER_TURN + FULL_TURN * fraction);
  ctx.stroke();
}

export function drawSecondsLeft(ctx, secondsLeft, totalSeconds) {
  const remaining = Math.max(secondsLeft, 0);
  const color = remaining <= TIMER_URGENT_SECONDS ? TIMER_URGENT_COLOR : TIMER_CALM_COLOR;
  drawTimerRing(ctx, remaining / totalSeconds, color);
  drawText(ctx, String(Math.ceil(remaining)), TIMER.x, TIMER.y + 3, TIMER.numberSize, color);
}

function hexToRgb(hex) {
  return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16)).join(", ");
}

function drawLaneBand(ctx, player, opacity) {
  const top = laneY(player) - LANE_HALF_HEIGHT;
  const rgb = hexToRgb(PLAYER_COLORS[player]);
  const tint = ctx.createLinearGradient(LANE_LEFT, 0, LANE_LEFT + LANE_WIDTH, 0);
  tint.addColorStop(0, `rgba(${rgb}, ${opacity})`);
  tint.addColorStop(1, `rgba(${rgb}, ${opacity * LANE_FAR_END_SHARE})`);
  ctx.fillStyle = tint;
  ctx.beginPath();
  ctx.roundRect(LANE_LEFT, top, LANE_WIDTH, LANE_HALF_HEIGHT * 2, LANE_CORNER_RADIUS);
  ctx.fill();
}

export function drawLanes(ctx, winners) {
  PLAYER_NAMES.forEach((_, player) => {
    const won = winners.includes(player);
    drawLaneBand(ctx, player, won ? WINNER_GLOW_OPACITY : LANE_TINT_OPACITY);
  });
}

export function drawPlayerLabels(ctx) {
  PLAYER_NAMES.forEach((name, player) => {
    drawText(ctx, name, LABEL_X, laneY(player) + LABEL_OFFSET_Y, LABEL_SIZE, PLAYER_COLORS[player]);
  });
}

export function drawEmojiFacingRight(ctx, emoji, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(-1, 1);
  drawEmoji(ctx, emoji, 0, 0, size);
  ctx.restore();
}
