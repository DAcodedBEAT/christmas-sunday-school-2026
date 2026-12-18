import { clamp } from "../scoring.js";

const CATCH_UP_PER_SHARE_BEHIND = 1.5;

export function lerp(from, to, share) {
  return from + (to - from) * share;
}

export function catchUpShare(gap, roadLength, { limit, deadBand = 0 }) {
  return clamp((CATCH_UP_PER_SHARE_BEHIND * (gap - deadBand)) / roadLength, 0, limit);
}
