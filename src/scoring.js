export const BOTH = "both";
export const NONE = "none";

export const DOUBLE_GOLD = "double0";
export const DOUBLE_BLUE = "double1";
export const DOUBLE_RESULT_FOR_SEAT = [DOUBLE_GOLD, DOUBLE_BLUE];

const WINNERS_FOR_RESULT = {
  0: [0],
  1: [1],
  [BOTH]: [0, 1],
  [NONE]: [],
  [DOUBLE_GOLD]: [0, 0],
  [DOUBLE_BLUE]: [1, 1],
};

export function winnersOf(result) {
  return WINNERS_FOR_RESULT[result] ?? [];
}

export function losingSeats(result) {
  const winners = [...new Set(winnersOf(result))];
  return winners.length === 1 ? [1 - winners[0]] : [];
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function higherScore(scores, tieMargin = 0) {
  const difference = scores[0] - scores[1];
  if (Math.abs(difference) <= tieMargin) return BOTH;
  return difference > 0 ? 0 : 1;
}

export function higherScoreIfAnyoneScored(scores, tieMargin = 0) {
  return Math.max(...scores) > 0 ? higherScore(scores, tieMargin) : NONE;
}

export function lowerScore(scores, tieMargin = 0) {
  return higherScore([scores[1], scores[0]], tieMargin);
}

export function decayed(value, seconds, halfLifeSeconds) {
  return value * 0.5 ** (seconds / halfLifeSeconds);
}
