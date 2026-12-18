const PLANNED_SECONDS = { title: 180, story: 100, duel: 110, quiz: 50, finale: 300 };

export function plannedSeconds(step) {
  return PLANNED_SECONDS[step.kind];
}

export function plannedSecondsAfterTitle(steps, stepIndex) {
  return steps.slice(1, stepIndex + 1).reduce((total, step) => total + plannedSeconds(step), 0);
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
