import { SHADOW_ROWS_BEHIND_FEET, poseKey, posedPixels, shadowPixels } from "./actor-pixels.js";
import { canvasOf, remembered } from "./raster.js";

function poseCanvas(pose) {
  return remembered(`pose:${poseKey(pose)}`, () => canvasOf(posedPixels(pose)));
}

function shadowCanvas(shadow) {
  return remembered(`shadow:${shadow.halfWidth}:${shadow.dots}`, () =>
    canvasOf(shadowPixels(shadow)),
  );
}

function drawScaled(ctx, canvas, { centerX, top, size }) {
  const left = centerX - Math.floor(canvas.width / 2) * size;
  ctx.drawImage(canvas, left, top, canvas.width * size, canvas.height * size);
}

function drawShadow(ctx, { shadow, scaleY }, unit) {
  const size = scaleY * unit;
  drawScaled(ctx, shadowCanvas(shadow), {
    centerX: shadow.x * unit,
    top: shadow.y * unit - SHADOW_ROWS_BEHIND_FEET * size,
    size,
  });
}

function drawFigure(ctx, pose, unit) {
  const size = pose.scaleY * unit;
  const canvas = poseCanvas(pose);
  drawScaled(ctx, canvas, {
    centerX: pose.x * unit,
    top: pose.y * unit - canvas.height * size,
    size,
  });
}

export function drawActor(ctx, pose, unit = 1) {
  if (pose.hidden) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (pose.shadow) drawShadow(ctx, pose, unit);
  drawFigure(ctx, pose, unit);
  ctx.restore();
}
