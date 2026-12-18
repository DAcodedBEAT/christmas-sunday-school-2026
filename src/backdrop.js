import { cellAt, createGrid, forEachCell, setCell } from "./art/grid.js";
import { PALETTE } from "./art/palette.js";
import { seededRandom } from "./art/random.js";
import { canvasOf, remembered } from "./art/raster.js";
import { WINDOW, isInsideWindow, sceneFor, windowPixels } from "./art/windows.js";

const WORLD = { width: 320, height: 180 };
const WINDOW_AT = { left: 6, top: 3 };

const BRICK = { width: 16, height: 8 };
const SURROUND = [
  { reach: 2, color: "stone" },
  { reach: 3, color: "lead" },
];
const SILL = { overhang: 4, height: 3, color: "stone" };
const WIPE = { bandHeight: 10, secondsPerRow: 0.035 };
const GLINT = { seconds: 0.6, count: 3, color: PALETTE.light };

export function sceneShown({ step }) {
  return step.kind === "duel" ? null : sceneFor(step);
}

export function rowsRevealed(secondsSinceChange) {
  return Math.min(Math.floor(secondsSinceChange / WIPE.secondsPerRow), WIPE.bandHeight);
}

function isMortar(x, y) {
  const course = Math.floor(y / BRICK.height);
  const shift = course % 2 === 0 ? 0 : BRICK.width / 2;
  return y % BRICK.height === 0 || (x + shift) % BRICK.width === 0;
}

function reachesWindow(x, y, reach) {
  for (let dy = -reach; dy <= reach; dy += 1) {
    for (let dx = -reach; dx <= reach; dx += 1) {
      if (isInsideWindow(x + dx, y + dy)) return true;
    }
  }
  return false;
}

function surroundColor(x, y) {
  return SURROUND.find(({ reach }) => reachesWindow(x, y, reach))?.color ?? null;
}

function isSill(x, y) {
  const below = y - WINDOW.height;
  return (
    below >= 0 && below < SILL.height && x >= -SILL.overhang && x < WINDOW.width + SILL.overhang
  );
}

function nicheColor(x, y) {
  if (isSill(x, y)) return SILL.color;
  return surroundColor(x, y);
}

export function wallPixels({ niche }) {
  const wall = createGrid(WORLD.width, WORLD.height);
  forEachCell(wall, (x, y) => {
    const framing = niche ? nicheColor(x - WINDOW_AT.left, y - WINDOW_AT.top) : null;
    setCell(wall, x, y, framing ?? (isMortar(x, y) ? "wallLight" : "wall"));
  });
  return wall;
}

function glassSpots(grid) {
  const spots = [];
  forEachCell(grid, (x, y, color) => {
    const plainPane = [-1, 1].every(
      (step) => cellAt(grid, x + step, y) === color && cellAt(grid, x, y + step) === color,
    );
    if (color !== null && color !== "lead" && plainPane) spots.push([x, y]);
  });
  return spots;
}

export function createBackdrop({ canvas, calmMotion }) {
  const ctx = canvas.getContext("2d");
  let scene = null;
  let previousScene = null;
  let secondsSinceChange = Infinity;
  let seconds = 0;
  let painted = "";

  const wall = (niche) => remembered(`wall:${niche}`, () => canvasOf(wallPixels({ niche })));
  const windowGrid = (id) => remembered(`windowGrid:${id}`, () => windowPixels(id));
  const windowCanvas = (id) => remembered(`window:${id}`, () => canvasOf(windowGrid(id)));
  const spotsOf = (id) => remembered(`spots:${id}`, () => glassSpots(windowGrid(id)));

  function follow(now) {
    const next = sceneShown(now);
    if (next === scene) return;
    previousScene = scene;
    scene = next;
    secondsSinceChange = calmMotion ? Infinity : 0;
  }

  function drawBands(source, rows) {
    for (let band = 0; band < WINDOW.height; band += WIPE.bandHeight) {
      const top = WINDOW_AT.top + band;
      ctx.drawImage(source, 0, band, WINDOW.width, rows, WINDOW_AT.left, top, WINDOW.width, rows);
    }
  }

  function drawWipe(revealed) {
    const outgoing = previousScene ?? scene;
    ctx.drawImage(windowCanvas(outgoing), WINDOW_AT.left, WINDOW_AT.top);
    if (revealed > 0) drawBands(windowCanvas(scene), revealed);
  }

  function drawGlints(tick) {
    const spots = spotsOf(scene);
    const random = seededRandom(tick + 1);
    ctx.fillStyle = GLINT.color;
    for (let glint = 0; glint < GLINT.count; glint += 1) {
      const [x, y] = spots[Math.floor(random() * spots.length)];
      ctx.fillRect(WINDOW_AT.left + x - 1, WINDOW_AT.top + y, 3, 1);
      ctx.fillRect(WINDOW_AT.left + x, WINDOW_AT.top + y - 1, 1, 3);
    }
  }

  function paint(revealed, glintTick) {
    ctx.drawImage(wall(scene !== null), 0, 0);
    if (scene === null) return;
    drawWipe(revealed);
    if (!calmMotion && revealed === WIPE.bandHeight) drawGlints(glintTick);
  }

  function draw(dt) {
    seconds += dt;
    secondsSinceChange += dt;
    const revealed = rowsRevealed(secondsSinceChange);
    const glintTick = Math.floor(seconds / GLINT.seconds);
    const wanted = `${scene}:${previousScene}:${revealed}:${glintTick}`;
    if (wanted === painted) return;
    painted = wanted;
    paint(revealed, glintTick);
  }

  return { follow, draw };
}
