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
import { drawCast } from "./cast.js";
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
import { BAD, BIG, GOOD, createEventLog } from "./events.js";
import { bothPlayers } from "./inputs.js";
import { easedEffort, rubberBand } from "./blend.js";

const TOP_SPEED = 150;
const CATCH_UP = { limit: 0.3, brake: 0.05, deadBand: 0, slope: 25 };
const JUMP_SECONDS = 0.8;
const JUMP_RECOVERY_SECONDS = 0.4;
const STUMBLE = { seconds: 0.6, setback: 50 };
const TRAILING_STUMBLE = { seconds: 0.2, setback: 0 };
const TIE_SHARE_OF_ROAD = 0.01;
const SPACING_JITTER = 0.4;
const CLEAR_ROAD_BEFORE_TOWN = 400;
const CLEARS_FOR_BOOST = 3;
const TRAILING_CLEARS_FOR_BOOST = 2;
const BOOST_SECONDS = 3;
const BOOST_SPEED = 1.15;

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
    farHills: PALETTE.night3,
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
    farHills: PALETTE.night2,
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
    farHills: PALETTE.night3,
    road: PALETTE.unlitMid,
    stars: true,
    strip: PALETTE.night3,
  },
];

const ROAD_TOP = 70;
const RIVER_TOP = 40;
const FEET = 105;
const GROUP_X = 310;
const HIT_X = 340;
const JUMP_HEIGHT = 55;
const STRIDE_LENGTH = 40;
const JUMP_SQUASH = { kind: "hop", clock: "sinceJump", seconds: JUMP_SECONDS, height: 0 };
const STUMBLE_SHAKE = {
  kind: "shiver",
  clock: "sinceStumble",
  seconds: STUMBLE.seconds,
  every: 0.1,
};

const HILL_PARALLAX = 0.3;
const FAR_HILLS = { parallax: 0.12, heightShare: 0.55 };
const CLEARED_SECONDS = 0.8;
const CLEARED_WORDS = "Made it!";
const STARS = [
  { x: 470, y: -60 },
  { x: 1120, y: -95 },
  { x: 1280, y: -65 },
  { x: 1430, y: -100 },
  { x: 1530, y: -60 },
];
const ROAD_MARK_TOP = 115;
const ROCK_SHAPE = { base: { width: 80, height: 28 }, cap: { width: 50, height: 14 } };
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
const JUMP_WORDS = "Jump!";
const STUMBLE_WORDS = "Stumble!";
const BOOST_WORDS = "Zoom!";
const READY_WORDS = "Get ready...";
const READY_DISTANCE = 480;
const JUMP_CUE_DISTANCE = 240;
const SPARKLES = [
  { behind: 30, height: 15, phase: 0 },
  { behind: 60, height: 40, phase: 2 },
  { behind: 90, height: 25, phase: 4 },
];
const SPARKLE_WOBBLE = 10;
const SPARKLE_SPEED = 12;
const JUMP_GLOW = { radius: 75, rise: 25 };

function newTraveler() {
  return {
    distance: 0,
    behind: 0,
    stepped: 0,
    setback: 0,
    sinceJump: Infinity,
    stumbleLeft: 0,
    sinceClear: Infinity,
    clears: 0,
    boostLeft: 0,
    nextObstacle: 0,
    stretch: 0,
    sinceStretch: 0,
  };
}

function airborne(traveler) {
  return traveler.sinceJump < JUMP_SECONDS;
}

function boosting(traveler) {
  return traveler.boostLeft > 0;
}

function readyToJump(traveler) {
  return traveler.sinceJump >= JUMP_SECONDS + JUMP_RECOVERY_SECONDS && traveler.stumbleLeft <= 0;
}

function jumpLift(traveler) {
  if (!airborne(traveler)) return 0;
  const share = traveler.sinceJump / JUMP_SECONDS;
  return snap(4 * share * (1 - share) * JUMP_HEIGHT);
}

function gait(traveler) {
  if (airborne(traveler)) return [];
  return [{ kind: "walk", clock: "strides", stepSeconds: 2 * STRIDE_LENGTH }];
}

function travelersActor(center, traveler) {
  return {
    sprite: "travelers",
    x: GROUP_X,
    feet: center + FEET,
    hop: jumpLift(traveler) / PIXEL,
    shadow: true,
    motions: [...gait(traveler), JUMP_SQUASH, STUMBLE_SHAKE],
  };
}

function travelerClocks(traveler) {
  return {
    strides: traveler.distance,
    sinceJump: traveler.sinceJump,
    sinceStumble: STUMBLE.seconds - traveler.stumbleLeft,
  };
}

function drawStars(ctx, center) {
  STARS.forEach((star) => drawSprite(ctx, "spark", star.x, center + star.y));
}

