const PLANNED_SECONDS = {
  title: 180,
  story: 70,
  duel: 130,
  bonus: 130,
  quiz: 40,
  scoreboard: 30,
  finale: 180,
};
const STORY_ONLY_SECONDS = 70;
const EXTRA_GAME_SECONDS = 100;
const OPTIONAL_KINDS = ["bonus", "quiz"];

const isDroppableGame = (step) => step.kind === "duel" && Boolean(step.game?.droppable);

const isRequiredGame = (step) => step?.kind === "duel" && !step.optional && !step.game?.droppable;

const isRequiredContest = (step) => isRequiredGame(step) && !step.game.cooperative;

const isExtraGame = (step) => step.kind === "duel" && Boolean(step.optional);

export function isOptional(step) {
  if (!step) return false;
  if (step.optional || OPTIONAL_KINDS.includes(step.kind) || isDroppableGame(step)) return true;
  return step.kind === "story" && Boolean(step.beat) && !step.beat.game;
}

export function plannedSeconds(step) {
  if (step.kind === "story" && step.beat && !step.beat.game) return STORY_ONLY_SECONDS;
  if (isExtraGame(step)) return EXTRA_GAME_SECONDS;
  return PLANNED_SECONDS[step.kind];
}

export function plannedSecondsAfterTitle(steps, stepIndex) {
  return steps.slice(1, stepIndex + 1).reduce((total, step) => total + plannedSeconds(step), 0);
}

const SESSION_LIMIT_SECONDS = 47 * 60;

const KEPT_LONGEST_WHEN_LATE = ["extra", "droppableGame", "quiz", "storyOnly", "bonus"];

function dropRank(step) {
  if (!isOptional(step)) return Infinity;
  if (isExtraGame(step)) return KEPT_LONGEST_WHEN_LATE.indexOf("extra");
  if (isDroppableGame(step)) return KEPT_LONGEST_WHEN_LATE.indexOf("droppableGame");
  if (step.kind === "story") return KEPT_LONGEST_WHEN_LATE.indexOf("storyOnly");
  return KEPT_LONGEST_WHEN_LATE.indexOf(step.kind);
}

function plannedSecondsOfStepAndLaterStepsThatOutrankIt(steps, stepIndex) {
  const [current, ...later] = steps.slice(stepIndex);
  const kept = later.filter((step) => dropRank(step) > dropRank(current));
  return [current, ...kept].reduce((total, step) => total + plannedSeconds(step), 0);
}

function plannedSecondsOfRequiredStepsFrom(steps, stepIndex) {
  return steps
    .slice(stepIndex)
    .filter((step) => !isOptional(step))
    .reduce((total, step) => total + plannedSeconds(step), 0);
}

export function skippingOptionalStepsToFinishOnTime(
  steps,
  stepIndex,
  elapsedSeconds,
  limitSeconds = SESSION_LIMIT_SECONDS,
) {
  const optionalFits = (index) =>
    elapsedSeconds + plannedSecondsOfStepAndLaterStepsThatOutrankIt(steps, index) <= limitSeconds;
  const requiredFits = (index) =>
    elapsedSeconds + plannedSecondsOfRequiredStepsFrom(steps, index) <= limitSeconds;
  const shouldSkip = (step, index) =>
    (isOptional(step) && !optionalFits(index)) || (isRequiredGame(step) && !requiredFits(index));
  let target = stepIndex;
  while (shouldSkip(steps[target], target)) target += 1;
  return target;
}

export function stepsDroppedFrom(steps, stepIndex, elapsedSeconds, limitSeconds) {
  const dropped = [];
  let index = stepIndex;
  let elapsed = elapsedSeconds;
  while (index < steps.length) {
    const target = skippingOptionalStepsToFinishOnTime(steps, index, elapsed, limitSeconds);
    for (let skipped = index; skipped < target; skipped += 1) dropped.push(skipped);
    if (target >= steps.length) break;
    elapsed += plannedSeconds(steps[target]);
    index = target + 1;
  }
  return dropped;
}

function stepsOfBeat(beat, beatIndex) {
  const duel = (game, explainerId) => ({
    kind: "duel",
    beat,
    beatIndex,
    game,
    explainerId,
  });
  return [
    { kind: "story", beat, beatIndex },
    ...(beat.game ? [duel(beat.game, beat.id)] : []),
    ...(beat.bonus ? [{ kind: "bonus", beat, beatIndex }] : []),
    ...(beat.extraGame ? [{ ...duel(beat.extraGame, beat.extraGame.id), optional: true }] : []),
  ];
}

export function buildSteps({ beats, questions }) {
  const beatSteps = beats.flatMap(stepsOfBeat);
  const duels = beatSteps.filter((step) => step.kind === "duel");
  const lastRequiredDuel = duels.findLast(isRequiredContest);
  const withComebackMark = (step) =>
    step === lastRequiredDuel ? { ...step, earlierDuels: duels.indexOf(step) } : step;
  return [
    { kind: "title" },
    ...beatSteps.map(withComebackMark),
    ...questions.map((question, index) => ({
      kind: "quiz",
      question,
      number: index + 1,
      total: questions.length,
    })),
    {
      kind: "scoreboard",
      games: duels.map((step) => step.game),
      optionalGames: duels.filter((step) => step.optional).map((step) => step.game),
    },
    { kind: "finale" },
  ];
}

const lightsItsStop = (step, beatIndex) =>
  step.beatIndex === beatIndex && step.kind !== "bonus" && !step.optional;

export function litBeats(steps, beatCount, stepIndex, currentStepDone) {
  return Array.from({ length: beatCount }, (_, beatIndex) => {
    const lastStepOfBeat = steps.findLastIndex((step) => lightsItsStop(step, beatIndex));
    return lastStepOfBeat < stepIndex || (lastStepOfBeat === stepIndex && currentStepDone);
  });
}
