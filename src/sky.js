import { STAGE } from "./stage.js";

const STAR_COUNT = 150;
const HORIZON_Y = 790;
const BRIGHT_STAR_SHARE = 0.12;
const STAR_TINTS = ["255, 255, 255", "206, 222, 255", "255, 236, 190"];
const FLARE_LENGTH = 5;
const FAR_HILL_COLOR = "#101a45";
const NEAR_HILL_COLOR = "#0a1030";
const FULL_TURN = Math.PI * 2;

export function seededRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function between(random, low, high) {
  return low + random() * (high - low);
}

export function createSkyStars(random, count = STAR_COUNT) {
  return Array.from({ length: count }, () => {
    const bright = random() < BRIGHT_STAR_SHARE;
    return {
      x: random() * STAGE.width,
      y: random() ** 1.4 * HORIZON_Y,
      radius: bright ? between(random, 2.2, 3.2) : between(random, 0.8, 2),
      glow: bright ? between(random, 0.75, 0.95) : between(random, 0.25, 0.6),
      twinkleDepth: between(random, 0.15, 0.45),
      twinkleSpeed: between(random, 0.5, 1.6),
      twinklePhase: random() * FULL_TURN,
      tint: STAR_TINTS[Math.floor(random() * STAR_TINTS.length)],
      bright,
    };
  });
}

function starOpacity(star, seconds) {
  const wave = Math.sin(seconds * star.twinkleSpeed + star.twinklePhase);
  return star.glow * (1 - star.twinkleDepth * (0.5 + 0.5 * wave));
}

function drawStar(ctx, star, seconds) {
  const { x, y, radius } = star;
  ctx.fillStyle = `rgba(${star.tint}, ${starOpacity(star, seconds).toFixed(3)})`;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  if (!star.bright) return;
  ctx.fillRect(x - radius - FLARE_LENGTH, y - 0.5, (radius + FLARE_LENGTH) * 2, 1);
  ctx.fillRect(x - 0.5, y - radius - FLARE_LENGTH, 1, (radius + FLARE_LENGTH) * 2);
}

function drawHill(ctx, color, centerX, halfWidth, height) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(centerX, STAGE.height, halfWidth, height, 0, Math.PI, 0);
  ctx.fill();
}

function drawHills(ctx) {
  drawHill(ctx, FAR_HILL_COLOR, 1050, 900, 150);
  drawHill(ctx, FAR_HILL_COLOR, 150, 500, 120);
  drawHill(ctx, NEAR_HILL_COLOR, 400, 700, 100);
  drawHill(ctx, NEAR_HILL_COLOR, 1300, 620, 118);
}

export function createSky(random = seededRandom(2024)) {
  const stars = createSkyStars(random);

  function draw(ctx, seconds) {
    ctx.clearRect(0, 0, STAGE.width, STAGE.height);
    stars.forEach((star) => drawStar(ctx, star, seconds));
    drawHills(ctx);
  }

  return { draw };
}
