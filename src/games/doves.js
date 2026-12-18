import { higherScoreIfAnyoneScored } from "../scoring.js";
import { PALETTE } from "../art/palette.js";
import { drawCast } from "./cast.js";
import {
  PIXEL,
  PLAYER_COLORS,
  SHARED_SCENE,
  WORD_COLORS,
  drawHalo,
  drawScorePanes,
  drawSecondsLeft,
  drawStandingSprite,
  drawText,
  fillPanel,
  laneY,
} from "../stage.js";
import { BAD, BIG, GOOD, createEventLog } from "./events.js";
import { bothPlayers } from "./inputs.js";
import { lerp } from "./blend.js";
import { drawTwinkles } from "./twinkle.js";

const FAMILY = "family";
const ONE_DOVE = "oneDove";
const NO_BABY = "noBaby";
const LAMB = "lamb";
const BASKET = "basket";
const TRAVELERS = "travelers";
const EASY_DECOYS = [LAMB, BASKET, TRAVELERS];
const NEAR_MISSES = [ONE_DOVE, NO_BABY];
const STAGES = [
  { from: 0, nearMissChance: 0 },
  { from: 0.35, nearMissChance: 0.5 },
  { from: 0.7, nearMissChance: 0.65 },
];

const DWELL_SHARE = 0.5;
const SHORTEST_DWELL_SECONDS = 1.1;
const CLOSE_WALK_SHARE = 0.25;
const PAIRS_FROM_PROGRESS = 0.75;
const END_MARGIN_SECONDS = 0.5;
const STILL_SECONDS = 1.2;
const LOCK_SECONDS = 0.9;
const FAMILY_POINTS = 1;
const GOLDEN_POINTS = 3;
const STREAK_BONUS_EVERY = 2;
const MOST_STREAK_BONUS = 2;
const CHEER_STREAK = 3;
const COMEBACK_GAP = 3;
const COMEBACK_POINTS = 1;
const GOLDEN_FROM_END = 2;

const SCENE_TOP = 60;
const SCENE = {
  ...SHARED_SCENE,
  y: SCENE_TOP,
  height: SHARED_SCENE.y + SHARED_SCENE.height - SCENE_TOP,
};
const GATE_X = 900;
const WALK_DISTANCE = 1000;
const FEET_Y = 735;
const FIGURE_SCALE = 3;
const PROP_SCALE = 2;
const SKY = { bottom: 200, panes: 10, colors: [PALETTE.night4, PALETTE.night3] };
const CORNICE = { y: 200, height: 25, color: PALETTE.white };
const WALL = { top: 225, bottom: 665, rowHeight: 110, blockWidth: 210, color: PALETTE.sand };
const FLOOR = { top: 665, tileWidth: 160, colors: [PALETTE.stone, PALETTE.unlitPale] };
const PILLARS = [
  { x: 585, y: 290, width: 50, height: 375, color: PALETTE.white },
  { x: 1155, y: 290, width: 50, height: 375, color: PALETTE.white },
];
const LINTEL = { x: 565, y: 260, width: 660, height: 30, color: PALETTE.amber2 };
const DOORWAY_STEPS = [
  { x: 635, y: 360, width: 520, height: 305 },
  { x: 675, y: 330, width: 440, height: 30 },
  { x: 725, y: 300, width: 340, height: 30 },
];
const DOORWAY_EMPTY_COLOR = PALETTE.night1;
const DOORWAY_OCCUPIED_COLOR = PALETTE.green2;
const LOOK_FOR = {
  panel: { x: 640, y: 70, width: 520, height: 120, color: PALETTE.light },
  parts: [
    { sprite: "templeBaby", x: 740, feet: 180 },
    { sprite: "templeDove", x: 915, feet: 185 },
    { sprite: "templeDove", x: 1065, feet: 185 },
  ],
};
const SKY_STARS = [
  [300, 85],
  [450, 150],
  [570, 100],
  [1230, 95],
  [1340, 160],
  [1480, 105],
  [1100, 175],
  [380, 185],
].map(([x, y]) => ({ x, y }));
const REMINDER_HALO = { radius: 340, color: PALETTE.ruby };
const SIMEON = { x: 1410, feet: FEET_Y + 15, haloRadius: 230, haloRise: 190 };
const FAMILY_HALO = { radius: 330, rise: 190 };
const GOLDEN_HALO = { radius: 420, color: PALETTE.gold };
const FAMILY_HALO_COLOR = PALETTE.light;
const POINTS = { x: 135, offsetY: -75 };
const STREAK_WORDS = "In a row:";
const EARNED = { x: 135, offsetY: 85 };

