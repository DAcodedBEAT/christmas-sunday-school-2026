import { bayerRank } from "./bayer.js";
import { cellAt, createGrid, forEachCell, setCell } from "./grid.js";
import { spritePixels } from "./pixels.js";
import { ellipse } from "./shapes.js";

const EDGE_ON_COLOR = "lead";
const SHADOW_COLOR = "lead";
const SHADOW_ROWS = 3;

export const SHADOW_ROWS_BEHIND_FEET = 1;
const BEND_ROW_SHARE = 0.35;

function indices(count) {
  return Array.from({ length: count }, (_, index) => index);
}

function keptColumns(width, share) {
  const kept = Math.max(1, Math.round(width * share));
  if (kept === 1) return [Math.floor(width / 2)];
  return indices(kept).map((column) => Math.round((column * (width - 1)) / (kept - 1)));
}

function squashedRows(rows, squash) {
  const bend = Math.floor(rows.length * BEND_ROW_SHARE);
  if (squash >= 0) return rows.toSpliced(bend, squash);
  return rows.toSpliced(bend, 0, ...Array.from({ length: -squash }, () => rows[bend]));
}

function sampled(grid, columns, rows) {
  const result = createGrid(columns.length, rows.length);
  rows.forEach((sourceY, y) =>
    columns.forEach((sourceX, x) => setCell(result, x, y, cellAt(grid, sourceX, sourceY))),
  );
  return result;
}

function leaning(grid, lean) {
  const reach = Math.abs(lean);
  const result = createGrid(grid.width + 2 * reach, grid.height);
  forEachCell(grid, (x, y, color) => {
    const shift = Math.round(lean * (1 - y / Math.max(grid.height - 1, 1)));
    if (color !== null) setCell(result, x + reach + shift, y, color);
  });
  return result;
}

function edgeOn(grid) {
  return { ...grid, cells: grid.cells.map((color) => (color === null ? null : EDGE_ON_COLOR)) };
}

export function poseKey({ sprite, scaleX, scaleY, flipped, squash, lean, rows }) {
  return [sprite, scaleX / scaleY, flipped, squash, lean, rows].join(":");
}

export function posedPixels({ sprite, scaleX, scaleY, flipped, squash, lean, rows }) {
  const drawn = spritePixels(sprite);
  const narrowing = scaleX / scaleY;
  const columns = keptColumns(drawn.width, narrowing);
  const shownRows = squashedRows(indices(drawn.height), squash).slice(0, rows ?? Infinity);
  const turned = sampled(drawn, flipped ? columns.toReversed() : columns, shownRows);
  return leaning(narrowing === 0 ? edgeOn(turned) : turned, lean);
}

export function shadowPixels({ halfWidth, dots }) {
  const width = 2 * halfWidth + 1;
  const covers = ellipse(width / 2, SHADOW_ROWS / 2, width / 2, SHADOW_ROWS / 2);
  const shadow = createGrid(width, SHADOW_ROWS);
  forEachCell(shadow, (x, y) => {
    if (covers(x, y) && bayerRank(x, y) < dots) setCell(shadow, x, y, SHADOW_COLOR);
  });
  return shadow;
}
