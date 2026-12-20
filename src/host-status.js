import { pickerEntries } from "./debug.js";
import { readingSeconds, scriptFor } from "./host-script.js";
import { plannedSeconds } from "./steps.js";

function notesFor(step) {
  if (step.kind === "story") return [step.beat.narration];
  if (step.kind !== "quiz") return [];
  const { inTheBible, explanation, reference } = step.question;
  return [`Answer: ${inTheBible ? "in the Bible" : "not in the Bible"}.`, explanation, reference];
}

export function hostStatus({
  steps,
  now,
  pace,
  level,
  endByNote,
  secondsLeft,
  controllers,
  microphone,
  error,
}) {
  const labels = pickerEntries(steps).map((entry) => entry.label);
  return {
    stepIndex: now.stepIndex,
    labels,
    phase: now.phase,
    nextLabel: labels[now.stepIndex + 1] ?? "",
    notes: notesFor(now.step),
    script: scriptFor(now.step),
    reading: readingSeconds(now.step, plannedSeconds(now.step)),
    secondsLeft,
    stars: [0, 1].map((player) => now.starOwners.filter((owner) => owner === player).length),
    pace,
    level,
    endByNote,
    controllers,
    microphone,
    error: error ? error.message : "",
  };
}
