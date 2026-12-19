import { createGrid } from "../art/grid.js";
import { WINDOW } from "../art/windows.js";
import { WINDOW_AT, recessedWallPixels } from "../backdrop.js";
import { SHAFTS, SHAFT_GLOW, motesAt, shaftPixels, shaftShiftAt } from "./light.js";

export const DEPTHS = {
  far: { parallax: 1 },
  mid: { parallax: 0.67 },
  near: { parallax: 0.34 },
  wall: { parallax: 0 },
  foreground: { parallax: -0.34 },
};
export const GLASS_DEPTHS = ["far", "mid", "near"];

const DEPTH_OF_ROLE = { star: "far", moon: "far", spark: "far", town: "mid" };
const STANDING_DEPTH = "near";
const BACKING_COLOR = "lead";
const MOTE_COLOR = "light";
const MOTE_FIELD = { left: 14, top: 40, width: 72, height: 96 };

const grids = new Map();

function kept(key, make) {
  if (!grids.has(key)) grids.set(key, make());
  return grids.get(key);
}

function wholePixels(value) {
  return Math.round(value) || 0;
}

export function layerOffset(depth, { cx, cy }) {
  const { parallax } = DEPTHS[depth];
  return { dx: wholePixels(parallax * cx), dy: wholePixels(parallax * cy) };
}

export function depthOfRole(role) {
  return DEPTH_OF_ROLE[role] ?? STANDING_DEPTH;
}

function placer(depth, { wallX, camera }) {
  const { dx, dy } = layerOffset(depth, camera);
  const left = WINDOW_AT.left + wallX + dx;
  const top = WINDOW_AT.top + dy;
  return (card) => ({ ...card, left: left + card.left, top: top + card.top });
}

function backing() {
  const grid = kept("backing", () => createGrid(WINDOW.width, WINDOW.height, BACKING_COLOR));
  return { key: "backing", grid, left: 0, top: 0 };
}

function glassLayer(sceneId, depth, grid) {
  return { key: `glass:${sceneId}:${depth}`, grid, left: 0, top: 0 };
}

function shaftCards(sceneId, star, seconds, calmMotion) {
  const shift = shaftShiftAt(seconds, { calmMotion });
  return SHAFTS.map((shaft, index) => {
    const key = `shaft:${sceneId}:${index}`;
    const grid = kept(key, () => shaftPixels(shaft, star, WINDOW));
    return { key, grid, left: shift, top: 0, glow: SHAFT_GLOW };
  });
}

function moteCards(seconds, calmMotion, count) {
  const grid = kept("mote", () => createGrid(1, 1, MOTE_COLOR));
  return motesAt(seconds, MOTE_FIELD, { calmMotion, count }).map(({ x, y }) => ({
    key: "mote",
    grid,
    left: x,
    top: y,
  }));
}

function wallCard(wallX) {
  return { key: "wall", grid: kept("wall", recessedWallPixels), left: wallX, top: 0 };
}

function glassAndCards(view, depth, index) {
  const { sceneId, stage } = view;
  const place = placer(depth, view);
  const standsHere = ({ role }) => depthOfRole(role) === depth;
  const shadows = depth === STANDING_DEPTH ? stage.shadows : [];
  const light =
    depth === STANDING_DEPTH && view.light
      ? shaftCards(sceneId, stage.star, view.lightSeconds, view.calmMotion)
      : [];
  return [
    glassLayer(sceneId, depth, stage.layers[index]),
    ...light,
    ...shadows,
    ...stage.figures.filter(standsHere),
  ].map(place);
}

function foreground(view) {
  if (!view.light) return [];
  return moteCards(view.lightSeconds, view.calmMotion, view.moteCount).map(
    placer("foreground", view),
  );
}

export function windowItems(view) {
  return [
    placer("wall", view)(backing()),
    ...GLASS_DEPTHS.slice(0, view.stage.layers.length).flatMap((depth, index) =>
      glassAndCards(view, depth, index),
    ),
    ...foreground(view),
    wallCard(view.wallX),
  ];
}

export function itemsKey(items) {
  return items.map(({ key, left, top }) => `${key}@${left},${top}`).join("|");
}
