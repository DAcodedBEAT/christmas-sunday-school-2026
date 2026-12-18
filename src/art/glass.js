import { createGrid, forEachCell, isInside, setCell } from "./grid.js";

const LEAD = "lead";
const FULL_TURN = Math.PI * 2;
const NEARBY_CELLS = [-1, 0, 1];
const SEED_MARGIN = 0.15;

export function createGlass(width, height) {
  const panes = createGrid(width, height, 0);
  const colors = [null];

  function newPane(color) {
    colors.push(color);
    return colors.length - 1;
  }

  function fill(covers, paneAt) {
    forEachCell(panes, (x, y) => {
      if (covers(x, y)) setCell(panes, x, y, paneAt(x, y));
    });
  }

  function pane(color, covers) {
    const id = newPane(color);
    fill(covers, () => id);
  }

  function shatter(covers, { cell, colorAt, random }) {
    const seeds = new Map();
    const seedIn = (column, row) => {
      const key = `${column},${row}`;
      if (!seeds.has(key)) {
        const spread = () => SEED_MARGIN + random() * (1 - 2 * SEED_MARGIN);
        const seed = { x: (column + spread()) * cell, y: (row + spread()) * cell };
        seeds.set(key, { ...seed, id: newPane(colorAt(seed.x, seed.y)) });
      }
      return seeds.get(key);
    };
    const columns = Math.ceil(width / cell);
    const rows = Math.ceil(height / cell);
    for (let row = -1; row <= rows; row += 1) {
      for (let column = -1; column <= columns; column += 1) seedIn(column, row);
    }
    const nearestSeed = (x, y) => {
      const candidates = NEARBY_CELLS.flatMap((dy) =>
        NEARBY_CELLS.map((dx) => seedIn(Math.floor(x / cell) + dx, Math.floor(y / cell) + dy)),
      );
      const distance = (seed) => (seed.x - x) ** 2 + (seed.y - y) ** 2;
      return candidates.reduce((best, seed) => (distance(seed) < distance(best) ? seed : best));
    };
    fill(covers, (x, y) => nearestSeed(x + 0.5, y + 0.5).id);
  }

  function rays(covers, { center: [centerX, centerY], sectors, rings, colorAt }) {
    const ids = new Map();
    const ringOf = (distance) => {
      const ring = rings.findIndex((radius) => distance < radius);
      return ring === -1 ? rings.length : ring;
    };
    const paneAt = (x, y) => {
      const ring = ringOf(Math.hypot(x + 0.5 - centerX, y + 0.5 - centerY));
      const turn = Math.atan2(y + 0.5 - centerY, x + 0.5 - centerX) / FULL_TURN + 1;
      const sector = Math.floor((turn + (ring % 2) / (2 * sectors)) * sectors) % sectors;
      const key = ring * sectors + sector;
      if (!ids.has(key)) ids.set(key, newPane(colorAt(ring, sector)));
      return ids.get(key);
    };
    fill(covers, paneAt);
  }

  function paneId(x, y) {
    return isInside(panes, x, y) ? panes.cells[y * width + x] : 0;
  }

  function isLead(x, y) {
    const id = paneId(x, y);
    const right = paneId(x + 1, y);
    const under = paneId(x, y + 1);
    return (right !== 0 && right !== id) || (under !== 0 && under !== id);
  }

  function leaded() {
    const grid = createGrid(width, height);
    forEachCell(panes, (x, y, id) => {
      if (id !== 0) setCell(grid, x, y, isLead(x, y) ? LEAD : colors[id]);
    });
    return grid;
  }

  return { pane, shatter, rays, leaded };
}
