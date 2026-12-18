const GRAVITY = 420;
const DRAG_PER_SECOND = 0.35;
const MOST_PARTICLES = 220;
const FULL_TURN = Math.PI * 2;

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
    const reach = size * (0.5 + 0.5 * fading);
    const waist = reach * 0.28;
    ctx.globalAlpha = fading;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - reach);
    ctx.quadraticCurveTo(x + waist, y - waist, x + reach, y);
    ctx.quadraticCurveTo(x + waist, y + waist, x, y + reach);
    ctx.quadraticCurveTo(x - waist, y + waist, x - reach, y);
    ctx.quadraticCurveTo(x - waist, y - waist, x, y - reach);
    ctx.fill();
  }

  function draw(ctx) {
    alive.forEach((particle) => drawSparkle(ctx, particle));
    ctx.globalAlpha = 1;
  }

  return { burst, update, draw, count: () => alive.length };
}
