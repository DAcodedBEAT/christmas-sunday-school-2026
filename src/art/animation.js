import { endOf, looping } from "./actor.js";

export const IDLE_FROM_SECONDS = 4.8;

const IDLE_CYCLE_SECONDS = 6.4;
const IDLE_STAGGER_SECONDS = 0.8;
const IDLE_TURNS = IDLE_CYCLE_SECONDS / IDLE_STAGGER_SECONDS;
const HOVER_STEP_SECONDS = 0.8;
const BREATH_SECONDS = 1.6;
const SWAY_STEP_SECONDS = 1.6;
const GRAZE_SECONDS = 2.4;
const DONKEY_NOD_SECONDS = 1.6;
const STARTLE_SECONDS = 1.25;

const hovering = [{ kind: "bob", every: HOVER_STEP_SECONDS }];
const breathing = [{ kind: "breathe", every: BREATH_SECONDS }];
const swaying = [{ kind: "sway", every: SWAY_STEP_SECONDS, reach: 1 }];
const grazing = [{ kind: "nod", seconds: GRAZE_SECONDS, sprite: "sheepGrazing" }];
const nodding = [{ kind: "nod", seconds: DONKEY_NOD_SECONDS, sprite: "donkeyNodding" }];

const IDLES = {
  angel: hovering,
  mary: swaying,
  anna: swaying,
  joseph: breathing,
  josephAsleep: breathing,
  shepherd: breathing,
  magus: breathing,
  magusGreen: breathing,
  magusBlue: breathing,
  camel: breathing,
  sheep: grazing,
  donkey: nodding,
};

const walkingIn = (direction, at = 0.25) => [
  { kind: "walk", at, steps: 4, stride: 2, stepSeconds: 0.5, direction },
];
const walkingEast = walkingIn(1);
const walkingWest = walkingIn(-1);
const followingTheStar = walkingIn(1, 1);
const poppingIn = (at) => [{ kind: "enter", from: "unfold", at, frameSeconds: 0.1 }];
const startled = (at) => [{ kind: "shiver", at }];
const exclaiming = (at) => [{ kind: "glimpse", at, seconds: STARTLE_SECONDS }];
const wandering = ({ facing }) => [
  { kind: "walk", at: 0.25, steps: 3, stepSeconds: 0.5, direction: facing },
];

const SCRIPTS = {
  annunciation: {
    angel: poppingIn(0.5),
    exclaim: exclaiming(1.5),
    mary: startled(1.5),
  },
  dream: {
    zzz: [{ kind: "glimpse", seconds: 1.5 }],
    angel: poppingIn(0.75),
    exclaim: exclaiming(2),
    josephAsleep: startled(2),
  },
  road: { mary: walkingEast, donkey: walkingEast, joseph: walkingEast },
  nativity: {
    star: [
      { kind: "become", sprite: "spark", dy: -4, seconds: 1 },
      { kind: "become", at: 2, sprite: "starBright", dy: 4 },
    ],
  },
  shepherds: {
    sheep: wandering,
    angel: poppingIn(1.25),
    spark: poppingIn(1.5),
    exclaim: exclaiming(2),
    shepherd: startled(2),
  },
  temple: {
    elder: [{ kind: "flip", at: 1.25, into: "elderLifting", mirrors: false }],
  },
  magi: {
    star: [{ kind: "enter", from: "left", distance: 42, frames: 7, frameSeconds: 0.25 }],
    camel: followingTheStar,
    magus: followingTheStar,
    magusGreen: followingTheStar,
    magusBlue: followingTheStar,
  },
  visit: { mary: walkingEast },
  jerusalem: { magus: walkingEast, magusBlue: walkingEast },
  egypt: { mary: walkingWest, donkey: walkingWest, joseph: walkingWest },
};

function scriptFor(sceneId, member) {
  const script = SCRIPTS[sceneId]?.[member.sprite] ?? [];
  return typeof script === "function" ? script(member) : script;
}

function idleFor({ sprite }, turn) {
  if (!(sprite in IDLES)) return [];
  const at = IDLE_FROM_SECONDS + (turn % IDLE_TURNS) * IDLE_STAGGER_SECONDS;
  return [looping(IDLES[sprite], { every: IDLE_CYCLE_SECONDS, at })];
}

export function sceneActors(sceneId, cast) {
  return cast.map((member, turn) => ({
    ...member,
    motions: [...scriptFor(sceneId, member), ...idleFor(member, turn)],
  }));
}

export function scriptSeconds(sceneId) {
  const motions = Object.values(SCRIPTS[sceneId] ?? {}).flatMap((script) =>
    typeof script === "function" ? script({ facing: 1 }) : script,
  );
  return Math.max(0, ...motions.map(endOf).filter(Number.isFinite));
}
