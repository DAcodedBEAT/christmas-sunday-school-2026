import { poseAt } from "../art/actor.js";
import { drawActor } from "../art/actor-draw.js";
import { spritePixels } from "../art/pixels.js";
import { PIXEL } from "../stage.js";

const CALM_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const calmMotion = globalThis.matchMedia?.(CALM_MOTION_QUERY).matches ?? false;

export function castPose({ x, feet, ...actor }, clocks = 0) {
  const placed = { ...actor, x: Math.round(x / PIXEL), y: Math.round(feet / PIXEL) };
  return poseAt(placed, clocks, { calmMotion });
}

export function drawPose(ctx, pose) {
  drawActor(ctx, pose, PIXEL);
}

export function drawCast(ctx, actor, clocks) {
  drawPose(ctx, castPose(actor, clocks));
}

export function feetBelow(sprite, centreY, scale = 1) {
  return centreY + (spritePixels(sprite).height * PIXEL * scale) / 2;
}

export function liftOf(pose, feet) {
  return feet - pose.y * PIXEL;
}
