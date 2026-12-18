import { clamp } from "../scoring.js";

const CATCH_UP_PER_SHARE_BEHIND = 1.5;
const RESTING_ENERGY = 0.05;
const STRIDING_ENERGY = 0.45;

export function shakeEffort(energy) {
  return clamp((energy - RESTING_ENERGY) / (STRIDING_ENERGY - RESTING_ENERGY), 0, 1);
}

export function lerp(from, to, share) {
  return from + (to - from) * share;
}

export function catchUpShare(gap, roadLength, { limit, deadBand = 0 }) {
  return clamp((CATCH_UP_PER_SHARE_BEHIND * (gap - deadBand)) / roadLength, 0, limit);
}
