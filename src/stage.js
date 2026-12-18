export const STAGE = { width: 1600, height: 900 };
export const PLAYER_COLORS = ["#ffb703", "#8ecae6"];
export const PLAYER_NAMES = ["Gold", "Blue"];

const LANE_CENTERS = [360, 660];

export function laneY(player) {
  return LANE_CENTERS[player];
}

export function drawEmoji(ctx, emoji, x, y, size) {
  ctx.font = `${size}px sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(emoji, x, y);
}

export function drawText(ctx, text, x, y, size, color = "#ffffff") {
  ctx.font = `bold ${size}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function drawMeter(ctx, { x, y, width, height, fraction, color }) {
  ctx.fillStyle = "rgba(255, 255, 255, 0.15)";
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width * fraction, height);
}

export function drawSecondsLeft(ctx, secondsLeft) {
  drawText(ctx, String(Math.ceil(Math.max(secondsLeft, 0))), 110, 100, 90);
}

export function drawPlayerLabels(ctx) {
  PLAYER_NAMES.forEach((name, player) => {
    drawText(ctx, name, 110, laneY(player) - 110, 36, PLAYER_COLORS[player]);
  });
}
