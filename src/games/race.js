import { BOTH, NONE, clamp, higherScoreIfAnyoneScored } from "../scoring.js";
import { PALETTE } from "../art/palette.js";
import {
  LARGE_TEXT,
  PLAYER_COLORS,
  STAGE,
  drawHalo,
  drawMeter,
  drawSecondsLeft,
  drawSprite,
  drawText,
  laneY,
} from "../stage.js";

const START_X = 150;
const GOAL_X = 1450;
const FINISHED = 1;
const TEAM_REMINDER = "Together! Both must arrive";
const TEAM_REMINDER_Y = 160;
const TEAM_COLOR = PALETTE.light;
const ROAD_OFFSET_Y = 70;
const ROAD_HEIGHT = 25;
const ROAD_COLOR = PALETTE.brown;
const STRIDES_PER_ROAD = 26;
const HOP_PIXELS = 14;
const ARRIVAL_HALO_RADIUS = 110;

export function createRace({
  cooperative = false,
  seconds = 30,
  fullSpeedSeconds = 6,
  walker = "donkey",
  goal = "town",
} = {}) {
  const progress = [0, 0];
  let secondsLeft = seconds;
  let result = null;

  function update(inputs, dt) {
    if (result !== null) return;
    inputs.forEach((input, player) => {
      const step = (input.energy * dt) / fullSpeedSeconds;
      progress[player] = clamp(progress[player] + step, 0, FINISHED);
    });
    secondsLeft -= dt;
    result = cooperative ? cooperativeResult() : duelResult();
  }

  function cooperativeResult() {
    if (progress.every((distance) => distance >= FINISHED)) return BOTH;
    return secondsLeft <= 0 ? NONE : null;
  }

  function duelResult() {
    const someoneArrived = progress.some((distance) => distance >= FINISHED);
    return someoneArrived || secondsLeft <= 0 ? higherScoreIfAnyoneScored(progress) : null;
  }

  function hopHeight(distance) {
    if (distance >= FINISHED) return 0;
    return Math.abs(Math.sin(distance * STRIDES_PER_ROAD * Math.PI)) * HOP_PIXELS;
  }

  function drawLane(ctx, distance, player) {
    const y = laneY(player);
    drawMeter(ctx, {
      x: START_X,
      y: y + ROAD_OFFSET_Y,
      width: GOAL_X - START_X,
      height: ROAD_HEIGHT,
      fraction: distance,
      color: PLAYER_COLORS[player],
      track: ROAD_COLOR,
    });
    if (distance >= FINISHED) drawHalo(ctx, GOAL_X, y, ARRIVAL_HALO_RADIUS);
    drawSprite(ctx, goal, GOAL_X, y);
    const walkerX = START_X + (GOAL_X - START_X) * distance;
    drawSprite(ctx, walker, walkerX, y - hopHeight(distance));
  }

  function draw(ctx) {
    progress.forEach((distance, player) => drawLane(ctx, distance, player));
    drawSecondsLeft(ctx, secondsLeft, seconds);
    if (cooperative)
      drawText(ctx, TEAM_REMINDER, STAGE.width / 2, TEAM_REMINDER_Y, LARGE_TEXT, TEAM_COLOR);
  }

  return { update, draw, winner: () => result, longestSeconds: seconds };
}
