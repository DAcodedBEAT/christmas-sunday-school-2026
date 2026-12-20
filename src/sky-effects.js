import { PALETTE } from "./art/palette.js";
import { PIXEL, PLAYER_COLORS, STAGE, drawCross } from "./stage.js";

const SIDE_WIDTH = 560;
const FLAKES_PER_SECOND = 3;
const FLAKE_FALL = { slowest: 60, fastest: 110 };
const FLAKE_ARMS = [1, 2];
const STAR_EVERY_SECONDS = 6;
const SHOOTING_STAR = {
  x: STAGE.width + 20,
  count: 9,
  speed: 1500,
  lifetime: 1.1,
  heading: Math.PI + 0.25,
  spread: 0.06,
  colors: [PALETTE.light, PALETTE.white],
};
const SKY_BAND = { top: 25, height: 130 };

const between = (random, low, high) => low + random() * (high - low);

export function createSnowfall({ random = Math.random } = {}) {
  let flakes = [];
  let owed = 0;

  function flake() {
    return {
      x: between(random, 0, SIDE_WIDTH),
      y: -PIXEL * 3,
      speed: between(random, FLAKE_FALL.slowest, FLAKE_FALL.fastest),
      arm: FLAKE_ARMS[Math.floor(random() * FLAKE_ARMS.length)] * PIXEL,
      color: PLAYER_COLORS[Math.floor(random() * PLAYER_COLORS.length)],
    };
  }

  function update(dt, falling) {
    if (!falling) {
      flakes = [];
      owed = 0;
      return;
    }
    owed += dt * FLAKES_PER_SECOND;
    const arrivals = Math.floor(owed);
    owed -= arrivals;
    flakes = [...flakes, ...Array.from({ length: arrivals }, flake)]
      .map((one) => ({ ...one, y: one.y + one.speed * dt }))
      .filter((one) => one.y < STAGE.height);
  }

  function draw(ctx) {
    flakes.forEach(({ x, y, arm, color }) => drawCross(ctx, { x, y }, color, arm));
  }

  return { update, draw, count: () => flakes.length };
}

export function createShootingStars({ random = Math.random } = {}) {
  let waited = 0;

  function update(dt, crossing) {
    if (!crossing) {
      waited = 0;
      return null;
    }
    waited += dt;
    if (waited < STAR_EVERY_SECONDS) return null;
    waited = 0;
    return { ...SHOOTING_STAR, y: between(random, SKY_BAND.top, SKY_BAND.top + SKY_BAND.height) };
  }

  return { update };
}
