import assert from "node:assert/strict";
import { test } from "node:test";
import { PALETTE } from "../src/art/palette.js";
import { sparkleFor } from "../src/event-sparkles.js";
import { createParticles } from "../src/particles.js";
import { PLAYER_COLORS, laneY } from "../src/stage.js";

test("a good moment sparkles in the player's color, in their lane, where it happened", () => {
  const sparkle = sparkleFor({ kind: "good", player: 1, x: 480 });
  assert.equal(sparkle.x, 480);
  assert.equal(sparkle.y, laneY(1));
  assert.ok(sparkle.colors.includes(PLAYER_COLORS[1]));
});

test("a big moment sparkles more than a good one", () => {
  const big = sparkleFor({ kind: "big", player: 0, x: 300 });
  const good = sparkleFor({ kind: "good", player: 0, x: 300 });
  assert.ok(big.count > good.count);
});

test("a miss puffs in ruby, never in the player's color", () => {
  const sparkle = sparkleFor({ kind: "bad", player: 0, x: 300 });
  assert.ok(sparkle.colors.includes(PALETTE.ruby));
  assert.ok(!sparkle.colors.includes(PLAYER_COLORS[0]));
});

test("a moment without a place sparkles in the middle of the lane", () => {
  assert.equal(sparkleFor({ kind: "good", player: 0, x: null }).x, 800);
});

test("moments that belong to nobody, or are of an unknown kind, do not sparkle", () => {
  assert.equal(sparkleFor({ kind: "big", player: null, x: null }), null);
  assert.equal(sparkleFor({ kind: "tick", player: 0, x: null }), null);
});

test("every sparkle shape can be handed to the particles as it is", () => {
  const particles = createParticles();
  ["good", "big", "bad"].forEach((kind) => particles.burst(sparkleFor({ kind, player: 0 })));
  assert.equal(particles.count(), 27);
});
