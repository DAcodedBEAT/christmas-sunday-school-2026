import { clamp, higherScoreIfAnyoneScored } from "../scoring.js";
import { PALETTE } from "../art/palette.js";
import { spriteCanvas } from "../art/raster.js";
import {
  PIXEL,
  PLAYER_COLORS,
  drawHalo,
  drawSecondsLeft,
  drawSprite,
  drawText,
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

const LANE_LEFT = 35;
const LANE_WIDTH = 1530;
const LANE_HALF_HEIGHT = 125;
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
const HILLS = [
  { width: 240, height: 70 },
  { width: 180, height: 110 },
  { width: 280, height: 50 },
  { width: 200, height: 95 },
];
const HILL_PERIOD = HILLS.reduce((total, hill) => total + hill.width, 0);
const HILL_CAP_SHARE = 0.5;
const HILL_CAP_HEIGHT = 25;
const STARS = [
  { x: 470, y: -60 },
  { x: 1120, y: -95 },
  { x: 1280, y: -65 },
  { x: 1430, y: -100 },
  { x: 1530, y: -60 },
];
const ROAD_MARK = { spacing: 140, width: 25, height: 10, top: 105, color: PALETTE.amber1 };
const ROCK_BASE = { width: 80, height: 35, color: PALETTE.unlitPale };
const ROCK_CAP = { width: 50, height: 20, color: PALETTE.stone };
const STREAM_RIPPLE = { inset: 10, top: 90, height: 5, color: PALETTE.white };
const STREAM_COLOR = PALETTE.night3;
const TOWN_SCALE = 2;
const TOWN_HALO_RADIUS = 150;
const TOWN_HALO_HEIGHT = 40;

const LABEL_SECONDS = 2.5;
const LABEL_X = 800;
const LABEL_Y = -95;
const LABEL_COLOR = PALETTE.light;
const HINT_WORDS = "Jump!";
const HINT_DISTANCE = 600;
const HINT_Y = -20;
const HINT_COLOR = PALETTE.light;
const STUMBLE_WORDS = "Stumble!";
const STUMBLE_Y = -60;
const STUMBLE_X = GROUP_X + 260;
const STUMBLE_COLOR = PALETTE.ruby;

const STRIP = { left: 200, right: 1320, y: 815, height: 20 };
const STRIP_MARKER_SIZE = 30;
const STRIP_MARKER_YS = [790, 860];
const STRIP_TOWN = { x: 1430, y: 822 };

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

function wrapped(value, period) {
  return ((value % period) + period) % period;
}

function drawSpriteFrom(ctx, id, { centerX, bottom, rows, scale = 1 }) {
  const sprite = spriteCanvas(id);
  const shownRows = Math.min(rows ?? sprite.height, sprite.height);
  const width = sprite.width * PIXEL * scale;
  const height = shownRows * PIXEL * scale;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    sprite,
    0,
    0,
    sprite.width,
    shownRows,
    snap(centerX - width / 2),
    snap(bottom - height),
    width,
    height,
  );
}

function drawBand(ctx, centre, top, bottom, color) {
  ctx.fillStyle = color;
  ctx.fillRect(LANE_LEFT, centre + top, LANE_WIDTH, bottom - top);
}

function drawHill(ctx, left, horizon, { width, height }, color) {
  const capWidth = width * HILL_CAP_SHARE;
  fillPanel(ctx, {
    x: left + (width - capWidth) / 2,
    y: horizon - height - HILL_CAP_HEIGHT,
    width: capWidth,
    height: HILL_CAP_HEIGHT + PIXEL,
    color,
  });
  fillPanel(ctx, { x: left, y: horizon - height, width, height, color });
}

function drawHills(ctx, centre, distance, stretch) {
  const horizon = centre + (stretch.water ? RIVER_TOP : ROAD_TOP);
  let left = LANE_LEFT - wrapped(distance * HILL_PARALLAX, HILL_PERIOD);
  while (left < LANE_LEFT + LANE_WIDTH) {
    HILLS.forEach((hill) => {
      drawHill(ctx, left, horizon, hill, stretch.hills);
      left += hill.width;
    });
  }
}

function drawStars(ctx, centre) {
  STARS.forEach((star) => drawSprite(ctx, "spark", star.x, centre + star.y));
}

function drawRoadMarks(ctx, centre, distance) {
  let x = LANE_LEFT - wrapped(distance, ROAD_MARK.spacing);
  for (; x < LANE_LEFT + LANE_WIDTH; x += ROAD_MARK.spacing) {
    ctx.fillStyle = ROAD_MARK.color;
    ctx.fillRect(snap(x), centre + ROAD_MARK.top, ROAD_MARK.width, ROAD_MARK.height);
  }
}

function drawBackdrop(ctx, centre, distance, stretch) {
  drawBand(ctx, centre, -LANE_HALF_HEIGHT, LANE_HALF_HEIGHT, stretch.sky);
  if (stretch.stars) drawStars(ctx, centre);
  drawHills(ctx, centre, distance, stretch);
  if (stretch.water) fillPanel(ctx, waterBand(centre, stretch.water));
  fillPanel(ctx, roadBand(centre, stretch.road));
  drawRoadMarks(ctx, centre, distance);
}

function waterBand(centre, color) {
  return {
    x: LANE_LEFT,
    y: centre + RIVER_TOP,
    width: LANE_WIDTH,
    height: ROAD_TOP - RIVER_TOP,
    color,
  };
}

function roadBand(centre, color) {
  return {
    x: LANE_LEFT,
    y: centre + ROAD_TOP,
    width: LANE_WIDTH,
    height: LANE_HALF_HEIGHT - ROAD_TOP,
    color,
  };
}