const STEP_SECONDS = 0.8;
const LEFT_FOOT = [{ kind: "walk", stepSeconds: STEP_SECONDS, stride: 0 }];
const RIGHT_FOOT = [{ kind: "walk", stepSeconds: STEP_SECONDS, stride: 0, at: -STEP_SECONDS / 2 }];
const HOVERING = [{ kind: "bob", every: 0.6 }];
const WOMAN = { sprite: "mary", dx: -120, rise: 0, walking: LEFT_FOOT };
const MAN = { sprite: "joseph", dx: 120, rise: 0, walking: RIGHT_FOOT };
const BABY = { sprite: "templeBaby", dx: -120, rise: 105, scale: FIGURE_SCALE, walking: LEFT_FOOT };
const FIRST_DOVE = { sprite: "templeDove", dx: 0, rise: 240, scale: PROP_SCALE, always: HOVERING };
const SECOND_DOVE = { ...FIRST_DOVE, dx: 245 };
const GROUP_PARTS = {
  [FAMILY]: [WOMAN, MAN, BABY, FIRST_DOVE, SECOND_DOVE],
  [ONE_DOVE]: [WOMAN, MAN, BABY, FIRST_DOVE],
  [NO_BABY]: [WOMAN, MAN, FIRST_DOVE, SECOND_DOVE],
  [LAMB]: [
    { sprite: "shepherd", dx: -100, rise: 0, walking: LEFT_FOOT },
    { sprite: "sheep", dx: 110, rise: 0, scale: PROP_SCALE, walking: RIGHT_FOOT },
  ],
  [BASKET]: [
    { sprite: "basketCarrier", dx: 0, rise: 0, walking: LEFT_FOOT },
    { sprite: "templeBasket", dx: 0, rise: 335, scale: PROP_SCALE, walking: LEFT_FOOT },
  ],
  [TRAVELERS]: [
    { sprite: "templeTraveler", dx: -110, rise: 0, walking: LEFT_FOOT },
    { sprite: "templeTraveler", dx: 110, rise: 0, walking: RIGHT_FOOT },
  ],
};
const SIMEON_BREATH = { kind: "breathe", every: 1.6 };
const SIMEON_LIFTS = { kind: "flip", clock: "thanking", into: "elderLifting", mirrors: false };

const WAIT_WORDS = "Wait";
const WAIT_OFFSET_Y = 85;
const WAIT_X = 135;

function stageAt(progress) {
  return STAGES.findLast((stage) => progress >= stage.from);
}

function walkSeconds(timing) {
  return timing.arriveAt - timing.walkFrom;
}

function nextTiming(walkFrom, index, { seconds, startInterval, endInterval }) {
  const progress = walkFrom / seconds;
  const interval = lerp(startInterval, endInterval, progress);
  const closeBehind = progress >= PAIRS_FROM_PROGRESS && index % 2 === 1;
  const walk = interval * (1 - DWELL_SHARE) * (closeBehind ? CLOSE_WALK_SHARE : 1);
  const arriveAt = walkFrom + walk;
  const dwell = Math.max(interval * DWELL_SHARE, SHORTEST_DWELL_SECONDS);
  return { walkFrom, arriveAt, leaveAt: arriveAt + dwell, progress };
}

