import { PALETTE } from "./art/palette.js";
import { remembered, spriteCanvas } from "./art/raster.js";

export const STAGE = { width: 1600, height: 900 };
export const PIXEL = 5;
export const PLAYER_COLORS = [PALETTE.gold, PALETTE.blue];
export const PLAYER_NAMES = ["Gold", "Blue"];

const PIXEL_FONT = '"Jersey 10", monospace';
const FONT_SIZE = (56 / 3) * PIXEL;
const HALF_CAP_HEIGHT = 5 * PIXEL;
const TEXT_OUTLINE = PALETTE.lead;
const OUTLINE_STEPS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
  [1, 1],
];

const LANE_CENTERS = [345, 625];
const LANE = { left: 30, halfHeight: 130, glass: PALETTE.lead };
const LANE_WIDTH = STAGE.width - 2 * LANE.left;
const LABEL_X = 110;
const LABEL_OFFSET_Y = -95;
const HEADING = { x: STAGE.width / 2, y: 105 };
const CAPTION = { x: 900, offsetY: -90 };
const SCORE_PANES = { left: 45, offsetY: -20, size: 35, spacing: 45, mostInOneRow: 4 };

export const WORD_COLORS = {
  heading: PALETTE.light,
  hint: PALETTE.light,
  warning: PALETTE.ruby,
  praise: PALETTE.green3,
};
export const UNLIT_PANE_COLOR = PALETTE.unlitMid;
export const SHARED_SCENE = { x: 240, y: 215, width: 1325, height: 540 };

const DITHER_ORDER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const DITHER_CELLS = 4;
const HALO_INNER_SHARE = 0.55;
const HALO_OUTER_DENSITY = 0.25;
const HALO_INNER_DENSITY = 0.5;

const METER_TRACK = PALETTE.unlitMid;
const METER_SEGMENT = 4 * PIXEL;
const TIMER = { x: 110, y: 105, halfSize: 55 };
const TIMER_URGENT_SECONDS = 5;
const TIMER_CALM_COLOR = PALETTE.light;
const TIMER_URGENT_COLOR = PALETTE.ruby;
const TIMER_GLASS = PALETTE.night2;

export function snap(value) {
  return Math.round(value / PIXEL) * PIXEL;
}

export function laneY(player) {
  return LANE_CENTERS[player];
}

export function drawStandingSprite(ctx, id, { x, feet, scale = 1, rows, mirrored = false }) {
  const sprite = spriteCanvas(id);
  const shownRows = Math.min(rows ?? sprite.height, sprite.height);
  const width = sprite.width * PIXEL * scale;
  const height = shownRows * PIXEL * scale;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(snap(x), snap(feet));
  if (mirrored) ctx.scale(-1, 1);
  ctx.drawImage(sprite, 0, 0, sprite.width, shownRows, snap(-width / 2), -height, width, height);
  ctx.restore();
}

export function drawSprite(ctx, id, x, y, scale = 1) {
  const halfHeight = (spriteCanvas(id).height * PIXEL * scale) / 2;
  drawStandingSprite(ctx, id, { x, feet: y + halfHeight, scale });
}

