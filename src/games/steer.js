import { clamp, higherScoreIfAnyoneScored } from "../scoring.js";
import { PLAYER_COLORS, STAGE, drawEmoji, drawMeter, drawSecondsLeft, laneY } from "../stage.js";

const EDGE_MARGIN = 200;
const MIN_RETARGET_SECONDS = 1.5;
const MAX_RETARGET_SECONDS = 3;
const MAX_STAR_SPEED = 320;
const STAR_EASE_PER_SECOND = 1.5;
const TIE_MARGIN_SECONDS = 0.25;
const GOAL_REVEAL_SECONDS = 1;
const STAR_Y = 130;
const GOAL_Y = 250;
const STAR_SIZE = 150;
const TRAVELLER_SIZE = 120;
const GOAL_SIZE = 110;
const GLOW_RADIUS = 85;
const METER_WIDTH = 700;
const METER_HEIGHT = 16;
const METER_OFFSET_Y = 95;

export function createSteer({
  seconds = 20,
  traveller = "🐪",
  star = "⭐",
  goal = "🏠",
  tolerance = 120,
  travellerSpeed = 700,
  random = Math.random,
} = {}) {
  const travellerX = [STAGE.width / 2, STAGE.width / 2];
  const scores = [0, 0];
  let starPosition = STAGE.width / 2;
  let targetX = pickTargetX();
  let secondsUntilRetarget = pickRetargetSeconds();
  let secondsLeft = seconds;
  let result = null;

  function pickTargetX() {
    const span = STAGE.width - 2 * EDGE_MARGIN;
    return EDGE_MARGIN + random() * span;
  }

  function pickRetargetSeconds() {
    return MIN_RETARGET_SECONDS + random() * (MAX_RETARGET_SECONDS - MIN_RETARGET_SECONDS);
  }

  function moveStar(dt) {
    secondsUntilRetarget -= dt;
    if (secondsUntilRetarget <= 0) {
      targetX = pickTargetX();
      secondsUntilRetarget = pickRetargetSeconds();
    }
    const wanted = (targetX - starPosition) * STAR_EASE_PER_SECOND;
    const speed = clamp(wanted, -MAX_STAR_SPEED, MAX_STAR_SPEED);
    starPosition += speed * dt;
  }

  function isUnderStar(player) {
    return Math.abs(travellerX[player] - starPosition) <= tolerance;
  }

  function moveTraveller(player, input, dt) {
    const moved = travellerX[player] + input.x * travellerSpeed * dt;
    travellerX[player] = clamp(moved, TRAVELLER_SIZE / 2, STAGE.width - TRAVELLER_SIZE / 2);
  }

  function update(inputs, dt) {
    if (result !== null) return;
    moveStar(dt);
    inputs.forEach((input, player) => {
      moveTraveller(player, input, dt);
      if (isUnderStar(player)) scores[player] += dt;
    });
    secondsLeft -= dt;
    if (secondsLeft <= 0) result = higherScoreIfAnyoneScored(scores, TIE_MARGIN_SECONDS);
  }

  function drawBeam(ctx) {
    const beam = ctx.createLinearGradient(0, STAR_Y, 0, STAGE.height);
    beam.addColorStop(0, "rgba(255, 244, 179, 0.35)");
    beam.addColorStop(1, "rgba(255, 244, 179, 0.04)");
    ctx.fillStyle = beam;
    ctx.fillRect(starPosition - tolerance, STAR_Y, 2 * tolerance, STAGE.height - STAR_Y);
  }

  function drawGlow(ctx, player) {
    ctx.strokeStyle = PLAYER_COLORS[player];
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(travellerX[player], laneY(player), GLOW_RADIUS, 0, 2 * Math.PI);
    ctx.stroke();
  }

  function drawLane(ctx, player) {
    if (isUnderStar(player)) drawGlow(ctx, player);
    drawEmoji(ctx, traveller, travellerX[player], laneY(player), TRAVELLER_SIZE);
    drawMeter(ctx, {
      x: (STAGE.width - METER_WIDTH) / 2,
      y: laneY(player) + METER_OFFSET_Y,
      width: METER_WIDTH,
      height: METER_HEIGHT,
      fraction: clamp(scores[player] / seconds, 0, 1),
      color: PLAYER_COLORS[player],
    });
  }

  function draw(ctx) {
    drawBeam(ctx);
    drawEmoji(ctx, star, starPosition, STAR_Y, STAR_SIZE);
    if (secondsLeft <= GOAL_REVEAL_SECONDS) drawEmoji(ctx, goal, starPosition, GOAL_Y, GOAL_SIZE);
    [0, 1].forEach((player) => drawLane(ctx, player));
    drawSecondsLeft(ctx, secondsLeft);
  }

  return {
    update,
    draw,
    winner: () => result,
    starX: () => starPosition,
    longestSeconds: seconds,
  };
}
