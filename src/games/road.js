import { clamp, higherScoreIfAnyoneScored } from "../scoring.js";
import { PALETTE } from "../art/palette.js";
import {
  LANE_SCENE,
  LANE_SCENE_RIGHT,
  PROGRESS_GOAL,
  clipToLaneScene,
  drawHillRange,
  drawProgressStrip,
  drawRoadMarks,
  drawRock,
  fillLaneBand,
  fillLeadedLaneBand,
} from "../scenery.js";
import {
  PIXEL,
  WORD_COLORS,
  drawHalo,
  drawLaneCaption,
  drawSecondsLeft,
  drawSprite,
  drawStandingSprite,
  fillPanel,
  laneY,
  snap,
} from "../stage.js";

const RESTING_ENERGY = 0.05;
const STRIDING_ENERGY = 0.45;
const TOP_SPEED = 250;
const CATCH_UP_LIMIT = 0.3;
const CATCH_UP_PER_SHARE_BEHIND = 1.5;
const JUMP_SECONDS = 0.6;
const STUMBLE_SECONDS = 1;
const STUMBLE_SETBACK = 110;
const TIE_SHARE_OF_ROAD = 0.01;
const SPACING_JITTER = 0.4;
const CLEAR_ROAD_BEFORE_TOWN = 400;

const ROCK = "rock";
const STREAM = "stream";
const OBSTACLE_LENGTHS = { [ROCK]: 0, [STREAM]: 50 };

const STRETCHES = [
  {
    name: "The hills",
    spacingShare: 1.3,
    streamChance: 0,
    sightDistance: Infinity,
    sky: PALETTE.night4,
    hills: PALETTE.green2,
    road: PALETTE.sand,
    strip: PALETTE.green3,
  },
  {
    name: "The river",
    spacingShare: 1,
    streamChance: 0.6,
    sightDistance: Infinity,
    sky: PALETTE.night3,
    hills: PALETTE.green1,
    road: PALETTE.sand,
    water: PALETTE.blue,
    strip: PALETTE.blue,
  },
  {
    name: "Nightfall",
    spacingShare: 0.7,
    streamChance: 0.5,
    sightDistance: 360,
    sky: PALETTE.night1,
    hills: PALETTE.night2,
    road: PALETTE.unlitMid,
    stars: true,
    strip: PALETTE.night3,
  },
];

const ROAD_TOP = 70;
const RIVER_TOP = 40;
const FEET = 90;
const GROUP_X = 300;
const HIT_X = 340;
const DONKEY_X = GROUP_X;
const MARY_X = GROUP_X - 20;
const MARY_SEAT = 50;
const MARY_SHOWN_ROWS = 15;
const JOSEPH_X = GROUP_X + 55;
const JOSEPH_FEET = 95;
const JUMP_HEIGHT = 60;
const STRIDE_LENGTH = 40;
const STUMBLE_SHAKE_SECONDS = 0.1;

const HILL_PARALLAX = 0.3;
const STARS = [
  { x: 470, y: -60 },
  { x: 1120, y: -95 },
  { x: 1280, y: -65 },
  { x: 1430, y: -100 },
  { x: 1530, y: -60 },
];
const ROAD_MARK_TOP = 105;
const ROCK_SHAPE = { base: { width: 80, height: 35 }, cap: { width: 50, height: 20 } };
const STREAM_COLOR = PALETTE.blue;
const STREAM_BANK = 15;
const STREAM_REACHES = [
  { top: 0, height: 20, shift: 15 },
  { top: 20, height: 20, shift: 0 },
  { top: 40, height: 15, shift: -15 },
];
const STREAM_RIPPLE = { inset: 20, top: 10, height: PIXEL, color: PALETTE.white };
const TOWN_SCALE = 2;
const TOWN_HALF_WIDTH = 140;
const TOWN_HALO_RADIUS = 150;
const TOWN_HALO_HEIGHT = 40;

const LABEL_SECONDS = 2.5;
const HINT_WORDS = "Jump!";
const HINT_DISTANCE = 600;
const STUMBLE_WORDS = "Stumble!";

function walkingSpeed(energy) {
  const effort = (energy - RESTING_ENERGY) / (STRIDING_ENERGY - RESTING_ENERGY);
  return TOP_SPEED * clamp(effort, 0, 1);
}

function catchUpShare(gap, roadLength) {
  return clamp((CATCH_UP_PER_SHARE_BEHIND * gap) / roadLength, 0, CATCH_UP_LIMIT);
}

function newTraveller() {
  return {
    distance: 0,
    sinceJump: Infinity,
    stumbleLeft: 0,
    actionHeld: false,
    nextObstacle: 0,
    stretch: 0,
    sinceStretch: 0,
  };
}

function airborne(traveller) {
  return traveller.sinceJump < JUMP_SECONDS;
}

