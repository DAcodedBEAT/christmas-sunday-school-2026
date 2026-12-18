import { calmMotionWanted } from "../motion.js";
import { PALETTE } from "../art/palette.js";
import { PIXEL, snap } from "../stage.js";

const calmMotion = calmMotionWanted();
const TWINKLE_SECONDS = 2.4;
const STAR_SIZE = 2 * PIXEL;

export function twinkleAlpha(seconds, index, calm = calmMotion) {
  if (calm) return 0.8;
  const wave = Math.sin((seconds / TWINKLE_SECONDS + index * 0.37) * 2 * Math.PI);
  return 0.35 + 0.5 * (wave + 1) * 0.5;
}

export function drawTwinkles(ctx, stars, seconds) {
  ctx.save();
  ctx.fillStyle = PALETTE.light;
  stars.forEach(({ x, y }, index) => {
    ctx.globalAlpha = twinkleAlpha(seconds, index);
    ctx.fillRect(snap(x), snap(y), STAR_SIZE, STAR_SIZE);
  });
  ctx.restore();
}