function drawBackdrop(ctx, center, distance, stretch) {
  const horizon = stretch.water ? RIVER_TOP : ROAD_TOP;
  fillLaneBand(ctx, center, -LANE_SCENE.halfHeight, LANE_SCENE.halfHeight, stretch.sky);
  if (stretch.stars) drawStars(ctx, center);
  drawHillRange(ctx, {
    base: center + horizon,
    shift: distance * FAR_HILLS.parallax,
    color: stretch.farHills,
    heightShare: FAR_HILLS.heightShare,
  });
  drawHillRange(ctx, {
    base: center + horizon,
    shift: distance * HILL_PARALLAX,
    color: stretch.hills,
  });
  if (stretch.water) fillLeadedLaneBand(ctx, center, RIVER_TOP, ROAD_TOP, stretch.water);
  fillLeadedLaneBand(ctx, center, ROAD_TOP, LANE_SCENE.halfHeight, stretch.road);
  drawRoadMarks(ctx, center + ROAD_MARK_TOP, distance);
}

function drawStream(ctx, x, center) {
  const width = OBSTACLE_LENGTHS[STREAM] + 2 * STREAM_BANK;
  STREAM_REACHES.forEach(({ top, height, shift }) => {
    const left = x - STREAM_BANK + shift;
    const y = center + ROAD_TOP + top;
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

function drawSparkles(ctx, center, traveler) {
  if (!boosting(traveler)) return;
  SPARKLES.forEach(({ behind, height, phase }) => {
    const wobble = Math.sin(traveler.boostLeft * SPARKLE_SPEED + phase) * SPARKLE_WOBBLE;
    drawSprite(ctx, "spark", GROUP_X - behind, center + FEET - height + wobble);
  });
}

function drawTravelers(ctx, center, traveler) {
  drawSparkles(ctx, center, traveler);
  drawCast(ctx, travelersActor(center, traveler), travelerClocks(traveler));
}

function drawStrip(ctx, travelers, roadLength) {
  drawProgressStrip(ctx, {
    colors: STRETCHES.map((stretch) => stretch.strip),
    shares: travelers.map((traveler) => traveler.distance / roadLength),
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
  const travelers = [newTraveler(), newTraveler()];
  let secondsLeft = seconds;
  let result = null;
  const events = createEventLog();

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

  function startJumpOnSwing(traveler, swing) {
    if (swing && readyToJump(traveler)) traveler.sinceJump = 0;
  }

  function stride(traveler, energy, margin, dt) {
    if (traveler.stumbleLeft > 0) return 0;
    const boost = boosting(traveler) ? BOOST_SPEED : 1;
    return TOP_SPEED * easedEffort(energy) * rubberBand(margin, roadLength, CATCH_UP) * boost * dt;
  }

  function clearObstacle(traveler, player) {
    traveler.clears += 1;
    traveler.sinceClear = 0;
    events.push(GOOD, player, GROUP_X);
    const needed = traveler.behind > 0 ? TRAILING_CLEARS_FOR_BOOST : CLEARS_FOR_BOOST;
    if (traveler.clears < needed) return;
    traveler.clears = 0;
    traveler.boostLeft = BOOST_SECONDS;
    events.push(BIG, player, GROUP_X);
  }

  function stumble(traveler, player) {
    traveler.clears = 0;
    traveler.boostLeft = 0;
    const cost = traveler.behind > 0 ? TRAILING_STUMBLE : STUMBLE;
    traveler.stumbleLeft = cost.seconds;
    traveler.setback = cost.setback;
    events.push(BAD, player, GROUP_X);
  }

  function meetObstacle(traveler, from, to, player) {
    const obstacle = obstacles[traveler.nextObstacle];
    if (!obstacle || to < obstacle.at) return to;
    const touched = !airborne(traveler) && from <= obstacle.end;
    if (!touched && to <= obstacle.end) return to;
    traveler.nextObstacle += 1;
    if (!touched) {
      clearObstacle(traveler, player);
      return to;
    }
    stumble(traveler, player);
    return Math.max(Math.min(to, obstacle.at) - traveler.setback, 0);
  }

  function noteStretch(traveler, dt, player) {
    const stretch = stretchAt(traveler.distance);
    if (stretch !== traveler.stretch) events.push(BIG, player, GROUP_X);
    traveler.sinceStretch = stretch === traveler.stretch ? traveler.sinceStretch + dt : 0;
    traveler.stretch = stretch;
  }

  function move(traveler, input, margin, dt, player) {
    traveler.behind = -margin;
    startJumpOnSwing(traveler, input.swing);
    const from = traveler.distance;
    traveler.stepped = from + stride(traveler, input.energy, margin, dt);
    const to = Math.min(traveler.stepped, roadLength);
    traveler.distance = meetObstacle(traveler, from, to, player);
    traveler.sinceJump += dt;
    traveler.sinceClear += dt;
    traveler.stumbleLeft = Math.max(traveler.stumbleLeft - dt, 0);
    traveler.boostLeft = Math.max(traveler.boostLeft - dt, 0);
    noteStretch(traveler, dt, player);
  }

  function decide() {
    const distances = travelers.map((traveler) => traveler.distance);
    if (distances.some((distance) => distance >= roadLength)) {
      return higherScoreIfAnyoneScored(
        travelers.map((traveler) =>
          traveler.distance >= roadLength ? traveler.stepped : traveler.distance,
        ),
      );
    }
    if (secondsLeft > 0) return null;
    return higherScoreIfAnyoneScored(distances, roadLength * TIE_SHARE_OF_ROAD);
  }

  function update(givenInputs, dt) {
    const inputs = bothPlayers(givenInputs);
    if (result !== null) return;
    const [first, second] = travelers.map((traveler) => traveler.distance);
    travelers.forEach((traveler, player) => {
      const margin = player === 0 ? first - second : second - first;
      move(traveler, inputs[player], margin, dt, player);
    });
    secondsLeft -= dt;
    result = decide();
  }

  function screenX(traveler, at) {
    return HIT_X + at - traveler.distance;
  }

  function visibleObstacles(traveler) {
    return obstacles.filter((obstacle) => {
      const ahead = obstacle.at - traveler.distance;
      const onScreen = screenX(traveler, obstacle.end) > LANE_SCENE.left - ROCK_SHAPE.base.width;
      return onScreen && ahead < obstacle.stretch.sightDistance;
    });
  }

  function drawObstacles(ctx, center, traveler) {
    visibleObstacles(traveler).forEach((obstacle) => {
      const x = screenX(traveler, obstacle.at);
      if (obstacle === obstacleToJumpNow(traveler)) drawJumpGlow(ctx, center, x, obstacle);
      if (obstacle.kind === STREAM) drawStream(ctx, x, center);
      else drawRock(ctx, { ...ROCK_SHAPE, x, bottom: center + FEET });
    });
  }

  function obstacleToJumpNow(traveler) {
    const jumpNow = !airborne(traveler) && distanceToObstacle(traveler) <= JUMP_CUE_DISTANCE;
    return jumpNow ? obstacles[traveler.nextObstacle] : null;
  }

  function drawJumpGlow(ctx, center, x, obstacle) {
    const middle = x + (obstacle.end - obstacle.at) / 2;
    drawHalo(ctx, middle, center + FEET - JUMP_GLOW.rise, JUMP_GLOW.radius);
  }

  function drawTown(ctx, center, traveler) {
    const middle = screenX(traveler, roadLength) + TOWN_HALF_WIDTH;
    if (middle - TOWN_HALF_WIDTH > LANE_SCENE_RIGHT) return;
    if (traveler.distance >= roadLength) {
      drawHalo(ctx, middle, center + FEET - TOWN_HALO_HEIGHT, TOWN_HALO_RADIUS);
    }
    drawStandingSprite(ctx, "town", { x: middle, feet: center + FEET, scale: TOWN_SCALE });
  }

  function drawScene(ctx, center, traveler) {
    ctx.save();
    clipToLaneScene(ctx, center);
    drawBackdrop(ctx, center, traveler.distance, STRETCHES[traveler.stretch]);
    drawTown(ctx, center, traveler);
    drawObstacles(ctx, center, traveler);
    drawTravelers(ctx, center, traveler);
    ctx.restore();
  }

  function distanceToObstacle(traveler) {
    const next = obstacles[traveler.nextObstacle];
    return next ? next.at - traveler.distance : Infinity;
  }

  function obstacleCue(traveler) {
    if (airborne(traveler)) return null;
    const ahead = distanceToObstacle(traveler);
    if (ahead <= JUMP_CUE_DISTANCE) return { words: JUMP_WORDS };
    return ahead <= READY_DISTANCE ? { words: READY_WORDS } : null;
  }

  function captionFor(traveler) {
    if (traveler.stumbleLeft > 0) return { words: STUMBLE_WORDS, color: WORD_COLORS.warning };
    if (boosting(traveler)) return { words: BOOST_WORDS };
    if (traveler.sinceClear < CLEARED_SECONDS) {
      return { words: CLEARED_WORDS, color: WORD_COLORS.praise };
    }
    const cue = obstacleCue(traveler);
    if (cue) return cue;
    if (traveler.sinceStretch < LABEL_SECONDS && result === null) {
      return { words: STRETCHES[traveler.stretch].name };
    }
    return null;
  }

  function drawWords(ctx, player, traveler) {
    const caption = captionFor(traveler);
    if (caption) drawLaneCaption(ctx, player, caption.words, caption.color);
  }

  function draw(ctx) {
    travelers.forEach((traveler, player) => {
      drawScene(ctx, laneY(player), traveler);
      drawWords(ctx, player, traveler);
    });
    drawStrip(ctx, travelers, roadLength);
    drawSecondsLeft(ctx, secondsLeft, seconds);
  }

  return {
    update,
    draw,
    winner: () => result,
    progress: () => travelers.reduce((total, traveler) => total + traveler.distance, 0),
    distances: () => travelers.map((traveler) => traveler.distance),
    obstacleGaps: () => travelers.map(distanceToObstacle),
    boosts: () => travelers.map((traveler) => traveler.boostLeft),
    stumbles: () => travelers.map((traveler) => traveler.stumbleLeft),
    takeEvents: events.take,
    longestSeconds: seconds,
  };
}