function drawRock(ctx, x, centre) {
  const bottom = centre + FEET;
  fillPanel(ctx, { ...ROCK_BASE, x: x - ROCK_BASE.width / 2, y: bottom - ROCK_BASE.height });
  fillPanel(ctx, {
    ...ROCK_CAP,
    x: x - ROCK_CAP.width / 2,
    y: bottom - ROCK_BASE.height - ROCK_CAP.height,
  });
}

function drawStream(ctx, x, centre) {
  const width = OBSTACLE_LENGTHS[STREAM];
  const height = LANE_HALF_HEIGHT - ROAD_TOP;
  fillPanel(ctx, { x, y: centre + ROAD_TOP, width, height, color: STREAM_COLOR });
  ctx.fillStyle = STREAM_RIPPLE.color;
  ctx.fillRect(
    snap(x + STREAM_RIPPLE.inset),
    centre + STREAM_RIPPLE.top,
    width - 2 * STREAM_RIPPLE.inset,
    STREAM_RIPPLE.height,
  );
}

function drawTravellers(ctx, centre, traveller) {
  const shift = stumbleShake(traveller);
  const lift = jumpLift(traveller) + (airborne(traveller) ? 0 : strideBob(traveller));
  drawSpriteFrom(ctx, "mary", {
    centerX: MARY_X + shift,
    bottom: centre + MARY_SEAT - lift,
    rows: MARY_SHOWN_ROWS,
  });
  drawSpriteFrom(ctx, "donkey", { centerX: DONKEY_X + shift, bottom: centre + FEET - lift });
  drawSpriteFrom(ctx, "joseph", { centerX: JOSEPH_X + shift, bottom: centre + JOSEPH_FEET - lift });
}

function drawStrip(ctx, travellers, roadLength) {
  const width = STRIP.right - STRIP.left;
  STRETCHES.forEach((stretch, index) => {
    const left = STRIP.left + (index * width) / STRETCHES.length;
    fillPanel(ctx, {
      x: left,
      y: STRIP.y,
      width: width / STRETCHES.length,
      height: STRIP.height,
      color: stretch.strip,
    });
  });
  drawSprite(ctx, "town", STRIP_TOWN.x, STRIP_TOWN.y);
  travellers.forEach((traveller, player) => {
    const x = STRIP.left + (width * traveller.distance) / roadLength;
    fillPanel(ctx, {
      x: x - STRIP_MARKER_SIZE / 2,
      y: STRIP_MARKER_YS[player] - STRIP_MARKER_SIZE / 2,
      width: STRIP_MARKER_SIZE,
      height: STRIP_MARKER_SIZE,
      color: PLAYER_COLORS[player],
    });
  });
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
      const onScreen = screenX(traveller, obstacle.end) > LANE_LEFT - ROCK_BASE.width;
      return onScreen && ahead < obstacle.stretch.sightDistance;
    });
  }

  function drawObstacles(ctx, centre, traveller) {
    visibleObstacles(traveller).forEach((obstacle) => {
      const x = screenX(traveller, obstacle.at);
      if (obstacle.kind === STREAM) drawStream(ctx, x, centre);
      else drawRock(ctx, x, centre);
    });
  }

  function drawTown(ctx, centre, traveller) {
    const left = screenX(traveller, roadLength);
    if (left > LANE_LEFT + LANE_WIDTH) return;
    const width = spriteCanvas("town").width * PIXEL * TOWN_SCALE;
    const middle = left + width / 2;
    if (traveller.distance >= roadLength) {
      drawHalo(ctx, middle, centre + FEET - TOWN_HALO_HEIGHT, TOWN_HALO_RADIUS);
    }
    drawSpriteFrom(ctx, "town", { centerX: middle, bottom: centre + FEET, scale: TOWN_SCALE });
  }

  function drawScene(ctx, centre, traveller) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(LANE_LEFT, centre - LANE_HALF_HEIGHT, LANE_WIDTH, 2 * LANE_HALF_HEIGHT);
    ctx.clip();
    drawBackdrop(ctx, centre, traveller.distance, STRETCHES[traveller.stretch]);
    drawTown(ctx, centre, traveller);
    drawObstacles(ctx, centre, traveller);
    drawTravellers(ctx, centre, traveller);
    ctx.restore();
  }

  function drawHint(ctx, centre, traveller) {
    const first = obstacles[0];
    if (!first || traveller.nextObstacle > 0) return;
    if (first.at - traveller.distance > HINT_DISTANCE) return;
    drawText(ctx, HINT_WORDS, screenX(traveller, first.at), centre + HINT_Y, HINT_COLOR);
  }

  function drawWords(ctx, centre, traveller) {
    if (traveller.sinceStretch < LABEL_SECONDS && result === null) {
      drawText(ctx, STRETCHES[traveller.stretch].name, LABEL_X, centre + LABEL_Y, LABEL_COLOR);
    }
    if (traveller.stumbleLeft > 0) {
      drawText(ctx, STUMBLE_WORDS, STUMBLE_X, centre + STUMBLE_Y, STUMBLE_COLOR);
    }
    drawHint(ctx, centre, traveller);
  }

  function draw(ctx) {
    travellers.forEach((traveller, player) => {
      const centre = laneY(player);
      drawScene(ctx, centre, traveller);
      drawWords(ctx, centre, traveller);
    });
    drawStrip(ctx, travellers, roadLength);
    drawSecondsLeft(ctx, secondsLeft, seconds);
  }

  return { update, draw, winner: () => result, longestSeconds: seconds };
}
