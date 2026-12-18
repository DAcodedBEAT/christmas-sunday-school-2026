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

const BACKDROP_STAR_COUNT = 60;
const HORIZON_Y = 800;
const BACKDROP_STARS = Array.from({ length: BACKDROP_STAR_COUNT }, (_, index) => ({
  x: (index * 547) % STAGE.width,
  y: (index * 233) % HORIZON_Y,
  radius: 1 + (index % 3),
}));

export function drawBackdrop(ctx) {
  ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
  BACKDROP_STARS.forEach(({ x, y, radius }) => {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = "#0b1230";
  ctx.beginPath();
  ctx.ellipse(400, STAGE.height, 700, STAGE.height - HORIZON_Y, 0, Math.PI, 0);
  ctx.ellipse(1250, STAGE.height, 600, STAGE.height - HORIZON_Y + 30, 0, Math.PI, 0);
  ctx.fill();
}

export function drawEmojiFacingRight(ctx, emoji, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(-1, 1);
  drawEmoji(ctx, emoji, 0, 0, size);
  ctx.restore();
}
