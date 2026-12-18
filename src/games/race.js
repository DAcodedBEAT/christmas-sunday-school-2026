import { BOTH, NONE, clamp, higherScoreIfAnyoneScored } from "../scoring.js";
import {
  PLAYER_COLORS,
  STAGE,
  drawEmoji,
  drawEmojiFacingRight,
  drawMeter,
  drawSecondsLeft,
  drawText,
  laneY,
} from "../stage.js";

const START_X = 150;
const GOAL_X = 1450;
const FINISHED = 1;
const TEAM_REMINDER = "Together! Both must arrive";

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

  function draw(ctx) {
    progress.forEach((distance, player) => {
      const y = laneY(player);
      drawMeter(ctx, {
        x: START_X,
        y: y + 80,
        width: GOAL_X - START_X,
        height: 16,
        fraction: distance,
        color: PLAYER_COLORS[player],
      });
      drawEmoji(ctx, goal, GOAL_X, y, 130);
      drawEmojiFacingRight(ctx, walker, START_X + (GOAL_X - START_X) * distance, y, 110);
    });
    drawSecondsLeft(ctx, secondsLeft);
    if (cooperative) drawText(ctx, TEAM_REMINDER, STAGE.width / 2, 100, 56);
  }

  return { update, draw, winner: () => result, longestSeconds: seconds };
}
