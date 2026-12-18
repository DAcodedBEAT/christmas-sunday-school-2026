import { PALETTE } from "./art/palette.js";
import { PLAYER_COLORS, STAGE, laneY } from "./stage.js";

const UP = -Math.PI / 2;
const DOWN = Math.PI / 2;
const HALF_TURN = Math.PI;
const MISS_COLORS = [PALETTE.ruby, PALETTE.stone];
const SHAPES = {
  good: { count: 6, speed: 380, lifetime: 0.7, heading: UP, spread: HALF_TURN },
  big: { count: 16, speed: 620, lifetime: 1.1 },
  bad: { count: 5, speed: 260, lifetime: 0.5, heading: DOWN, spread: HALF_TURN },
};

export function sparkleFor({ kind, player, x }) {
  const shape = SHAPES[kind];
  if (!shape || player === null || player === undefined) return null;
  const colors = kind === "bad" ? MISS_COLORS : [PLAYER_COLORS[player], PALETTE.light];
  return { ...shape, x: x ?? STAGE.width / 2, y: laneY(player), colors };
}
