import { BOTH, NONE, clamp, higherScoreIfAnyoneScored } from "../scoring.js";
import {
  PLAYER_COLORS,
  STAGE,
  drawEmoji,
  drawEmojiFacingRight,
  drawHalo,
  drawMeter,
  drawSecondsLeft,
  drawText,
  laneY,
} from "../stage.js";

const START_X = 150;
const GOAL_X = 1450;
const FINISHED = 1;
const TEAM_REMINDER = "Together! Both must arrive";
const TEAM_REMINDER_Y = 160;
const TEAM_COLOR = "#ffe9a8";
const ROAD_OFFSET_Y = 66;
const ROAD_HEIGHT = 26;
const ROAD_COLOR = "rgba(222, 190, 140, 0.26)";
const STRIDES_PER_ROAD = 26;
const HOP_PIXELS = 14;
const WALKER_SIZE = 110;
const WALKER_HALO_RADIUS = 100;
const GOAL_SIZE = 130;
const ARRIVAL_HALO_RADIUS = 150;
const ARRIVAL_LIGHT = "255, 233, 168";

export function createRace({
  cooperative = false,
  seconds = 30,
  fullSpeedSeconds = 6,
  walker = "🚶",
  goal = "🏘️",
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
    if (distance >= FINISHED) drawHalo(ctx, GOAL_X, y, ARRIVAL_HALO_RADIUS, ARRIVAL_LIGHT, 0.55);
    drawEmoji(ctx, goal, GOAL_X, y, GOAL_SIZE);
    const walkerX = START_X + (GOAL_X - START_X) * distance;
    drawHalo(ctx, walkerX, y, WALKER_HALO_RADIUS, ARRIVAL_LIGHT, 0.3);
    drawEmojiFacingRight(ctx, walker, walkerX, y - hopHeight(distance), WALKER_SIZE);
  }

  function draw(ctx) {
    progress.forEach((distance, player) => drawLane(ctx, distance, player));
    drawSecondsLeft(ctx, secondsLeft, seconds);
    if (cooperative) drawText(ctx, TEAM_REMINDER, STAGE.width / 2, TEAM_REMINDER_Y, 56, TEAM_COLOR);
  }

  return { update, draw, winner: () => result, longestSeconds: seconds };
}