function jumpLift(traveller) {
  if (!airborne(traveller)) return 0;
  const share = traveller.sinceJump / JUMP_SECONDS;
  return snap(4 * share * (1 - share) * JUMP_HEIGHT);
}

function stumbleShake(traveller) {
  if (traveller.stumbleLeft <= 0) return 0;
  return Math.floor(traveller.stumbleLeft / STUMBLE_SHAKE_SECONDS) % 2 === 0 ? PIXEL : -PIXEL;
}

function strideBob(traveller) {
  return Math.floor(traveller.distance / STRIDE_LENGTH) % 2 === 0 ? 0 : PIXEL;
}

function drawStars(ctx, centre) {
  STARS.forEach((star) => drawSprite(ctx, "spark", star.x, centre + star.y));
}

function drawBackdrop(ctx, centre, distance, stretch) {
  const horizon = stretch.water ? RIVER_TOP : ROAD_TOP;
  fillLaneBand(ctx, centre, -LANE_SCENE.halfHeight, LANE_SCENE.halfHeight, stretch.sky);
  if (stretch.stars) drawStars(ctx, centre);
  drawHillRange(ctx, {
    base: centre + horizon,
    shift: distance * HILL_PARALLAX,
    color: stretch.hills,
  });
  if (stretch.water) fillLeadedLaneBand(ctx, centre, RIVER_TOP, ROAD_TOP, stretch.water);
  fillLeadedLaneBand(ctx, centre, ROAD_TOP, LANE_SCENE.halfHeight, stretch.road);
  drawRoadMarks(ctx, centre + ROAD_MARK_TOP, distance);
}

function drawStream(ctx, x, centre) {
  const width = OBSTACLE_LENGTHS[STREAM] + 2 * STREAM_BANK;
  STREAM_REACHES.forEach(({ top, height, shift }) => {
    const left = x - STREAM_BANK + shift;
    const y = centre + ROAD_TOP + top;
    fillPanel(ctx, { x: left, y, width, height, color: STREAM_COLOR });
    ctx.fillStyle = STREAM_RIPPLE.color;
    ctx.fillRect(
      snap(left + STREAM_RIPPLE.inset),
      y + STREAM_RIPPLE.top,
      width - 2 * STREAM_RIPPLE.inset,
      STREAM_RIPPLE.height,
    );
  });
}

function drawTravellers(ctx, centre, traveller) {
  const shift = stumbleShake(traveller);
  const lift = jumpLift(traveller) + (airborne(traveller) ? 0 : strideBob(traveller));
  drawStandingSprite(ctx, "mary", {
    x: MARY_X + shift,
    feet: centre + MARY_SEAT - lift,
    rows: MARY_SHOWN_ROWS,
  });
  drawStandingSprite(ctx, "donkey", { x: DONKEY_X + shift, feet: centre + FEET - lift });
  drawStandingSprite(ctx, "joseph", { x: JOSEPH_X + shift, feet: centre + JOSEPH_FEET - lift });
}

function drawStrip(ctx, travellers, roadLength) {
  drawProgressStrip(ctx, {
    colors: STRETCHES.map((stretch) => stretch.strip),
    shares: travellers.map((traveller) => traveller.distance / roadLength),
  });
  drawStandingSprite(ctx, "town", PROGRESS_GOAL);
}

