import { cellAt, createGrid, flipped, forEachCell, mapCells, setCell } from "./grid.js";
import { LEGEND, unlit } from "./palette.js";
import { ANIMALS } from "./sprites/animals.js";
import { CRADLE } from "./sprites/cradle.js";
import { GIFTS } from "./sprites/gifts.js";
import { ICONS } from "./sprites/icons.js";
import { JOURNEY } from "./sprites/journey.js";
import { MARKERS } from "./sprites/markers.js";
import { PEOPLE } from "./sprites/people.js";
import { SYMBOLS } from "./sprites/symbols.js";
import { TEMPLE } from "./sprites/temple.js";
import { TRAVELLERS } from "./sprites/travellers.js";
import { THINGS } from "./sprites/things.js";
import { WATCH } from "./sprites/watch.js";

const OUTLINE = "lead";
const OUTLINE_WIDTH = 1;
const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

const DRAWINGS = {
  ...PEOPLE,
  ...ANIMALS,
  ...THINGS,
  ...ICONS,
  ...SYMBOLS,
  ...CRADLE,
  ...WATCH,
  ...JOURNEY,
  ...GIFTS,
  ...TEMPLE,
  ...MARKERS,
  ...TRAVELLERS,
};

const VARIANTS = {
  anna: { of: "mary", swaps: { 3: "V", R: "g", L: "." } },
  magusGreen: { of: "magus", swaps: { R: "g", V: "a" } },
  magusBlue: { of: "magus", swaps: { R: "3", V: "W" } },
  goldStar: { of: "spark", swaps: { L: "O" } },
  blueStar: { of: "spark", swaps: { L: "U" } },
  medallionGold: { of: "medallion", swaps: { L: "O" } },
  medallionBlue: { of: "medallion", swaps: { L: "U" } },
  sheepFacingLeft: { of: "sheep", faces: "left" },
  sheepOut: { of: "sheep", tone: "unlit" },
  sheepOutFacingLeft: { of: "sheep", faces: "left", tone: "unlit" },
  basketCarrier: { of: "mary", swaps: { 3: "G", R: "a", L: "." } },
  donkeyFacingLeft: { of: "donkey", faces: "left" },
  josephOut: { of: "josephAsleep", tone: "unlit" },
  shepherdOut: { of: "shepherd", tone: "unlit" },
};

const MIRRORED_FACINGS = ["left", "right"];

export const SPRITE_IDS = [...Object.keys(DRAWINGS), ...Object.keys(VARIANTS)];

function recipeFor(id) {
  return VARIANTS[id] ?? { of: id };
}

function painted(rows, swaps) {
  const width = Math.max(...rows.map((row) => row.length));
  const grid = createGrid(width + 2 * OUTLINE_WIDTH, rows.length + 2 * OUTLINE_WIDTH);
  rows.forEach((row, y) =>
    [...row].forEach((mark, x) => {
      setCell(grid, x + OUTLINE_WIDTH, y + OUTLINE_WIDTH, LEGEND[swaps[mark] ?? mark]);
    }),
  );
  return grid;
}

function touchesPaint(grid, x, y) {
  return NEIGHBOURS.some(([dx, dy]) => cellAt(grid, x + dx, y + dy) !== null);
}

function outlined(grid) {
  const result = { ...grid, cells: [...grid.cells] };
  forEachCell(grid, (x, y, color) => {
    if (color === null && touchesPaint(grid, x, y)) setCell(result, x, y, OUTLINE);
  });
  return result;
}

function drawnSprite(id) {
  const { of, swaps = {}, faces, tone } = recipeFor(id);
  const drawn = outlined(painted(DRAWINGS[of], swaps));
  const facing = MIRRORED_FACINGS.includes(faces) ? flipped(drawn) : drawn;
  return tone === "unlit" ? mapCells(facing, unlit) : facing;
}

const drawnSprites = new Map();

export function spritePixels(id) {
  if (!drawnSprites.has(id)) drawnSprites.set(id, drawnSprite(id));
  return drawnSprites.get(id);
}
