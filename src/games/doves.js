import { higherScoreIfAnyoneScored } from "../scoring.js";
import { PALETTE } from "../art/palette.js";
import { spriteCanvas } from "../art/raster.js";
import {
  PIXEL,
  PLAYER_COLORS,
  drawHalo,
  drawSecondsLeft,
  drawText,
  fillPanel,
  laneY,
  snap,
} from "../stage.js";

const FAMILY = "family";
const ONE_DOVE = "oneDove";
const NO_BABY = "noBaby";
const LAMB = "lamb";
const BASKET = "basket";
const TRAVELLERS = "travellers";
const EASY_DECOYS = [LAMB, BASKET, TRAVELLERS];
const NEAR_MISSES = [ONE_DOVE, NO_BABY];
const STAGES = [
  { from: 0, nearMissChance: 0 },
  { from: 0.35, nearMissChance: 0.5 },
  { from: 0.7, nearMissChance: 0.85 },
];

const DWELL_SHARE = 0.5;
const CLOSE_WALK_SHARE = 0.25;
const PAIRS_FROM_PROGRESS = 0.75;
const END_MARGIN_SECONDS = 0.5;
const STILL_SECONDS = 1.2;
const LOCK_SECONDS = 1.5;

const SCENE = { x: 290, y: 40, width: 1280, height: 820 };
const GATE_X = SCENE.x + SCENE.width / 2;
const WALK_DISTANCE = 1000;
const FEET_Y = 820;
const FIGURE_SCALE = 3;
const PROP_SCALE = 2;
const SKY = { bottom: 230, panes: 10, colors: [PALETTE.night4, PALETTE.night3] };
const CORNICE = { y: 230, height: 30, color: PALETTE.white };
const WALL = { top: 260, bottom: 710, rowHeight: 90, blockWidth: 210, color: PALETTE.sand };
const FLOOR = { top: 710, tileWidth: 160, colors: [PALETTE.stone, PALETTE.unlitPale] };
const PILLARS = [
  { x: 615, y: 330, width: 50, height: 380, color: PALETTE.white },
  { x: 1185, y: 330, width: 50, height: 380, color: PALETTE.white },
];
const LINTEL = { x: 595, y: 300, width: 660, height: 30, color: PALETTE.amber2 };
const DOORWAY_STEPS = [
  { x: 665, y: 400, width: 520, height: 310 },
  { x: 705, y: 370, width: 440, height: 30 },
  { x: 755, y: 340, width: 340, height: 30 },
];
const DOORWAY_EMPTY_COLOR = PALETTE.night1;
const DOORWAY_OCCUPIED_COLOR = PALETTE.green2;
const LOOK_FOR = {
  panel: { x: 790, y: 70, width: 270, height: 130, color: PALETTE.light },
  parts: [
    { sprite: "templeBaby", x: 860, feet: 180 },
    { sprite: "templeDove", x: 950, feet: 175 },
    { sprite: "templeDove", x: 1015, feet: 175 },
  ],
};
const SIMEON = { x: 1440, feet: FEET_Y, haloRadius: 230, haloRise: 190 };
const FAMILY_HALO = { radius: 330, rise: 190 };

const WOMAN = { sprite: "mary", dx: -120, rise: 0 };
const MAN = { sprite: "joseph", dx: 120, rise: 0 };
const BABY = { sprite: "templeBaby", dx: -110, rise: 150, scale: PROP_SCALE };
const FIRST_DOVE = { sprite: "templeDove", dx: 20, rise: 200, scale: PROP_SCALE };
const SECOND_DOVE = { sprite: "templeDove", dx: 220, rise: 200, scale: PROP_SCALE };
const GROUP_PARTS = {
  [FAMILY]: [WOMAN, MAN, BABY, FIRST_DOVE, SECOND_DOVE],
  [ONE_DOVE]: [WOMAN, MAN, BABY, FIRST_DOVE],
  [NO_BABY]: [WOMAN, MAN, FIRST_DOVE, SECOND_DOVE],
  [LAMB]: [
    { sprite: "shepherd", dx: -100, rise: 0 },
    { sprite: "sheep", dx: 110, rise: 0, scale: PROP_SCALE },
  ],
  [BASKET]: [
    { sprite: "anna", dx: 0, rise: 0 },
    { sprite: "templeBasket", dx: 0, rise: 335, scale: PROP_SCALE },
  ],
  [TRAVELLERS]: [
    { sprite: "templeTraveller", dx: -110, rise: 0 },
    { sprite: "templeTraveller", dx: 110, rise: 0 },
  ],
};

