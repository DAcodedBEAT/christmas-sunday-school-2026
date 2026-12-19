import { clamp } from "../scoring.js";

const CATCH_UP_PER_SHARE_BEHIND = 1.5;
const RESTING_ENERGY = 0.05;
const STRIDING_ENERGY = 0.45;
const EASED_ENERGY = 0.14;

export function shakeEffort(energy) {
  return clamp((energy - RESTING_ENERGY) / (STRIDING_ENERGY - RESTING_ENERGY), 0, 1);
}

export function easedEffort(energy) {
  return Math.sqrt(clamp((energy - RESTING_ENERGY) / (EASED_ENERGY - RESTING_ENERGY), 0, 1));
}

export function lerp(from, to, share) {
  return from + (to - from) * share;
}

export function catchUpShare(
  gap,
  roadLength,
  { limit, deadBand = 0, slope = CATCH_UP_PER_SHARE_BEHIND },
) {
  return clamp((slope * (gap - deadBand)) / roadLength, 0, limit);
}

export function rubberBand(
  margin,
  length,
  { limit, brake, deadBand = 0, slope = CATCH_UP_PER_SHARE_BEHIND },
) {
  const behind = catchUpShare(-margin, length, { limit, deadBand, slope });
  const ahead = catchUpShare(margin, length, { limit: brake, deadBand, slope });
  return 1 + behind - ahead;
}
