const PLANNED_SECONDS = { title: 180, story: 100, duel: 110, quiz: 50, finale: 300 };

export function plannedSeconds(step) {
  return PLANNED_SECONDS[step.kind];
}

export function plannedSecondsAfterTitle(steps, stepIndex) {
  return steps.slice(1, stepIndex + 1).reduce((total, step) => total + plannedSeconds(step), 0);
}

const SESSION_LIMIT_SECONDS = 45 * 60;

function plannedSecondsFrom(steps, stepIndex) {
  return steps.slice(stepIndex).reduce((total, step) => total + plannedSeconds(step), 0);
}

export function skippingQuizToFinishOnTime(steps, stepIndex, elapsedSeconds) {
  const fitsInSession = (index) =>
    elapsedSeconds + plannedSecondsFrom(steps, index) <= SESSION_LIMIT_SECONDS;
  let target = stepIndex;
  while (steps[target]?.kind === "quiz" && !fitsInSession(target)) target += 1;
  return target;
}

export function buildSteps({ beats, questions }) {
  return [
    { kind: "title" },
    ...beats.flatMap((beat, beatIndex) => [
      { kind: "story", beat, beatIndex },
      ...(beat.game ? [{ kind: "duel", beat, beatIndex }] : []),
    ]),
    ...questions.map((question, index) => ({
      kind: "quiz",
      question,
      number: index + 1,
      total: questions.length,
    })),
    { kind: "finale" },
  ];
}

export function litBeats(steps, beatCount, stepIndex, currentStepDone) {
  return Array.from({ length: beatCount }, (_, beatIndex) => {
    const lastStepOfBeat = steps.findLastIndex((step) => step.beatIndex === beatIndex);
    return lastStepOfBeat < stepIndex || (lastStepOfBeat === stepIndex && currentStepDone);
  });
}