const SCORE = { left: 45, width: 210, rows: 2, columns: 3, offsetY: -45, paneShare: 0.8 };
const LARGEST_SCORE_SPACING = 75;
const UNLIT_SCORE_COLOR = PALETTE.unlitDark;
const SCORED_HALO_RADIUS = 110;
const WAIT_WORDS = "Wait";
const WAIT_COLOR = PALETTE.ruby;
const WAIT_OFFSET_Y = 95;
const WAIT_X = SCORE.left + SCORE.width / 2;

function lerp(from, to, share) {
  return from + (to - from) * share;
}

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
  return { walkFrom, arriveAt, leaveAt: arriveAt + interval * DWELL_SHARE, progress };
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
  }));
}

function placeInQueue(group, time) {
  if (time < group.walkFrom) return null;
  if (time < group.arriveAt) return (time - group.arriveAt) / walkSeconds(group);
  if (time < group.leaveAt) return 0;
  const leaving = (time - group.leaveAt) / group.exitSeconds;
  return leaving <= 1 ? leaving : null;
}

function drawStanding(ctx, id, { x, feet, scale = FIGURE_SCALE }) {
  const sprite = spriteCanvas(id);
  const [width, height] = [sprite.width, sprite.height].map((size) => size * PIXEL * scale);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite, snap(x - width / 2), snap(feet - height), width, height);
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
  LOOK_FOR.parts.forEach(({ sprite, x, feet }) => drawStanding(ctx, sprite, { x, feet, scale: 1 }));
}

function drawGroup(ctx, kind, x) {
  GROUP_PARTS[kind].forEach(({ sprite, dx, rise, scale }) => {
    drawStanding(ctx, sprite, { x: x + dx, feet: FEET_Y - rise, scale });
  });
}

function clipToScene(ctx) {
  ctx.beginPath();
  ctx.rect(SCENE.x, SCENE.y, SCENE.width, SCENE.height);
  ctx.clip();
}

function scoreSpacing(families) {
  const across = Math.max(SCORE.columns, Math.ceil(families / SCORE.rows));
  return Math.min(LARGEST_SCORE_SPACING, SCORE.width / across);
}

function scorePane(player, index, families) {
  const spacing = scoreSpacing(families);
  const across = Math.round(SCORE.width / spacing);
  const size = spacing * SCORE.paneShare;
  const x = SCORE.left + (index % across) * spacing;
  const y = laneY(player) + SCORE.offsetY + Math.floor(index / across) * spacing - size / 2;
  return { x, y, width: size, height: size };
}

