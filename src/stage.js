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

const DITHER_ORDER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const DITHER_CELLS = 4;
const HALO_INNER_SHARE = 0.55;
const HALO_OUTER_DENSITY = 0.25;
const HALO_INNER_DENSITY = 0.5;

const METER_TRACK = PALETTE.unlitDark;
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

function drawPixels(ctx, canvas, left, top) {
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(canvas, snap(left), snap(top), canvas.width * PIXEL, canvas.height * PIXEL);
}

export function drawSprite(ctx, id, x, y) {
  const sprite = spriteCanvas(id);
  drawPixels(ctx, sprite, x - (sprite.width * PIXEL) / 2, y - (sprite.height * PIXEL) / 2);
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
