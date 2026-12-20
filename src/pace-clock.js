import { difficultyLevel } from "./pacing.js";
import { plannedSeconds, plannedSecondsAfterTitle } from "./steps.js";

const MILLISECONDS_PER_SECOND = 1000;

export function createPaceClock({ steps, stepIndex, clock = () => performance.now() }) {
  let startedAt = null;
  let skewSeconds = 0;

  const secondsRunning = () =>
    startedAt === null ? 0 : (clock() - startedAt) / MILLISECONDS_PER_SECOND;

  function secondsSinceSessionBegan() {
    return startedAt === null ? 0 : plannedSeconds(steps[0]) + secondsRunning();
  }

  function automaticLevel() {
    if (startedAt === null) return 0;
    const plannedSoFar = plannedSecondsAfterTitle(steps, stepIndex() - 1) - skewSeconds;
    return difficultyLevel(plannedSoFar - secondsRunning());
  }

  function pace() {
    return {
      elapsedSeconds: secondsRunning(),
      plannedSeconds: plannedSecondsAfterTitle(steps, stepIndex() - 1) - skewSeconds,
      plannedThroughSeconds: plannedSecondsAfterTitle(steps, stepIndex()) - skewSeconds,
    };
  }

  function movedOffPlan(fromIndex, toIndex) {
    const plannedBefore = (index) => plannedSecondsAfterTitle(steps, index - 1);
    skewSeconds += plannedBefore(toIndex) - plannedBefore(fromIndex);
  }

  function reset() {
    startedAt = null;
    skewSeconds = 0;
  }

  return {
    startAfterTitle: () => stepIndex() > 0 && (startedAt ??= clock()),
    reset,
    movedOffPlan,
    started: () => startedAt !== null,
    secondsSinceSessionBegan,
    automaticLevel,
    pace,
  };
}