export function drawText(ctx, text, x, y, color = PALETTE.white) {
  ctx.font = `${FONT_SIZE}px ${PIXEL_FONT}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const left = snap(x - ctx.measureText(text).width / 2);
  const baseline = snap(y + HALF_CAP_HEIGHT);
  ctx.fillStyle = TEXT_OUTLINE;
  OUTLINE_STEPS.forEach(([dx, dy]) => ctx.fillText(text, left + dx * PIXEL, baseline + dy * PIXEL));
  ctx.fillStyle = color;
  ctx.fillText(text, left, baseline);
}

function ditherTile(color, density) {
  const tile = document.createElement("canvas");
  tile.width = DITHER_CELLS * PIXEL;
  tile.height = DITHER_CELLS * PIXEL;
  const tileCtx = tile.getContext("2d");
  tileCtx.fillStyle = color;
  DITHER_ORDER.forEach((rank, cell) => {
    if (rank >= density * DITHER_ORDER.length) return;
    const column = cell % DITHER_CELLS;
    const row = Math.floor(cell / DITHER_CELLS);
    tileCtx.fillRect(column * PIXEL, row * PIXEL, PIXEL, PIXEL);
  });
  return tile;
}

function dither(ctx, color, density) {
  return remembered(`dither:${color}:${density}`, () =>
    ctx.createPattern(ditherTile(color, density), "repeat"),
  );
}

export function fillDithered(ctx, { x, y, width, height, color = PALETTE.light, density }) {
  ctx.fillStyle = dither(ctx, color, density);
  ctx.fillRect(snap(x), snap(y), snap(width), snap(height));
}

function fillDisc(ctx, x, y, radius) {
  for (let row = -radius; row < radius; row += PIXEL) {
    const half = snap(Math.sqrt(radius ** 2 - (row + PIXEL / 2) ** 2));
    ctx.fillRect(snap(x) - half, snap(y) + row, half * 2, PIXEL);
  }
}

export function drawHalo(ctx, x, y, radius, color = PALETTE.light) {
  ctx.fillStyle = dither(ctx, color, HALO_OUTER_DENSITY);
  fillDisc(ctx, x, y, snap(radius));
  ctx.fillStyle = dither(ctx, color, HALO_INNER_DENSITY);
  fillDisc(ctx, x, y, snap(radius * HALO_INNER_SHARE));
}

export function fillPanel(ctx, { x, y, width, height, color, edge = PALETTE.lead }) {
  ctx.fillStyle = edge;
  ctx.fillRect(snap(x) - PIXEL, snap(y) - PIXEL, snap(width) + 2 * PIXEL, snap(height) + 2 * PIXEL);
  ctx.fillStyle = color;
  ctx.fillRect(snap(x), snap(y), snap(width), snap(height));
}

function drawSegmentLines(ctx, x, y, width, height) {
  ctx.fillStyle = PALETTE.lead;
  for (let line = METER_SEGMENT; line < width; line += METER_SEGMENT) {
    ctx.fillRect(x + line, y, PIXEL, height);
  }
}

export function drawMeter(ctx, { x, y, width, height, fraction, color, track = METER_TRACK }) {
  const frame = { x: snap(x), y: snap(y), width: snap(width), height: snap(height) };
  fillPanel(ctx, { ...frame, color: track });
  ctx.fillStyle = color;
  ctx.fillRect(frame.x, frame.y, snap(frame.width * fraction), frame.height);
  drawSegmentLines(ctx, frame.x, frame.y, frame.width, frame.height);
}

export function drawSecondsLeft(ctx, secondsLeft, totalSeconds) {
  const remaining = Math.max(secondsLeft, 0);
  const color = remaining <= TIMER_URGENT_SECONDS ? TIMER_URGENT_COLOR : TIMER_CALM_COLOR;
  const size = TIMER.halfSize * 2;
  const left = TIMER.x - TIMER.halfSize;
  const top = TIMER.y - TIMER.halfSize;
  const drained = snap(size * (1 - remaining / totalSeconds));
  fillPanel(ctx, { x: left, y: top, width: size, height: size, color: METER_TRACK, edge: color });
  ctx.fillStyle = TIMER_GLASS;
  ctx.fillRect(snap(left), snap(top) + drained, snap(size), snap(size) - drained);
  drawText(ctx, String(Math.ceil(remaining)), TIMER.x, TIMER.y, color);
}

export function drawLanes(ctx) {
  PLAYER_COLORS.forEach((edge, player) => {
    fillPanel(ctx, {
      x: LANE.left + PIXEL,
      y: laneY(player) - LANE.halfHeight + PIXEL,
      width: LANE_WIDTH - 2 * PIXEL,
      height: 2 * (LANE.halfHeight - PIXEL),
      color: LANE.glass,
      edge,
    });
  });
}

export function drawPlayerLabels(ctx) {
  PLAYER_NAMES.forEach((name, player) => {
    drawText(ctx, name, LABEL_X, laneY(player) + LABEL_OFFSET_Y, PLAYER_COLORS[player]);
  });
}

export function drawHeading(ctx, words, color = WORD_COLORS.heading) {
  drawText(ctx, words, HEADING.x, HEADING.y, color);
}

export function drawLaneCaption(ctx, player, words, color = WORD_COLORS.hint) {
  drawText(ctx, words, CAPTION.x, laneY(player) + CAPTION.offsetY, color);
}

function scorePanesInARow(count) {
  return count > SCORE_PANES.mostInOneRow ? Math.ceil(count / 2) : count;
}

export function drawScorePanes(ctx, player, { count, lit, edge = PALETTE.lead }) {
  const inARow = scorePanesInARow(count);
  const top = laneY(player) + SCORE_PANES.offsetY - SCORE_PANES.size / 2;
  for (let pane = 0; pane < count; pane += 1) {
    fillPanel(ctx, {
      x: SCORE_PANES.left + (pane % inARow) * SCORE_PANES.spacing,
      y: top + Math.floor(pane / inARow) * SCORE_PANES.spacing,
      width: SCORE_PANES.size,
      height: SCORE_PANES.size,
      color: pane < lit ? PLAYER_COLORS[player] : UNLIT_PANE_COLOR,
      edge,
    });
  }
}
