import { createGrid, forEachCell, setCell } from "../art/grid.js";
import { seededRandom } from "../art/random.js";

export const SHAFTS = [
  { slope: -0.42, width: 6, widening: 0.05 },
  { slope: 0.16, width: 4, widening: 0.04 },
];
export const SHAFT_GLOW = 0.28;

export const SHAFT_STARTS_BELOW_STAR = 18;
export const SHAFT_ENDS_BELOW_STAR = 80;
const SHAFT_COLOR = "light";
const SHAFT_SHIFTS = [0, 1, 0, -1];
const SHAFT_STEP_SECONDS = 1.4;
const MOTE_COUNT = 6;
const MOTES_PER_STAR = 2;
const MOST_MOTES = 30;
const MOTE_SEED = 7;
const MOTE_RISE_SECONDS_PER_PIXEL = 0.7;
const MOTE_DRIFT_STEP_SECONDS = 1.05;
const MOTE_DRIFTS = [0, 1, 1, 0, -1, -1];

function insideShaft({ slope, width, widening }, [starX, starY], x, y) {
  const fall = y - starY;
  if (fall < SHAFT_STARTS_BELOW_STAR || fall > SHAFT_ENDS_BELOW_STAR) return false;
  const center = starX + slope * fall;
  return Math.abs(x + 0.5 - center) <= (width + widening * fall) / 2;
}

export function shaftPixels(shaft, star, { width, height }) {
  const grid = createGrid(width, height);
  forEachCell(grid, (x, y) => {
    if (insideShaft(shaft, star, x, y)) setCell(grid, x, y, SHAFT_COLOR);
  });
  return grid;
}

export function shaftShiftAt(seconds, { calmMotion = false } = {}) {
  if (calmMotion || !Number.isFinite(seconds) || seconds <= 0) return 0;
  return SHAFT_SHIFTS[Math.floor(seconds / SHAFT_STEP_SECONDS) % SHAFT_SHIFTS.length];
}

function moteHomes({ left, top, width, height }, count) {
  const random = seededRandom(MOTE_SEED);
  return Array.from({ length: count }, (_, turn) => ({
    x: left + Math.floor(random() * width),
    y: top + Math.floor(random() * height),
    turn,
  }));
}

function driftedMote({ x, y, turn }, seconds, { top, height }) {
  const risen = Math.floor(seconds / MOTE_RISE_SECONDS_PER_PIXEL);
  const drift = Math.floor(seconds / MOTE_DRIFT_STEP_SECONDS) + turn;
  return {
    x: x + MOTE_DRIFTS[drift % MOTE_DRIFTS.length],
    y: top + ((((y - top - risen) % height) + height) % height),
  };
}

export function moteCountFor(starsEarned) {
  return Math.min(MOTE_COUNT + MOTES_PER_STAR * Math.max(0, starsEarned || 0), MOST_MOTES);
}

export function motesAt(seconds, bounds, { calmMotion = false, count = MOTE_COUNT } = {}) {
  const elapsed = calmMotion || !Number.isFinite(seconds) ? 0 : Math.max(seconds, 0);
  return moteHomes(bounds, count).map((home) => driftedMote(home, elapsed, bounds));
}
