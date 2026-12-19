import { DOUBLE_RESULT_FOR_SEAT, NONE } from "./scoring.js";
import { starsPerSeat } from "./scoreboard.js";

const STAR_GAP_FOR_DOUBLE = 2;

export function trailingSeat(earlierResults) {
  const [gold, blue] = starsPerSeat(earlierResults);
  if (blue - gold >= STAR_GAP_FOR_DOUBLE) return 0;
  if (gold - blue >= STAR_GAP_FOR_DOUBLE) return 1;
  return NONE;
}

export function countedResult(result, trailing) {
  return trailing !== NONE && result === trailing ? DOUBLE_RESULT_FOR_SEAT[trailing] : result;
}
