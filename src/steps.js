const PLANNED_SECONDS = {
  title: 140,
  story: 70,
  duel: 135,
  bonus: 70,
  quiz: 40,
  scoreboard: 30,
  finale: 210,
};
const STORY_ONLY_SECONDS = 50;
const OPTIONAL_KINDS = ["bonus", "quiz"];

function isOptional(step) {
  if (!step) return false;
  if (OPTIONAL_KINDS.includes(step.kind)) return true;
  return step.kind === "story" && Boolean(step.beat) && !step.beat.game;
}

export function plannedSeconds(step) {
  if (step.kind === "story" && step.beat && !step.beat.game) return STORY_ONLY_SECONDS;
  return PLANNED_SECONDS[step.kind];
}

export function plannedSecondsAfterTitle(steps, stepIndex) {
  return steps.slice(1, stepIndex + 1).reduce((total, step) => total + plannedSeconds(step), 0);
}

const SESSION_LIMIT_SECONDS = 45 * 60;

function plannedSecondsFrom(steps, stepIndex) {
  return steps.slice(stepIndex).reduce((total, step) => total + plannedSeconds(step), 0);
}

export function skippingOptionalStepsToFinishOnTime(
  steps,
  stepIndex,
  elapsedSeconds,
  limitSeconds = SESSION_LIMIT_SECONDS,
) {
  const fitsInSession = (index) =>
    elapsedSeconds + plannedSecondsFrom(steps, index) <= limitSeconds;
  let target = stepIndex;
  while (isOptional(steps[target]) && !fitsInSession(target)) target += 1;
  return target;
}

function stepsOfBeat(beat, beatIndex) {
  return [
    { kind: "story", beat, beatIndex },
    ...(beat.game ? [{ kind: "duel", beat, beatIndex }] : []),
    ...(beat.bonus ? [{ kind: "bonus", beat, beatIndex }] : []),
  ];
}

export function buildSteps({ beats, questions }) {
  return [
    { kind: "title" },
    ...beats.flatMap(stepsOfBeat),
    ...questions.map((question, index) => ({
      kind: "quiz",
      question,
      number: index + 1,
      total: questions.length,
    })),
    { kind: "scoreboard", games: beats.filter((beat) => beat.game).map((beat) => beat.game) },
    { kind: "finale" },
  ];
}

const lightsItsStop = (step, beatIndex) => step.beatIndex === beatIndex && step.kind !== "bonus";

export function litBeats(steps, beatCount, stepIndex, currentStepDone) {
  return Array.from({ length: beatCount }, (_, beatIndex) => {
    const lastStepOfBeat = steps.findLastIndex((step) => lightsItsStop(step, beatIndex));
    return lastStepOfBeat < stepIndex || (lastStepOfBeat === stepIndex && currentStepDone);
  });
}
