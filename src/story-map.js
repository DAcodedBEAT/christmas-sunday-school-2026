import { createGrid, setCell, forEachCell, cellAt } from "./art/grid.js";
import { ellipse, polygon } from "./art/shapes.js";

export const MAP_SIZE = { width: 72, height: 62 };
const DOT_SPACING = 4;
const STAR_ROWS = ["...L...", "..LLL..", "LLLgLLL", "..LLL..", "...L..."];
const STAR_COLORS = { L: "light", g: "gold" };
const SEA_WAVE_EVERY = 7;
const COAST = [
  [36, 0],
  [72, 0],
  [72, 62],
  [0, 62],
  [0, 48],
  [18, 46],
  [28, 40],
  [32, 26],
  [34, 12],
];
const GREEN_PATCHES = [ellipse(52, 10, 11, 8), ellipse(38, 30, 9, 9)];

export const LOCATIONS = {
  nazareth: { name: "Nazareth", x: 50, y: 8 },
  judea: { name: "Hill country of Judea", x: 38, y: 28 },
  road: { name: "The road to Bethlehem", x: 50, y: 22 },
  jerusalem: { name: "Jerusalem", x: 43, y: 34 },
  bethlehem: { name: "Bethlehem", x: 48, y: 42 },
  fields: { name: "Fields near Bethlehem", x: 56, y: 46 },
  egypt: { name: "Egypt", x: 14, y: 56 },
};

export const BEAT_LOCATIONS = {
  zechariah: "jerusalem",
  gabriel: "nazareth",
  visit: "judea",
  joseph: "nazareth",
  journey: "road",
  birth: "bethlehem",
  shepherds: "fields",
  temple: "jerusalem",
  jerusalem: "jerusalem",
  magi: "bethlehem",
  egypt: "egypt",
};

const isLand = polygon(COAST);

function terrainColor(x, y) {
  if (!isLand(x, y)) return (x + 2 * y) % SEA_WAVE_EVERY === 0 ? "night3" : "night2";
  return GREEN_PATCHES.some((patch) => patch(x, y)) ? "green2" : "amber1";
}

function shoreline(grid) {
  const shore = [];
  forEachCell(grid, (x, y, color) => {
    const wet = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ].some(([dx, dy]) => cellAt(grid, x + dx, y + dy)?.startsWith("night"));
    if (!color.startsWith("night") && wet) shore.push([x, y]);
  });
  shore.forEach(([x, y]) => setCell(grid, x, y, "amber2"));
}

export function terrainPixels() {
  const grid = createGrid(MAP_SIZE.width, MAP_SIZE.height);
  forEachCell(grid, (x, y) => setCell(grid, x, y, terrainColor(x, y)));
  shoreline(grid);
  return grid;
}

export function starPixels() {
  const grid = createGrid(STAR_ROWS[0].length, STAR_ROWS.length);
  STAR_ROWS.forEach((row, y) =>
    [...row].forEach((letter, x) => setCell(grid, x, y, STAR_COLORS[letter] ?? null)),
  );
  return grid;
}

function placesOfBeats(beats) {
  return beats.map(({ id }) => LOCATIONS[BEAT_LOCATIONS[id]]);
}

function dotsBetween(from, to) {
  const steps = Math.max(1, Math.round(Math.hypot(to.x - from.x, to.y - from.y) / DOT_SPACING));
  return Array.from({ length: steps + 1 }, (_, step) => ({
    x: Math.round(from.x + ((to.x - from.x) * step) / steps),
    y: Math.round(from.y + ((to.y - from.y) * step) / steps),
  }));
}

function routeDots(places, currentBeatIndex) {
  const dots = new Map();
  places.slice(1).forEach((to, index) => {
    const from = places[index];
    if (from === to) return;
    const travelled = index + 1 <= currentBeatIndex;
    dotsBetween(from, to).forEach(({ x, y }) => {
      const key = `${x},${y}`;
      dots.set(key, { x, y, travelled: travelled || dots.get(key)?.travelled === true });
    });
  });
  return [...dots.values()];
}

export function mapPlan(beats, currentBeatIndex) {
  const places = placesOfBeats(beats);
  const current = places[currentBeatIndex];
  const next = places.slice(currentBeatIndex + 1).find((place) => place !== current) ?? null;
  return {
    current,
    next,
    label: current.name,
    dots: routeDots(places, currentBeatIndex),
    places: [...new Set(places)],
  };
}