function groupTimings(settings) {
  const timings = [];
  let next = nextTiming(0, 0, settings);
  while (next.leaveAt <= settings.seconds - END_MARGIN_SECONDS) {
    timings.push(next);
    next = nextTiming(next.leaveAt, timings.length, settings);
  }
  return timings;
}

function familyPlaces(count, families, random) {
  const placed = Math.min(families, count);
  return Array.from({ length: placed }, (_, band) => {
    const from = Math.floor((band * count) / placed);
    const to = Math.floor(((band + 1) * count) / placed);
    return from + Math.floor(random() * (to - from));
  });
}

function pickFrom(choices, random) {
  return choices[Math.floor(random() * choices.length)];
}

function decoyKind(progress, random) {
  const nearMiss = random() < stageAt(progress).nearMissChance;
  return pickFrom(nearMiss ? NEAR_MISSES : EASY_DECOYS, random);
}

function planGroups(settings) {
  const timings = groupTimings(settings);
  const places = familyPlaces(timings.length, settings.families, settings.random);
  return timings.map((timing, index) => ({
    ...timing,
    exitSeconds: walkSeconds(timings[index + 1] ?? timing),
    kind: places.includes(index) ? FAMILY : decoyKind(timing.progress, settings.random),
    claimed: false,
    golden: false,
  }));
}

function markGolden(groups) {
  const families = groups.filter((group) => group.kind === FAMILY);
  const golden = families[families.length - GOLDEN_FROM_END] ?? families.at(-1);
  if (golden) golden.golden = true;
  return groups;
}

function placeInQueue(group, time) {
  if (time < group.walkFrom) return null;
  if (time < group.arriveAt) return (time - group.arriveAt) / walkSeconds(group);
  if (time < group.leaveAt) return 0;
  const leaving = (time - group.leaveAt) / group.exitSeconds;
  return leaving <= 1 ? leaving : null;
}

function drawRowOfBlocks(ctx, { y, height, width, offset, colors }) {
  for (let x = SCENE.x - offset; x < SCENE.x + SCENE.width; x += width) {
    const color = colors[Math.round((x - SCENE.x + offset) / width) % colors.length];
    fillPanel(ctx, { x, y, width: width - PIXEL, height: height - PIXEL, color });
  }
}

function drawSky(ctx) {
  const width = SCENE.width / SKY.panes;
  drawRowOfBlocks(ctx, {
    y: SCENE.y,
    height: SKY.bottom - SCENE.y,
    width,
    offset: 0,
    colors: SKY.colors,
  });
}

function drawWall(ctx) {
  fillPanel(ctx, { x: SCENE.x, y: CORNICE.y, width: SCENE.width, ...CORNICE });
  for (let y = WALL.top; y < WALL.bottom; y += WALL.rowHeight) {
    const row = (y - WALL.top) / WALL.rowHeight;
    drawRowOfBlocks(ctx, {
      y,
      height: Math.min(WALL.rowHeight, WALL.bottom - y),
      width: WALL.blockWidth,
      offset: (row % 2) * (WALL.blockWidth / 2),
      colors: [WALL.color],
    });
  }
}

function drawFloor(ctx) {
  drawRowOfBlocks(ctx, {
    y: FLOOR.top,
    height: SCENE.y + SCENE.height - FLOOR.top,
    width: FLOOR.tileWidth,
    offset: 0,
    colors: FLOOR.colors,
  });
}

function drawGate(ctx, occupied) {
  const color = occupied ? DOORWAY_OCCUPIED_COLOR : DOORWAY_EMPTY_COLOR;
  DOORWAY_STEPS.forEach((step) => fillPanel(ctx, { ...step, color }));
  PILLARS.forEach((pillar) => fillPanel(ctx, pillar));
  fillPanel(ctx, LINTEL);
}

function drawLookFor(ctx) {
  fillPanel(ctx, LOOK_FOR.panel);
  LOOK_FOR.parts.forEach(({ sprite, x, feet }) =>
    drawStandingSprite(ctx, sprite, { x, feet, scale: PROP_SCALE }),
  );
}

