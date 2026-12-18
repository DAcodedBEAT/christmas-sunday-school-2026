import { PALETTE } from "./art/palette.js";
import { PIXEL, PLAYER_COLORS, fillPanel, snap } from "./stage.js";

export const LANE_SCENE = { left: 35, width: 1530, halfHeight: 125 };
export const LANE_SCENE_RIGHT = LANE_SCENE.left + LANE_SCENE.width;

const HILLS = [
  { width: 300, height: 60 },
  { width: 220, height: 95 },
  { width: 340, height: 45 },
  { width: 260, height: 80 },
];
const HILL_PERIOD = HILLS.reduce((total, hill) => total + hill.width, 0);
const HILL_OVERLAP_SHARE = 0.2;
const ROAD_MARK = { spacing: 150, width: 30, height: 10, color: PALETTE.amber1 };
const ROCK_COLORS = { base: PALETTE.stone, cap: PALETTE.white };
const STRIP = { left: 260, right: 1280, y: 100, height: 20 };
const STRIP_MARKER = { size: 30, ys: [70, 150] };

const CHEVRON = { size: 4 * PIXEL, rows: 3 };
const SCORE_COLUMN_WIDTH = 195;

export function drawChevron(ctx, x, y, direction, color) {
  ctx.fillStyle = color;
  for (let row = -CHEVRON.rows; row <= CHEVRON.rows; row += 1) {
    const inset = (CHEVRON.rows - Math.abs(row)) * CHEVRON.size * direction;
    ctx.fillRect(snap(x + inset), snap(y + row * CHEVRON.size), CHEVRON.size, CHEVRON.size);
  }
}

export function wrapped(value, period) {
  return ((value % period) + period) % period;
}

export function clipToLaneScene(ctx, center) {
  ctx.beginPath();
  ctx.rect(
    LANE_SCENE.left,
    center - LANE_SCENE.halfHeight,
    LANE_SCENE.width,
    2 * LANE_SCENE.halfHeight,
  );
  ctx.clip();
}

export function fillLaneBand(ctx, center, top, bottom, color) {
  ctx.fillStyle = color;
  ctx.fillRect(LANE_SCENE.left, center + top, LANE_SCENE.width, bottom - top);
}

export function fillScoreColumn(ctx, center) {
  fillPanel(ctx, {
    x: LANE_SCENE.left,
    y: center - LANE_SCENE.halfHeight,
    width: SCORE_COLUMN_WIDTH,
    height: 2 * LANE_SCENE.halfHeight,
    color: PALETTE.lead,
  });
}

export function fillLeadedLaneBand(ctx, center, top, bottom, color) {
  fillLaneBand(ctx, center, top - PIXEL, bottom, PALETTE.lead);
  fillLaneBand(ctx, center, top, bottom, color);
}

function fillDome(ctx, { center, base, halfWidth, height }, color) {
  ctx.fillStyle = color;
  for (let rise = PIXEL; rise <= height; rise += PIXEL) {
    const share = (rise - PIXEL / 2) / height;
    const half = snap(halfWidth * Math.sqrt(1 - share * share));
    ctx.fillRect(snap(center) - half, base - rise, 2 * half, PIXEL);
  }
}

function drawHill(ctx, { center, base, halfWidth, height }, color) {
  if (height <= 0) return;
  const leadedDome = { center, base, halfWidth: halfWidth + PIXEL, height: height + PIXEL };
  fillDome(ctx, leadedDome, PALETTE.lead);
  fillDome(ctx, { center, base, halfWidth, height }, color);
}

export function drawHillRange(ctx, { base, shift, color, heightShare = 1 }) {
  let left = LANE_SCENE.left - HILL_PERIOD - wrapped(shift, HILL_PERIOD);
  while (left < LANE_SCENE_RIGHT) {
    HILLS.forEach(({ width, height }) => {
      const halfWidth = (width * (1 + HILL_OVERLAP_SHARE)) / 2;
      const hill = {
        center: left + width / 2,
        base,
        halfWidth,
        height: snap(height * heightShare),
      };
      drawHill(ctx, hill, color);
      left += width;
    });
  }
}

export function drawRoadMarks(ctx, y, distance) {
  ctx.fillStyle = ROAD_MARK.color;
  let x = LANE_SCENE.left - wrapped(distance, ROAD_MARK.spacing);
  for (; x < LANE_SCENE_RIGHT; x += ROAD_MARK.spacing) {
    ctx.fillRect(snap(x), y, ROAD_MARK.width, ROAD_MARK.height);
  }
}

export function drawRock(ctx, { x, bottom, base, cap }) {
  fillPanel(ctx, {
    ...base,
    x: x - base.width / 2,
    y: bottom - base.height,
    color: ROCK_COLORS.base,
  });
  fillPanel(ctx, {
    ...cap,
    x: x - cap.width / 2,
    y: bottom - base.height - cap.height,
    color: ROCK_COLORS.cap,
  });
}

export function drawProgressStrip(ctx, { colors, shares }) {
  const width = STRIP.right - STRIP.left;
  const partWidth = width / colors.length;
  colors.forEach((color, part) => {
    const x = STRIP.left + part * partWidth;
    fillPanel(ctx, { x, y: STRIP.y, width: partWidth, height: STRIP.height, color });
  });
  shares.forEach((share, player) => {
    fillPanel(ctx, {
      x: STRIP.left + width * share - STRIP_MARKER.size / 2,
      y: STRIP_MARKER.ys[player] - STRIP_MARKER.size / 2,
      width: STRIP_MARKER.size,
      height: STRIP_MARKER.size,
      color: PLAYER_COLORS[player],
    });
  });
}

export const PROGRESS_GOAL = { x: 1380, feet: 135 };