export function createRoad({
  seconds = 55,
  roadLength = 6600,
  obstacleSpacing = 600,
  random = Math.random,
} = {}) {
  const obstacles = layObstacles();
  const travellers = [newTraveller(), newTraveller()];
  let secondsLeft = seconds;
  let result = null;

  function stretchAt(distance) {
    const index = Math.floor((distance * STRETCHES.length) / roadLength);
    return clamp(index, 0, STRETCHES.length - 1);
  }

  function nextGap(stretch) {
    const jitter = 1 - SPACING_JITTER / 2 + SPACING_JITTER * random();
    return obstacleSpacing * stretch.spacingShare * jitter;
  }

  function layObstacles() {
    const laid = [];
    let at = nextGap(STRETCHES[0]);
    while (at < roadLength - CLEAR_ROAD_BEFORE_TOWN) {
      const stretch = STRETCHES[stretchAt(at)];
      const kind = random() < stretch.streamChance ? STREAM : ROCK;
      laid.push({ at, end: at + OBSTACLE_LENGTHS[kind], kind, stretch });
      at += nextGap(stretch);
    }
    return laid;
  }

  function startJumpOnFreshPress(traveller, action) {
    const fresh = action && !traveller.actionHeld;
    traveller.actionHeld = action;
    if (fresh && !airborne(traveller) && traveller.stumbleLeft <= 0) traveller.sinceJump = 0;
  }

  function stride(traveller, energy, gap, dt) {
    if (traveller.stumbleLeft > 0) return 0;
    return walkingSpeed(energy) * (1 + catchUpShare(gap, roadLength)) * dt;
  }

  function meetObstacle(traveller, from, to) {
    const obstacle = obstacles[traveller.nextObstacle];
    if (!obstacle || to < obstacle.at) return to;
    const touched = !airborne(traveller) && from <= obstacle.end;
    if (!touched && to <= obstacle.end) return to;
    traveller.nextObstacle += 1;
    if (!touched) return to;
    traveller.stumbleLeft = STUMBLE_SECONDS;
    return Math.max(Math.min(to, obstacle.at) - STUMBLE_SETBACK, 0);
  }

  function noteStretch(traveller, dt) {
    const stretch = stretchAt(traveller.distance);
    traveller.sinceStretch = stretch === traveller.stretch ? traveller.sinceStretch + dt : 0;
    traveller.stretch = stretch;
  }

  function move(traveller, input, gap, dt) {
    startJumpOnFreshPress(traveller, Boolean(input.action));
    const from = traveller.distance;
    const to = Math.min(from + stride(traveller, input.energy, gap, dt), roadLength);
    traveller.distance = meetObstacle(traveller, from, to);
    traveller.sinceJump += dt;
    traveller.stumbleLeft = Math.max(traveller.stumbleLeft - dt, 0);
    noteStretch(traveller, dt);
  }

  function decide() {
    const distances = travellers.map((traveller) => traveller.distance);
    if (distances.some((distance) => distance >= roadLength)) {
      return higherScoreIfAnyoneScored(distances);
    }
    if (secondsLeft > 0) return null;
    return higherScoreIfAnyoneScored(distances, roadLength * TIE_SHARE_OF_ROAD);
  }

  function update(inputs, dt) {
    if (result !== null) return;
    const lead = Math.max(...travellers.map((traveller) => traveller.distance));
    travellers.forEach((traveller, player) => {
      move(traveller, inputs[player], lead - traveller.distance, dt);
    });
    secondsLeft -= dt;
    result = decide();
  }

  function screenX(traveller, at) {
    return HIT_X + at - traveller.distance;
  }

  function visibleObstacles(traveller) {
    return obstacles.filter((obstacle) => {
      const ahead = obstacle.at - traveller.distance;
      const onScreen = screenX(traveller, obstacle.end) > LANE_SCENE.left - ROCK_SHAPE.base.width;
      return onScreen && ahead < obstacle.stretch.sightDistance;
    });
  }

  function drawObstacles(ctx, centre, traveller) {
    visibleObstacles(traveller).forEach((obstacle) => {
      const x = screenX(traveller, obstacle.at);
      if (obstacle.kind === STREAM) drawStream(ctx, x, centre);
      else drawRock(ctx, { ...ROCK_SHAPE, x, bottom: centre + FEET });
    });
  }

  function drawTown(ctx, centre, traveller) {
    const middle = screenX(traveller, roadLength) + TOWN_HALF_WIDTH;
    if (middle - TOWN_HALF_WIDTH > LANE_SCENE_RIGHT) return;
    if (traveller.distance >= roadLength) {
      drawHalo(ctx, middle, centre + FEET - TOWN_HALO_HEIGHT, TOWN_HALO_RADIUS);
    }
    drawStandingSprite(ctx, "town", { x: middle, feet: centre + FEET, scale: TOWN_SCALE });
  }

  function drawScene(ctx, centre, traveller) {
    ctx.save();
    clipToLaneScene(ctx, centre);
    drawBackdrop(ctx, centre, traveller.distance, STRETCHES[traveller.stretch]);
    drawTown(ctx, centre, traveller);
    drawObstacles(ctx, centre, traveller);
    drawTravellers(ctx, centre, traveller);
    ctx.restore();
  }

  function firstObstacleIsNear(traveller) {
    const first = obstacles[0];
    if (!first || traveller.nextObstacle > 0) return false;
    return first.at - traveller.distance <= HINT_DISTANCE;
  }

  function captionFor(traveller) {
    if (traveller.stumbleLeft > 0) return { words: STUMBLE_WORDS, color: WORD_COLORS.warning };
    if (firstObstacleIsNear(traveller)) return { words: HINT_WORDS };
    if (traveller.sinceStretch < LABEL_SECONDS && result === null) {
      return { words: STRETCHES[traveller.stretch].name };
    }
    return null;
  }

  function drawWords(ctx, player, traveller) {
    const caption = captionFor(traveller);
    if (caption) drawLaneCaption(ctx, player, caption.words, caption.color);
  }

  function draw(ctx) {
    travellers.forEach((traveller, player) => {
      drawScene(ctx, laneY(player), traveller);
      drawWords(ctx, player, traveller);
    });
    drawStrip(ctx, travellers, roadLength);
    drawSecondsLeft(ctx, secondsLeft, seconds);
  }

  return { update, draw, winner: () => result, longestSeconds: seconds };
}
