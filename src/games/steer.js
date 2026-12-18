import { clamp, higherScoreIfAnyoneScored } from "../scoring.js";
import {
  PIXEL,
  PLAYER_COLORS,
  STAGE,
  drawMeter,
  drawSecondsLeft,
  drawSprite,
  fillDithered,
  laneY,
  snap,
} from "../stage.js";

const EDGE_MARGIN = 200;
const MIN_RETARGET_SECONDS = 1.5;
const MAX_RETARGET_SECONDS = 3;
const MAX_STAR_SPEED = 320;
const STAR_EASE_PER_SECOND = 1.5;
const TIE_MARGIN_SECONDS = 0.25;
const GOAL_REVEAL_SECONDS = 1;
const STAR_Y = 130;
const GOAL_Y = 250;
const TRAVELLER_SIZE = 120;
const UNDER_STAR_FRAME = { halfSize: 75, thickness: 2 * PIXEL };
const METER_WIDTH = 700;
const METER_HEIGHT = 25;
const METER_OFFSET_Y = 85;
const METER_ICON_GAP = 40;
const BEAM_END_Y = 755;
const BEAM_DENSITY = 0.25;
const BEAM_CORE_SHARE = 0.4;
const BEAM_CORE_DENSITY = 0.5;

export function createSteer({
  seconds = 20,
  traveller = "camel",
  star = "guideStar",
  goal = "house",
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

  function fillBeam(ctx, halfWidth, density) {
    fillDithered(ctx, {
      x: snap(starPosition) - halfWidth,
      y: STAR_Y,
      width: 2 * halfWidth,
      height: BEAM_END_Y - STAR_Y,
      density,
    });
  }

  function drawStar(ctx) {
    fillBeam(ctx, tolerance, BEAM_DENSITY);
    fillBeam(ctx, tolerance * BEAM_CORE_SHARE, BEAM_CORE_DENSITY);
    drawSprite(ctx, star, starPosition, STAR_Y);
  }

  function drawGlow(ctx, player) {
    const { halfSize, thickness } = UNDER_STAR_FRAME;
    const left = snap(travellerX[player]) - halfSize;
    const top = snap(laneY(player)) - halfSize;
    ctx.fillStyle = PLAYER_COLORS[player];
    ctx.fillRect(left, top, 2 * halfSize, thickness);
    ctx.fillRect(left, top + 2 * halfSize - thickness, 2 * halfSize, thickness);
    ctx.fillRect(left, top, thickness, 2 * halfSize);
    ctx.fillRect(left + 2 * halfSize - thickness, top, thickness, 2 * halfSize);
  }

  function drawLane(ctx, player) {
    const meterX = (STAGE.width - METER_WIDTH) / 2;
    const meterY = laneY(player) + METER_OFFSET_Y;
    if (isUnderStar(player)) drawGlow(ctx, player);
    drawSprite(ctx, traveller, travellerX[player], laneY(player));
    drawMeter(ctx, {
      x: meterX,
      y: meterY,
      width: METER_WIDTH,
      height: METER_HEIGHT,
      fraction: clamp(scores[player] / seconds, 0, 1),
      color: PLAYER_COLORS[player],
    });
    drawSprite(ctx, "spark", meterX - METER_ICON_GAP, meterY + METER_HEIGHT / 2);
  }

  function draw(ctx) {
    drawStar(ctx);
    if (secondsLeft <= GOAL_REVEAL_SECONDS) drawSprite(ctx, goal, starPosition, GOAL_Y);
    [0, 1].forEach((player) => drawLane(ctx, player));
    drawSecondsLeft(ctx, secondsLeft, seconds);
  }

  return {
    update,
    draw,
    winner: () => result,
    starX: () => starPosition,
    longestSeconds: seconds,
  };
}
