import { pickerEntries } from "./debug.js";
import { readingSeconds, scriptFor } from "./host-script.js";
import { plannedSeconds, stepsDroppedFrom } from "./steps.js";
import { finale } from "./story.js";

function notesFor(step, phase) {
  if (step.kind === "quiz" && phase === "ask") return ["The answer shows after you press Next."];
  if (step.kind === "story") return [step.beat.narration];
  if (step.kind === "finale") return [finale.narration];
  if (step.kind !== "quiz") return [];
  const { inTheBible, explanation, reference } = step.question;
  return [`Answer: ${inTheBible ? "in the Bible" : "not in the Bible"}.`, explanation, reference];
}

function onScreenReadingFor(step) {
  if (step.kind === "story") return step.beat.scripture;
  return step.kind === "finale" ? finale.scripture : null;
}

export function hostStatus({
  steps,
  now,
  pace,
  level,
  endByNote,
  secondsLeft,
  endBy,
  sessionSeconds,
  limitSeconds,
  controllers,
  microphone,
  error,
  gameHasKeys,
  visible,
  fullScreen,
  musicOn,
  soundOff,
  webHid,
}) {
  const labels = pickerEntries(steps).map((entry) => entry.label);
  return {
    stepIndex: now.stepIndex,
    labels,
    phase: now.phase,
    screen: now.pages > 1 ? `screen ${now.page + 1} of ${now.pages}` : "",
    nextLabel: labels[now.stepIndex + 1] ?? "",
    notes: notesFor(now.step, now.phase),
    onScreenReading: onScreenReadingFor(now.step),
    script: scriptFor(now.step),
    reading: readingSeconds(now.step, plannedSeconds(now.step)),
    secondsLeft,
    endBy,
    dropping: stepsDroppedFrom(steps, now.stepIndex + 1, sessionSeconds, limitSeconds).map(
      (index) => labels[index],
    ),
    stars: [0, 1].map((player) => now.starOwners.filter((owner) => owner === player).length),
    pace,
    level,
    endByNote,
    controllers,
    microphone,
    error: error ? error.message : "",
    gameHasKeys,
    visible,
    fullScreen,
    musicOn,
    soundOff,
    webHid,
  };
}
