import assert from "node:assert/strict";
import { test } from "node:test";
import { createParticles } from "../src/particles.js";

const FRAME = 1 / 60;
const burst = { x: 800, y: 450, colors: ["#fff"], speed: 900, lifetime: 1.5 };

function run(particles, seconds) {
  for (let elapsed = 0; elapsed < seconds; elapsed += FRAME) particles.update(FRAME);
}

test("a burst adds the requested sparkles", () => {
  const particles = createParticles();
  particles.burst({ ...burst, count: 40 });
  assert.equal(particles.count(), 40);
});

test("every sparkle is gone once its lifetime has passed", () => {
  const particles = createParticles();
  particles.burst({ ...burst, count: 40 });
  run(particles, 1.6);
  assert.equal(particles.count(), 0);
});

test("repeated bursts never exceed the particle limit", () => {
  const particles = createParticles();
  for (let bursts = 0; bursts < 20; bursts++) particles.burst({ ...burst, count: 60 });
  assert.equal(particles.count(), 220);
});

test("sparkles fall under gravity", () => {
  const drawn = [];
  const ctx = { beginPath() {}, moveTo: (x, y) => drawn.push(y), quadraticCurveTo() {}, fill() {} };
  const particles = createParticles({ random: () => 0.5 });
  particles.burst({ ...burst, count: 1, speed: 0 });
  particles.draw(ctx);
  run(particles, 0.5);
  particles.draw(ctx);
  assert.ok(drawn[1] > drawn[0]);
});
