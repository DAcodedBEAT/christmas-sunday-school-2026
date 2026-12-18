import { PIXEL, snap } from "./stage.js";

const GRAVITY = 420;
const DRAG_PER_SECOND = 0.35;
const MOST_PARTICLES = 220;
const FULL_TURN = Math.PI * 2;
const SIZE_PER_ARM_PIXEL = 7;

function between(random, low, high) {
  return low + random() * (high - low);
}

export function createParticles({ random = Math.random } = {}) {
  let alive = [];

  function spark({ x, y, colors, speed, lifetime, spread = FULL_TURN, heading = 0 }) {
    const angle = heading + (random() - 0.5) * spread;
    const pace = between(random, speed * 0.35, speed);
    return {
      x,
      y,
      velocityX: Math.cos(angle) * pace,
      velocityY: Math.sin(angle) * pace,
      size: between(random, 7, 18),
      color: colors[Math.floor(random() * colors.length)],
      age: 0,
      lifetime: between(random, lifetime * 0.6, lifetime),
    };
  }

  function burst({ count, ...shape }) {
    const room = Math.max(MOST_PARTICLES - alive.length, 0);
    const added = Array.from({ length: Math.min(count, room) }, () => spark(shape));
    alive = [...alive, ...added];
  }

  function move(particle, dt) {
    const drag = DRAG_PER_SECOND ** dt;
    particle.velocityX *= drag;
    particle.velocityY = particle.velocityY * drag + GRAVITY * dt;
    particle.x += particle.velocityX * dt;
    particle.y += particle.velocityY * dt;
    particle.age += dt;
  }

  function update(dt) {
    alive.forEach((particle) => move(particle, dt));
    alive = alive.filter((particle) => particle.age < particle.lifetime);
  }

  function drawSparkle(ctx, { x, y, size, color, age, lifetime }) {
    const fading = 1 - age / lifetime;
    const arm = Math.ceil((size / SIZE_PER_ARM_PIXEL) * fading) * PIXEL;
    const left = snap(x);
    const top = snap(y);
    ctx.fillStyle = color;
    ctx.fillRect(left - arm, top, 2 * arm + PIXEL, PIXEL);
    ctx.fillRect(left, top - arm, PIXEL, 2 * arm + PIXEL);
  }

  function draw(ctx) {
    alive.forEach((particle) => drawSparkle(ctx, particle));
  }

  return { burst, update, draw, count: () => alive.length };
}
