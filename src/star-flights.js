import { PALETTE } from "./art/palette.js";
import { PIXEL, PLAYER_COLORS, STAGE, drawCross, laneY, snap } from "./stage.js";
import { TRAIL_LENGTH, TRAIL_SECONDS, advance, flightDone, flightPosition } from "./star-flight.js";

const LANE_START_X = STAGE.width / 2;
const CORE_PIXELS = 3;
const STAR_ARM = 4 * PIXEL;
const TRAIL_ARM = PIXEL;

function targetOf(canvas, row) {
  const stage = canvas.getBoundingClientRect();
  const box = row.getBoundingClientRect();
  if (stage.width === 0 || box.width === 0) return null;
  const scale = STAGE.width / stage.width;
  return {
    x: (box.left + box.width / 2 - stage.left) * scale,
    y: (box.top + box.height / 2 - stage.top) * scale,
  };
}

function drawStar(ctx, { x, y }, color, arm) {
  drawCross(ctx, { x, y }, color, arm);
  const left = snap(x);
  const top = snap(y);
  ctx.fillStyle = PALETTE.white;
  const core = Math.floor(CORE_PIXELS / 2) * PIXEL;
  ctx.fillRect(left - core, top - core, CORE_PIXELS * PIXEL, CORE_PIXELS * PIXEL);
}

export function createStarFlights({ canvas, row }) {
  let flying = [];

  function launch(player) {
    const to = targetOf(canvas, row);
    if (!to) return;
    const from = { x: LANE_START_X, y: laneY(player) };
    flying = [...flying, { path: { from, to }, color: PLAYER_COLORS[player], elapsed: 0 }];
  }

  function update(dt) {
    flying = flying
      .map((flight) => ({ ...flight, elapsed: advance(flight.elapsed, dt) }))
      .filter((flight) => !flightDone(flight.elapsed));
  }

  function draw(ctx) {
    flying.forEach(({ path, color, elapsed }) => {
      for (let step = TRAIL_LENGTH; step > 0; step -= 1) {
        const trail = flightPosition(path, elapsed - step * TRAIL_SECONDS);
        drawStar(ctx, trail, color, TRAIL_ARM);
      }
      drawStar(ctx, flightPosition(path, elapsed), color, STAR_ARM);
    });
  }

  return { launch, update, draw, count: () => flying.length };
}
