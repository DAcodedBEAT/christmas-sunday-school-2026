export const BAYER_ORDER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const BAYER_CELLS = 4;

export function bayerRank(x, y) {
  return BAYER_ORDER[(y % BAYER_CELLS) * BAYER_CELLS + (x % BAYER_CELLS)];
}
