import { difficultyLevel } from "./pacing.js";
import { plannedSeconds, plannedSecondsAfterTitle } from "./steps.js";

const MILLISECONDS_PER_SECOND = 1000;

export function createPaceClock({ steps, stepIndex, clock = () => performance.now() }) {
  let startedAt = null;

  const secondsRunning = () =>
    startedAt === null ? 0 : (clock() - startedAt) / MILLISECONDS_PER_SECOND;

  function secondsSinceSessionBegan() {
    return startedAt === null ? 0 : plannedSeconds(steps[0]) + secondsRunning();
  }

  function automaticLevel() {
    if (startedAt === null) return 0;
    return difficultyLevel(plannedSecondsAfterTitle(steps, stepIndex() - 1) - secondsRunning());
  }

  function pace() {
    return {
      elapsedSeconds: secondsRunning(),
      plannedSeconds: plannedSecondsAfterTitle(steps, stepIndex()),
    };
  }

  return {
    startAfterTitle: () => stepIndex() > 0 && (startedAt ??= clock()),
    reset: () => (startedAt = null),
    started: () => startedAt !== null,
    secondsSinceSessionBegan,
    automaticLevel,
    pace,
  };
}