export function createDoves({
  seconds = 50,
  families = 6,
  startInterval = 3.6,
  endInterval = 1.6,
  random = Math.random,
} = {}) {
  const groups = planGroups({ seconds, families, startInterval, endInterval, random });
  const familyCount = groups.filter((group) => group.kind === FAMILY).length;
  const scores = [0, 0];
  const lockedUntil = [-Infinity, -Infinity];
  let thankful = [];
  let held = null;
  let elapsed = 0;
  let queueTime = 0;
  let stillLeft = 0;
  let result = null;

  function groupInGateway() {
    return groups.find((group) => queueTime >= group.arriveAt && queueTime < group.leaveAt);
  }

  function freshPresses(inputs) {
    held ??= inputs.map((input) => input.pressed);
    const presses = inputs.map((input, player) => input.pressed && !held[player]);
    held = inputs.map((input) => input.pressed);
    return presses;
  }

  function lockedOut(player) {
    return elapsed < lockedUntil[player];
  }

  function welcome(group, pressers) {
    group.claimed = true;
    pressers.forEach((player) => (scores[player] += 1));
    thankful = pressers;
    stillLeft = STILL_SECONDS;
  }

  function miss(player) {
    scores[player] = Math.max(0, scores[player] - 1);
    lockedUntil[player] = elapsed + LOCK_SECONDS;
  }

  function judge(presses) {
    const pressers = [0, 1].filter((player) => presses[player] && !lockedOut(player));
    if (pressers.length === 0) return;
    const group = groupInGateway();
    if (group?.kind !== FAMILY) pressers.forEach(miss);
    else if (!group.claimed) welcome(group, pressers);
  }

  function update(inputs, dt) {
    if (result !== null) return;
    const presses = freshPresses(inputs);
    elapsed += dt;
    if (stillLeft === 0) judge(presses);
    const resting = Math.min(stillLeft, dt);
    stillLeft -= resting;
    queueTime += dt - resting;
    if (queueTime >= seconds) result = higherScoreIfAnyoneScored(scores);
  }

  function drawQueue(ctx) {
    groups.forEach((group) => {
      const place = placeInQueue(group, queueTime);
      if (place !== null) drawGroup(ctx, group.kind, GATE_X + place * WALK_DISTANCE);
    });
  }

  function drawSimeon(ctx) {
    const lifting = stillLeft > 0;
    if (lifting) {
      drawHalo(ctx, GATE_X, FEET_Y - FAMILY_HALO.rise, FAMILY_HALO.radius);
      drawHalo(ctx, SIMEON.x, SIMEON.feet - SIMEON.haloRise, SIMEON.haloRadius);
    }
    drawStanding(ctx, lifting ? "elderLifting" : "templeSimeon", {
      x: SIMEON.x,
      feet: SIMEON.feet,
    });
  }

  function drawScene(ctx) {
    fillPanel(ctx, { ...SCENE, color: PALETTE.wall });
    ctx.save();
    clipToScene(ctx);
    drawSky(ctx);
    drawLookFor(ctx);
    drawWall(ctx);
    drawFloor(ctx);
    drawGate(ctx, groupInGateway() !== undefined);
    drawSimeon(ctx);
    drawQueue(ctx);
    ctx.restore();
  }

  function drawScore(ctx, player) {
    const waiting = lockedOut(player);
    const edge = waiting ? WAIT_COLOR : PALETTE.lead;
    for (let index = 0; index < familyCount; index += 1) {
      const pane = scorePane(player, index, familyCount);
      const lit = index < scores[player];
      const justEarned = stillLeft > 0 && thankful.includes(player) && index === scores[player] - 1;
      if (justEarned) {
        drawHalo(ctx, pane.x + pane.width / 2, pane.y + pane.height / 2, SCORED_HALO_RADIUS);
      }
      fillPanel(ctx, { ...pane, color: lit ? PLAYER_COLORS[player] : UNLIT_SCORE_COLOR, edge });
    }
    if (waiting) drawText(ctx, WAIT_WORDS, WAIT_X, laneY(player) + WAIT_OFFSET_Y, WAIT_COLOR);
  }

  function draw(ctx) {
    drawScene(ctx);
    [0, 1].forEach((player) => drawScore(ctx, player));
    drawSecondsLeft(ctx, seconds - queueTime, seconds);
  }

  return {
    update,
    draw,
    winner: () => result,
    inGateway: () => groupInGateway()?.kind ?? null,
    scores: () => [...scores],
    longestSeconds: seconds + familyCount * STILL_SECONDS,
  };
}