function partActor(part, x, isWalking) {
  const { sprite, dx, rise, scale = FIGURE_SCALE, walking = [], always = [] } = part;
  return {
    sprite,
    x: x + dx,
    feet: FEET_Y - rise,
    scale,
    shadow: rise === 0,
    motions: [...always, ...(isWalking ? walking : [])],
  };
}

function drawGroup(ctx, kind, place, seconds) {
  const x = GATE_X + place * WALK_DISTANCE;
  GROUP_PARTS[kind].forEach((part) => drawCast(ctx, partActor(part, x, place !== 0), seconds));
}

function clipToScene(ctx) {
  ctx.beginPath();
  ctx.rect(SCENE.x, SCENE.y, SCENE.width, SCENE.height);
  ctx.clip();
}

export function createDoves({
  seconds = 50,
  families = 6,
  startInterval = 3.6,
  endInterval = 1.6,
  random = Math.random,
} = {}) {
  const groups = markGolden(planGroups({ seconds, families, startInterval, endInterval, random }));
  const familyCount = groups.filter((group) => group.kind === FAMILY).length;
  const scores = [0, 0];
  const streaks = [0, 0];
  const lit = [0, 0];
  const lockedUntil = [-Infinity, -Infinity];
  const justEarned = [0, 0];
  let held = null;
  let elapsed = 0;
  let queueTime = 0;
  let welcomes = 0;
  let stillLeft = 0;
  let result = null;
  const events = createEventLog();

  function groupInGateway() {
    return groups.find((group) => queueTime >= group.arriveAt && queueTime < group.leaveAt);
  }

  function freshPresses(inputs) {
    held ??= inputs.map((input) => input.pressed);
    const presses = inputs.map((input, player) => input.swing || (input.pressed && !held[player]));
    held = inputs.map((input) => input.pressed);
    return presses;
  }

  function lockedOut(player) {
    return elapsed < lockedUntil[player];
  }

  function pointsFor(group, player) {
    const base = group.golden ? GOLDEN_POINTS : FAMILY_POINTS;
    const streakBonus = Math.min(
      Math.floor(streaks[player] / STREAK_BONUS_EVERY),
      MOST_STREAK_BONUS,
    );
    const behind = scores[1 - player] - scores[player] >= COMEBACK_GAP;
    return base + streakBonus + (behind ? COMEBACK_POINTS : 0);
  }

  function welcome(group, pressers) {
    group.claimed = true;
    const earned = pressers.map((player) => pointsFor(group, player));
    pressers.forEach((player, index) => {
      scores[player] += earned[index];
      justEarned[player] = earned[index];
      lit[player] += 1;
      streaks[player] += 1;
      welcomes += 1;
      events.push(GOOD, player, POINTS.x);
      if (group.golden || streaks[player] % CHEER_STREAK === 0) events.push(BIG, player, POINTS.x);
    });
    stillLeft = STILL_SECONDS;
  }

  function miss(player) {
    scores[player] = Math.max(0, scores[player] - 1);
    streaks[player] = 0;
    lockedUntil[player] = elapsed + LOCK_SECONDS;
    events.push(BAD, player, POINTS.x);
  }

  function judge(presses) {
    const pressers = [0, 1].filter((player) => presses[player] && !lockedOut(player));
    if (pressers.length === 0) return;
    const group = groupInGateway();
    if (group?.kind !== FAMILY) pressers.forEach(miss);
    else if (!group.claimed) welcome(group, pressers);
  }

  function update(givenInputs, dt) {
    const inputs = bothPlayers(givenInputs);
    if (result !== null) return;
    const presses = freshPresses(inputs);
    elapsed += dt;
    if (stillLeft === 0) justEarned.fill(0);
    if (stillLeft === 0) judge(presses);
    const resting = Math.min(stillLeft, dt);
    stillLeft -= resting;
    queueTime += dt - resting;
    if (queueTime >= seconds) result = higherScoreIfAnyoneScored(scores);
  }

  function drawQueue(ctx) {
    groups.forEach((group) => {
      const place = placeInQueue(group, queueTime);
      if (place !== null) drawGroup(ctx, group.kind, place, queueTime);
    });
  }

  function drawThanksGlow(ctx) {
    if (stillLeft <= 0) return;
    const golden = groupInGateway()?.golden;
    const halo = golden ? GOLDEN_HALO : { ...FAMILY_HALO, color: FAMILY_HALO_COLOR };
    drawHalo(ctx, GATE_X, FEET_Y - FAMILY_HALO.rise, halo.radius, halo.color);
    drawHalo(ctx, SIMEON.x, SIMEON.feet - SIMEON.haloRise, SIMEON.haloRadius);
  }

  function drawReminder(ctx) {
    if (!lockedOut(0) && !lockedOut(1)) return;
    const { x, y, width, height } = LOOK_FOR.panel;
    drawHalo(ctx, x + width / 2, y + height / 2, REMINDER_HALO.radius, REMINDER_HALO.color);
  }

  function drawSimeon(ctx) {
    const simeon = {
      sprite: "templeSimeon",
      x: SIMEON.x,
      feet: SIMEON.feet,
      scale: FIGURE_SCALE,
      shadow: true,
      motions: stillLeft > 0 ? [SIMEON_LIFTS] : [SIMEON_BREATH],
    };
    drawCast(ctx, simeon, { seconds: elapsed, thanking: STILL_SECONDS - stillLeft });
  }

  function drawScene(ctx) {
    fillPanel(ctx, { ...SCENE, color: PALETTE.wall });
    ctx.save();
    clipToScene(ctx);
    drawSky(ctx);
    drawTwinkles(ctx, SKY_STARS, elapsed);
    drawReminder(ctx);
    drawLookFor(ctx);
    drawWall(ctx);
    drawFloor(ctx);
    drawGate(ctx, groupInGateway() !== undefined);
    drawThanksGlow(ctx);
    drawQueue(ctx);
    drawSimeon(ctx);
    ctx.restore();
  }

  function drawScore(ctx, player) {
    const waiting = lockedOut(player);
    drawScorePanes(ctx, player, {
      count: familyCount,
      lit: lit[player],
      edge: waiting ? WORD_COLORS.warning : PALETTE.lead,
    });
    if (waiting) {
      drawText(ctx, WAIT_WORDS, WAIT_X, laneY(player) + WAIT_OFFSET_Y, WORD_COLORS.warning);
    } else if (justEarned[player] > 0) {
      const words = `+${justEarned[player]}`;
      drawText(ctx, words, EARNED.x, laneY(player) + EARNED.offsetY, WORD_COLORS.praise);
    }
  }

  function drawPoints(ctx, player) {
    const y = laneY(player) + POINTS.offsetY;
    drawText(ctx, String(scores[player]), POINTS.x, y, PLAYER_COLORS[player]);
    if (streaks[player] >= STREAK_BONUS_EVERY) {
      drawText(
        ctx,
        `${STREAK_WORDS} ${streaks[player]}`,
        POINTS.x,
        y + POINTS.offsetY / 2,
        WORD_COLORS.praise,
      );
    }
  }

  function draw(ctx) {
    drawScene(ctx);
    [0, 1].forEach((player) => drawPoints(ctx, player));
    [0, 1].forEach((player) => drawScore(ctx, player));
    drawSecondsLeft(ctx, seconds - queueTime, seconds);
  }

  return {
    update,
    draw,
    winner: () => result,
    inGateway: () => groupInGateway()?.kind ?? null,
    goldenInGateway: () => groupInGateway()?.golden === true,
    streaks: () => [...streaks],
    progress: () => welcomes,
    scores: () => [...scores],
    justEarned: () => [...justEarned],
    takeEvents: events.take,
    longestSeconds: seconds + familyCount * STILL_SECONDS,
  };
}
