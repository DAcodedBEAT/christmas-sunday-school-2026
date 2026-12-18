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
