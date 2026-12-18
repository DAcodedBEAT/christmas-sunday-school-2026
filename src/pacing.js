import { clamp } from "./scoring.js";

const HARDEST = 2;
const EASIEST = -2;
const SECONDS_BEHIND_PER_EASIER_STEP = [60, 180];
const SECONDS_AHEAD_PER_HARDER_STEP = [120, 300];

const STANDARD = {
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

export function pacedGame({ type, settings = {} }, level) {
  const boundedLevel = clamp(level, EASIEST, HARDEST);
  return {
    type,
    settings: {
      ...settings,
      ...scaledSettings(type, settings, boundedLevel),
    },
  };
}
