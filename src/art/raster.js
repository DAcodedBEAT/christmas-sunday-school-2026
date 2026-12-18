import { PALETTE } from "./palette.js";
import { spritePixels } from "./pixels.js";

const OPAQUE = 255;
const canvases = new Map();
const bytesByColor = new Map();

export function channels(hex) {
  return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
}

function opaqueBytes(color) {
  if (!bytesByColor.has(color)) bytesByColor.set(color, [...channels(PALETTE[color]), OPAQUE]);
  return bytesByColor.get(color);
}

export function canvasOf({ width, height, cells }) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(width, height);
  cells.forEach((color, index) => {
    if (color !== null) image.data.set(opaqueBytes(color), index * 4);
  });
  ctx.putImageData(image, 0, 0);
  return canvas;
}

export function remembered(key, make) {
  if (!canvases.has(key)) canvases.set(key, make());
  return canvases.get(key);
}

export function spriteCanvas(id) {
  return remembered(`sprite:${id}`, () => canvasOf(spritePixels(id)));
}

export function spriteElement(id, className) {
  const source = spriteCanvas(id);
  const copy = document.createElement("canvas");
  copy.width = source.width;
  copy.height = source.height;
  copy.getContext("2d").drawImage(source, 0, 0);
  copy.className = `sprite ${className}`;
  copy.style.setProperty("--w", source.width);
  return copy;
}
