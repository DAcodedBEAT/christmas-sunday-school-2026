import { STAGE } from "./stage.js";

export const FLIGHT_SECONDS = 1;
export const TRAIL_SECONDS = 0.06;
export const TRAIL_LENGTH = 3;
const ARC_HEIGHT = 140;
const HALF_TURN = Math.PI;

function clamp(value, low, high) {
  return Math.min(Math.max(value, low), high);
}

function finiteOr(value, fallback) {
  return Number.isFinite(value) ? value : fallback;
}

function easeInOut(progress) {
  return progress * progress * (3 - 2 * progress);
}

function flightProgress(elapsed) {
  return clamp(finiteOr(elapsed, 0) / FLIGHT_SECONDS, 0, 1);
}

export function flightDone(elapsed) {
  return flightProgress(elapsed) >= 1;
}

export function advance(elapsed, dt) {
  return Math.max(finiteOr(elapsed, 0) + Math.max(finiteOr(dt, 0), 0), 0);
}

export function flightPosition({ from, to }, elapsed) {
  const eased = easeInOut(flightProgress(elapsed));
  const bulge = eased < 1 ? Math.sin(eased * HALF_TURN) * ARC_HEIGHT : 0;
  return {
    x: clamp(from.x + (to.x - from.x) * eased, 0, STAGE.width),
    y: clamp(from.y + (to.y - from.y) * eased - bulge, 0, STAGE.height),
  };
}
