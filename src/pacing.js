import { clamp } from "./scoring.js";

const HARDEST = 2;
const EASIEST = -2;
const SECONDS_BEHIND_PER_EASIER_STEP = [60, 180];
const SECONDS_AHEAD_PER_HARDER_STEP = [120, 300];

const STANDARD = {
  race: { fullSpeedSeconds: 6 },
  gentle: { fillSeconds: 8 },
  draw: { maxDecoys: 3, maxWait: 5 },
  steer: { seconds: 20, tolerance: 120 },
  still: { seconds: 12 },
  echo: { showSeconds: 0.6, firstLength: 3 },
  cradle: { swaysPerMinute: 30, interruptionEvery: 5 },
  road: { obstacleSpacing: 600, roadLength: 6600 },
  watch: { strayEvery: 4 },
  lamp: { pathLength: 5400, oilBurnPerSecond: 0.1 },
  gifts: { bumpEvery: 650 },
  doves: { startInterval: 3.6, endInterval: 1.6 },
};

const CHANGE_PER_LEVEL = {
  race: { fullSpeedSeconds: 1.5 },
  gentle: { fillSeconds: 2 },
  draw: { maxDecoys: 1 },
  steer: { seconds: 2.5, tolerance: -15 },
  still: { seconds: 1.5 },
  echo: { showSeconds: -0.1, firstLength: 1 },
  cradle: { swaysPerMinute: 4.5, interruptionEvery: -0.75 },
  road: { obstacleSpacing: -75, roadLength: 400 },
  watch: { strayEvery: -0.75 },
  lamp: { pathLength: 475, oilBurnPerSecond: 0.0175 },
  gifts: { bumpEvery: -100 },
  doves: { startInterval: -0.5, endInterval: -0.25 },
};

const SETTING_RANGES = { echo: { firstLength: [2, 4] } };
const QUICKER_WAIT_PER_EASIER_LEVEL = 1;
const HELP_STARTS_AFTER_SECONDS = { race: 15, gentle: 15 };
const SECONDS_TO_FULL_HELP = 10;
const TAILWIND_AT_FULL_HELP = 0.5;
const GENTLE_BAND_CENTRE = 0.325;

function thresholdsPassed(seconds, thresholds) {
  return thresholds.filter((threshold) => seconds >= threshold).length;
}

export function difficultyLevel(secondsAheadOfPlan) {
  const harder = thresholdsPassed(secondsAheadOfPlan, SECONDS_AHEAD_PER_HARDER_STEP);
  const easier = thresholdsPassed(-secondsAheadOfPlan, SECONDS_BEHIND_PER_EASIER_STEP);
  return harder - easier;
}

function withinRange(type, name, value) {
  const range = SETTING_RANGES[type]?.[name];
  return range ? clamp(value, ...range) : value;
}

function scaledSettings(type, settings, level) {
  const changes = Object.entries(CHANGE_PER_LEVEL[type] ?? {});
  return Object.fromEntries(
    changes.map(([name, perLevel]) => [
      name,
      withinRange(type, name, (settings[name] ?? STANDARD[type][name]) + perLevel * level),
    ]),
  );
}

function quickerWaitWhenBehind(type, settings, level) {
  if (type !== "draw" || level >= 0) return {};
  const standardWait = settings.maxWait ?? STANDARD.draw.maxWait;
  return { maxWait: standardWait + QUICKER_WAIT_PER_EASIER_LEVEL * level };
}

export function pacedGame({ type, settings = {} }, level) {
  const boundedLevel = clamp(level, EASIEST, HARDEST);
  return {
    type,
    settings: {
      ...settings,
      ...scaledSettings(type, settings, boundedLevel),
      ...quickerWaitWhenBehind(type, settings, boundedLevel),
    },
  };
}

function helpShare(type, secondsPlaying) {
  const startsAfter = HELP_STARTS_AFTER_SECONDS[type];
  if (startsAfter === undefined) return 0;
  return clamp((secondsPlaying - startsAfter) / SECONDS_TO_FULL_HELP, 0, 1);
}

const HELPED_ENERGY = {
  race: (energy, help) => clamp(energy + help * TAILWIND_AT_FULL_HELP, 0, 1),
  gentle: (energy, help) => energy + (GENTLE_BAND_CENTRE - energy) * help,
};

export function helpedInputs(type, inputs, secondsPlaying) {
  const help = helpShare(type, secondsPlaying);
  if (help === 0) return inputs;
  return inputs.map((input) => ({ ...input, energy: HELPED_ENERGY[type](input.energy, help) }));
}
