import assert from "node:assert/strict";
import { test } from "node:test";
import { cellAt } from "../src/art/grid.js";
import { spritePixels } from "../src/art/pixels.js";

const FIGURES = [
  "angel",
  "mary",
  "anna",
  "basketCarrier",
  "joseph",
  "josephAsleep",
  "shepherd",
  "watchShepherd",
  "magus",
  "magusGreen",
  "magusBlue",
  "elder",
  "elderLifting",
  "templeSimeon",
  "templeTraveler",
  "travelers",
];
const SKIN = "flesh";
const FIGURE_COLUMNS = { travelers: 21 };
const HEADCLOTH_ROWS = 8;

function rowHasSkin(grid, y, columns) {
  return Array.from({ length: columns }, (_, x) => cellAt(grid, x, y)).includes(SKIN);
}

function headRows(grid, columns) {
  const start = Array.from({ length: grid.height }, (_, y) => y).find((y) =>
    rowHasSkin(grid, y, columns),
  );
  if (start === undefined || start > HEADCLOTH_ROWS) return HEADCLOTH_ROWS;
  let end = start;
  while (end < grid.height && rowHasSkin(grid, end, columns)) end += 1;
  return end;
}

function isFeatureDot(grid, x, y) {
  const color = cellAt(grid, x, y);
  const left = cellAt(grid, x - 1, y);
  const right = cellAt(grid, x + 1, y);
  const framedByNeighbors = left === right && left !== color && left !== null && left !== "lead";
  const paintedNonSkin = color !== null && color !== SKIN && color !== "lead";
  return framedByNeighbors && paintedNonSkin;
}

function featurePixels(id) {
  const grid = spritePixels(id);
  const columns = FIGURE_COLUMNS[id] ?? grid.width;
  const rows = Array.from({ length: headRows(grid, columns) }, (_, y) => y);
  const inside = Array.from({ length: columns - 2 }, (_, index) => index + 1);
  return rows.flatMap((y) => inside.filter((x) => isFeatureDot(grid, x, y)).map((x) => [x, y]));
}

test("no figure has dots between neighbors in its head that could read as eyes or a nose", () => {
  const found = Object.fromEntries(FIGURES.map((id) => [id, featurePixels(id)]));
  const flagged = Object.fromEntries(Object.entries(found).filter(([, dots]) => dots.length > 0));
  assert.deepEqual(flagged, {});
});
