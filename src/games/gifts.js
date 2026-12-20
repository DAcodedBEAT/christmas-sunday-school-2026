import { clamp, higherScoreIfAnyoneScored } from "../scoring.js";
import { PALETTE } from "../art/palette.js";
import { spriteCanvas } from "../art/raster.js";
import {
  LANE_SCENE,
  LANE_SCENE_RIGHT,
  PROGRESS_GOAL,
  clipToLaneScene,
  drawChevron,
  drawHillRange,
  drawProgressStrip,
  drawRoadMarks,
  drawRock,
  fillLaneBand,
  fillLeadedLaneBand,
  wrapped,
} from "../scenery.js";
import { calmMotionWanted } from "../motion.js";
import { castPose, drawPose, liftOf } from "./cast.js";
import {
  PIXEL,
  PLAYER_COLORS,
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
import { catchUpShare, lerp } from "./blend.js";

const WALKING = "walking";
const FALLEN = "fallen";
const STOOPING = "stooping";
const ARRIVED = "arrived";

const WALK_SPEED = 190;
const CATCH_UP_LIMIT = 0.25;
const LEAN_LIMIT = 1;
const FALL_RATE = 0.7;
const PUSH_RATE = 1.3;
const TILT_DEAD_ZONE = 0.1;
const FALL_SECONDS = 0.4;
const PICK_UP_SECONDS = 1.5;
const LEAN_AFTER_PICK_UP = 0.35;
const TIE_SHARE_OF_ROAD = 0.01;
const SPACING_JITTER = 0.4;
const CLEAR_ROAD_BEFORE_HOUSE = 500;
const BUMP_LIFT_SECONDS = 0.25;
const QUICK_SCOOP_WINDOW = 0.7;
const QUICK_PICK_UP_SECONDS = 0.6;
const BRACE_WINDOW = 0.5;
const BRACE_LOCK_SECONDS = 0.5;
const STEADY_FOR_BOOST = 3;
const BOOST_SECONDS = 3;
const BOOST_SPEED = 1.3;

const STRETCHES = [
  {
    name: "The plain",
    spacingShare: 1.5,
    kick: 0.25,
    wind: 0,
    sky: PALETTE.night2,
    land: PALETTE.green2,
    road: PALETTE.sand,
    hills: PALETTE.green2,
    hillHeight: 0,
  },
  {
    name: "The hills",
    spacingShare: 1,
    kick: 0.42,
    wind: 0.4,
    gustLength: 800,
    calmLength: 600,
    sky: PALETTE.night2,
    land: PALETTE.green2,
    road: PALETTE.sand,
    hills: PALETTE.green1,
    hillHeight: 1,
  },
  {
    name: "The last mile",
    spacingShare: 0.6,
    kick: 0.48,
    wind: 0.5,
    gustLength: 450,
    calmLength: 0,
    sky: PALETTE.night1,
    land: PALETTE.green1,
    road: PALETTE.unlitMid,
    hills: PALETTE.night2,
    hillHeight: 0.7,
  },
];

const HORIZON = 30;
const ROAD_TOP = 80;
const FEET = 115;
const CAMEL_X = 480;
const CAMEL_SCALE = 2;
const KNEELING_ROWS = 16;
const STACK_OFFSET_X = -40;
const STACK_BASE = -5;
const GIFT_IDS = ["giftGold", "giftFrankincense", "giftMyrrh"];
const GIFT_OVERLAP = PIXEL;
const TOP_GIFT_SHIFT = 90;
const FALLEN_GIFT_REACH = 190;
const CAMEL_GAIT = {
  kind: "walk",
  clock: "strides",
  stepSeconds: 90,
  stride: 0,
};
const CAMEL_BUMP = {
  kind: "hop",
  clock: "sinceBump",
  seconds: BUMP_LIFT_SECONDS,
  height: 1,
  windUp: 0,
};
const CAMEL_STARTLE = { kind: "shiver", clock: "phase", seconds: FALL_SECONDS };
const ROCK_SHAPE = {
  base: { width: 60, height: 20 },
  cap: { width: 30, height: 10 },
};
const ROCK_UNDER_FOOT = 35;
const ROAD_MARK_TOP = 100;

const HILL_PARALLAX = 0.25;
const STAR_PARALLAX = 0.05;
const STAR_SPOTS = [
  [60, -115],
  [260, -95],
  [430, -120],
  [610, -85],
  [800, -110],
  [980, -90],
  [1150, -120],
  [1330, -95],
  [1480, -110],
];
const TOO_SOON_WORDS = "Too soon!";
const calmMotion = calmMotionWanted();
const HOUSE_SCALE = 2;
const HOUSE_GAP = 40;
const HOUSE_FEET = 105;
const HOUSE_HALO_RADIUS = 170;
const HOUSE_HALO_HEIGHT = 70;
const DOOR_GIFT_SPACING = 70;
const STAR_REST_X = 1350;
const STAR_BESIDE_DOME = 60;
const STAR_Y = -80;

const WIND_STREAKS = [
  { offset: 0, y: -100 },
  { offset: 260, y: -55 },
  { offset: 520, y: -85 },
  { offset: 780, y: -30 },
  { offset: 1040, y: -70 },
  { offset: 1300, y: -110 },
];
const WIND_STREAK = { width: 60, height: PIXEL, color: PALETTE.light };
const WIND_STREAK_SPEED = 600;

const GAUGE = { left: 90, width: 220, top: -45, height: 20, marker: 15 };
const GAUGE_DANGER_SHARE = 0.75;
const GAUGE_TRACK = PALETTE.unlitMid;

const LABEL_SECONDS = 2.5;
const WIND_WORDS = "Wind!";
const WIND_WORDS_SECONDS = 1.5;
const PICK_UP_WORDS = "Scoop it!";
const BRACE_WORDS = "Hold on!";
const BOOST_WORDS = "Star speed!";
const LEAN_WARNING_FROM = 0.5;
const LEAN_WARNING_WORDS = { [-1]: "Go left!", 1: "Go right!" };
const LEAN_ARROW = { x: 900, reach: 250, offsetY: -60 };
const SPARKLES = [
  { behind: 150, height: 40, phase: 0 },
  { behind: 190, height: 90, phase: 2 },
  { behind: 230, height: 60, phase: 4 },
];
const SPARKLE_WOBBLE = 10;
const SPARKLE_SPEED = 12;

function steering(x) {
  return Math.abs(x) <= TILT_DEAD_ZONE ? 0 : clamp(x, -1, 1);
}

function newCaravan() {
  return {
    distance: 0,
    lean: 0,
    phase: WALKING,
    phaseSeconds: 0,
    nextBump: 0,
    sinceBump: Infinity,
    stretch: 0,
    sinceStretch: 0,
    sinceGust: Infinity,
    gust: null,
    fallSide: 1,
    drops: 0,
    pickUpSeconds: PICK_UP_SECONDS,
    braceLock: 0,
    lastKick: 0,
    steady: 0,
    boostLeft: 0,
    tended: false,
  };
}

function scaledSize(canvas, scale) {
  return {
    width: canvas.width * PIXEL * scale,
    height: canvas.height * PIXEL * scale,
  };
}

function giftHeight(id) {
  return spriteCanvas(id).height * PIXEL - GIFT_OVERLAP;
}

function drawStars(ctx, center, distance) {
  ctx.fillStyle = PALETTE.light;
  STAR_SPOTS.forEach(([x, y]) => {
    const drift = calmMotion ? 0 : distance * STAR_PARALLAX;
    ctx.fillRect(
      snap(LANE_SCENE.left + wrapped(x - drift, LANE_SCENE.width)),
      center + y,
      PIXEL,
      PIXEL,
    );
  });
}

function drawLand(ctx, center, distance, stretch) {
  fillLaneBand(ctx, center, -LANE_SCENE.halfHeight, HORIZON, stretch.sky);
  drawStars(ctx, center, distance);
  drawHillRange(ctx, {
    base: center + HORIZON,
    shift: distance * HILL_PARALLAX,
    color: stretch.hills,
    heightShare: stretch.hillHeight,
  });
  fillLeadedLaneBand(ctx, center, HORIZON, ROAD_TOP, stretch.land);
  fillLeadedLaneBand(ctx, center, ROAD_TOP, LANE_SCENE.halfHeight, stretch.road);
  drawRoadMarks(ctx, center + ROAD_MARK_TOP, distance);
}

function drawWind(ctx, center, gust, sinceGust) {
  if (!gust) return;
  ctx.fillStyle = WIND_STREAK.color;
  WIND_STREAKS.forEach(({ offset, y }) => {
    const x =
      LANE_SCENE.left +
      wrapped(offset + gust.direction * WIND_STREAK_SPEED * sinceGust, LANE_SCENE.width);
    ctx.fillRect(snap(x), center + y, WIND_STREAK.width, WIND_STREAK.height);
  });
}

function boosting(caravan) {
  return caravan.boostLeft > 0;
}

function kneeling(caravan) {
  return caravan.phase === STOOPING || caravan.phase === ARRIVED;
}

function camelMotions(caravan) {
  if (caravan.phase === FALLEN) return [CAMEL_STARTLE];
  return caravan.phase === WALKING ? [CAMEL_GAIT, CAMEL_BUMP] : [];
}

function camelPose(center, caravan) {
  const camel = {
    sprite: "camel",
    x: CAMEL_X,
    feet: center + FEET,
    scale: CAMEL_SCALE,
    rows: kneeling(caravan) ? KNEELING_ROWS : null,
    shadow: true,
    motions: camelMotions(caravan),
  };
  return castPose(camel, {
    strides: caravan.distance,
    sinceBump: caravan.sinceBump,
    phase: caravan.phaseSeconds,
  });
}

function camelLift(center, caravan) {
  return liftOf(camelPose(center, caravan), center + FEET);
}

function camelDrop(caravan) {
  const camelRows = spriteCanvas("camel").height;
  return kneeling(caravan) ? (camelRows - KNEELING_ROWS) * PIXEL * CAMEL_SCALE : 0;
}

function drawCamel(ctx, center, caravan) {
  drawPose(ctx, camelPose(center, caravan));
}

function stackedGifts(caravan) {
  if (caravan.phase === ARRIVED) return [];
  return caravan.phase === WALKING ? GIFT_IDS : GIFT_IDS.slice(0, -1);
}

function drawStack(ctx, center, caravan) {
  let feet = center + STACK_BASE + camelDrop(caravan) - camelLift(center, caravan);
  const gifts = stackedGifts(caravan);
  gifts.forEach((id, level) => {
    const shift = (caravan.lean * TOP_GIFT_SHIFT * (level + 1)) / GIFT_IDS.length;
    drawStandingSprite(ctx, id, { x: CAMEL_X + STACK_OFFSET_X + shift, feet });
    feet -= giftHeight(id);
  });
}

function stackTop(caravan) {
  const below = GIFT_IDS.slice(0, -1).reduce((total, id) => total + giftHeight(id), 0);
  return STACK_BASE + camelDrop(caravan) - below;
}

function looseGiftSpot(caravan) {
  const ground = {
    x: CAMEL_X + STACK_OFFSET_X + caravan.fallSide * FALLEN_GIFT_REACH,
    feet: FEET,
  };
  const top = { x: CAMEL_X + STACK_OFFSET_X, feet: stackTop(caravan) };
  if (caravan.phase === STOOPING) {
    const share = Math.min(caravan.phaseSeconds / caravan.pickUpSeconds, 1);
    return {
      x: lerp(ground.x, top.x, share),
      feet: lerp(ground.feet, top.feet, share),
    };
  }
  const share = Math.min(caravan.phaseSeconds / FALL_SECONDS, 1);
  const edge = { x: top.x + caravan.fallSide * TOP_GIFT_SHIFT, feet: top.feet };
  return {
    x: lerp(edge.x, ground.x, share),
    feet: lerp(edge.feet, ground.feet, share),
  };
}

function drawLooseGift(ctx, center, caravan) {
  if (caravan.phase !== FALLEN && caravan.phase !== STOOPING) return;
  const spot = looseGiftSpot(caravan);
  drawStandingSprite(ctx, GIFT_IDS.at(-1), {
    x: spot.x,
    feet: center + spot.feet,
  });
}

function drawSparkles(ctx, center, caravan) {
  if (!boosting(caravan)) return;
  SPARKLES.forEach(({ behind, height, phase }) => {
    const wobble = Math.sin(caravan.boostLeft * SPARKLE_SPEED + phase) * SPARKLE_WOBBLE;
    drawSprite(ctx, "spark", CAMEL_X - behind, center + FEET - height + wobble);
  });
}

function leanWarning(caravan) {
  const leaningFar = caravan.phase === WALKING && Math.abs(caravan.lean) >= LEAN_WARNING_FROM;
  return leaningFar ? -Math.sign(caravan.lean) : 0;
}

function drawLeanArrow(ctx, center, caravan) {
  const direction = leanWarning(caravan);
  if (direction === 0) return;
  const x = LEAN_ARROW.x + direction * LEAN_ARROW.reach;
  drawChevron(ctx, x, center + LEAN_ARROW.offsetY, direction, WORD_COLORS.warning);
}

function drawGauge(ctx, center, caravan, player) {
  const top = center + GAUGE.top;
  fillPanel(ctx, {
    x: GAUGE.left,
    y: top,
    width: GAUGE.width,
    height: GAUGE.height,
    color: GAUGE_TRACK,
  });
  const dangerWidth = (GAUGE.width * (1 - GAUGE_DANGER_SHARE)) / 2;
  ctx.fillStyle = PALETTE.ruby;
  ctx.fillRect(snap(GAUGE.left), top, snap(dangerWidth), GAUGE.height);
  ctx.fillRect(snap(GAUGE.left + GAUGE.width - dangerWidth), top, snap(dangerWidth), GAUGE.height);
  const middle = GAUGE.left + GAUGE.width / 2;
  const x = middle + (caravan.lean / LEAN_LIMIT) * (GAUGE.width / 2) - GAUGE.marker / 2;
  const marker = {
    x,
    y: top - PIXEL,
    width: GAUGE.marker,
    height: GAUGE.height + 2 * PIXEL,
  };
  fillPanel(ctx, { ...marker, color: PLAYER_COLORS[player] });
}

function drawStrip(ctx, caravans, roadLength) {
  drawProgressStrip(ctx, {
    colors: STRETCHES.map((stretch) => stretch.hills),
    shares: caravans.map((caravan) => caravan.distance / roadLength),
  });
  drawStandingSprite(ctx, "house", PROGRESS_GOAL);
}

export function createGifts({
  seconds = 55,
  roadLength = 9000,
  bumpEvery = 650,
  random = Math.random,
} = {}) {
  const stretchLength = roadLength / STRETCHES.length;
  const bumps = layBumps();
  const gusts = layGusts();
  const caravans = [newCaravan(), newCaravan()];
  let secondsLeft = seconds;
  let result = null;
  const events = createEventLog();
  const playerOf = (caravan) => caravans.indexOf(caravan);

  function stretchAt(distance) {
    return Math.min(Math.floor(distance / stretchLength), STRETCHES.length - 1);
  }

  function stretchStart(index) {
    return index * stretchLength;
  }

  function nextGap(stretch) {
    const jitter = lerp(1 - SPACING_JITTER / 2, 1 + SPACING_JITTER / 2, random());
    return bumpEvery * stretch.spacingShare * jitter;
  }

  function layBumps() {
    const laid = [];
    let at = nextGap(STRETCHES[0]);
    while (at < roadLength - CLEAR_ROAD_BEFORE_HOUSE) {
      const stretch = STRETCHES[stretchAt(at)];
      laid.push({ at, kick: (random() < 0.5 ? -1 : 1) * stretch.kick });
      at += nextGap(stretch);
    }
    return laid;
  }

  function gustsIn(stretch, index) {
    const laid = [];
    const end = Math.min(stretchStart(index + 1), roadLength - CLEAR_ROAD_BEFORE_HOUSE);
    let direction = random() < 0.5 ? -1 : 1;
    for (let at = stretchStart(index) + stretch.calmLength; at < end;) {
      const to = Math.min(at + stretch.gustLength, end);
      laid.push({ from: at, to, direction, push: direction * stretch.wind });
      direction = -direction;
      at = to + stretch.calmLength;
    }
    return laid;
  }

  function layGusts() {
    return STRETCHES.flatMap((stretch, index) => (stretch.wind > 0 ? gustsIn(stretch, index) : []));
  }

  function gustAt(distance) {
    return gusts.find((gust) => distance >= gust.from && distance < gust.to) ?? null;
  }

  function enterPhase(caravan, phase) {
    caravan.phase = phase;
    caravan.phaseSeconds = 0;
  }

  function dropTopGift(caravan) {
    caravan.fallSide = Math.sign(caravan.lean);
    caravan.lean = 0;
    caravan.drops += 1;
    caravan.steady = 0;
    caravan.boostLeft = 0;
    enterPhase(caravan, FALLEN);
    events.push(BAD, playerOf(caravan), CAMEL_X);
  }

  function meetBumps(caravan, from, to) {
    while (caravan.nextBump < bumps.length && bumps[caravan.nextBump].at <= to) {
      if (bumps[caravan.nextBump].at > from) {
        caravan.lean += bumps[caravan.nextBump].kick;
        caravan.lastKick = bumps[caravan.nextBump].kick;
        caravan.sinceBump = 0;
      }
      caravan.nextBump += 1;
    }
  }

  function noteGust(caravan) {
    const gust = gustAt(caravan.distance);
    if (gust !== caravan.gust) caravan.sinceGust = 0;
    caravan.gust = gust;
  }

  function sway(caravan, input, dt) {
    const wind = caravan.gust ? caravan.gust.push : 0;
    caravan.lean += (FALL_RATE * caravan.lean + wind + PUSH_RATE * steering(input.x)) * dt;
  }

  function walk(caravan, input, gap, dt) {
    const from = caravan.distance;
    const boost = boosting(caravan) ? BOOST_SPEED : 1;
    const catchUp = 1 + catchUpShare(gap, roadLength, { limit: CATCH_UP_LIMIT });
    const speed = WALK_SPEED * catchUp * boost;
    caravan.distance = Math.min(from + speed * dt, roadLength);
    noteGust(caravan);
    sway(caravan, input, dt);
    meetBumps(caravan, from, caravan.distance);
    brace(caravan, input.swing);
    if (Math.abs(caravan.lean) >= LEAN_LIMIT) dropTopGift(caravan);
    else if (caravan.distance >= roadLength) enterPhase(caravan, ARRIVED);
  }

  function steadyStep(caravan) {
    caravan.steady += 1;
    if (caravan.steady < STEADY_FOR_BOOST) return;
    caravan.steady = 0;
    caravan.boostLeft = BOOST_SECONDS;
    events.push(BIG, playerOf(caravan), CAMEL_X);
  }

  function onTime(caravan) {
    return caravan.lastKick !== 0 && caravan.sinceBump <= BRACE_WINDOW && caravan.braceLock <= 0;
  }

  function brace(caravan, swing) {
    if (!swing) return;
    if (!onTime(caravan)) {
      caravan.braceLock = BRACE_LOCK_SECONDS;
      return;
    }
    caravan.lean -= caravan.lastKick;
    caravan.lastKick = 0;
    events.push(GOOD, playerOf(caravan), CAMEL_X);
    steadyStep(caravan);
  }

  function scoop(caravan, swing) {
    if (caravan.phase !== FALLEN || !swing) return;
    const quick =
      caravan.phaseSeconds >= FALL_SECONDS && caravan.phaseSeconds <= QUICK_SCOOP_WINDOW;
    caravan.pickUpSeconds = quick ? QUICK_PICK_UP_SECONDS : PICK_UP_SECONDS;
    enterPhase(caravan, STOOPING);
  }

  function pickUp(caravan, swing) {
    scoop(caravan, swing);
    if (caravan.phase === STOOPING && caravan.phaseSeconds >= caravan.pickUpSeconds) {
      caravan.lean = caravan.fallSide * LEAN_AFTER_PICK_UP;
      enterPhase(caravan, WALKING);
      events.push(GOOD, playerOf(caravan), CAMEL_X);
    }
  }

  function noteInput(caravan, input) {
    if (input.action || input.swing || steering(input.x) !== 0) caravan.tended = true;
  }

  function noteStretch(caravan, dt) {
    const stretch = stretchAt(caravan.distance);
    if (stretch !== caravan.stretch) events.push(BIG, playerOf(caravan), CAMEL_X);
    caravan.sinceStretch = stretch === caravan.stretch ? caravan.sinceStretch + dt : 0;
    caravan.stretch = stretch;
  }

  function travel(caravan, input, gap, dt) {
    noteInput(caravan, input);
    caravan.phaseSeconds += dt;
    caravan.sinceBump += dt;
    caravan.sinceGust += dt;
    caravan.boostLeft = Math.max(caravan.boostLeft - dt, 0);
    caravan.braceLock = Math.max(caravan.braceLock - dt, 0);
    if (caravan.phase === WALKING) walk(caravan, input, gap, dt);
    else pickUp(caravan, input.swing);
    noteStretch(caravan, dt);
  }

  function progress(caravan) {
    return caravan.tended ? caravan.distance : 0;
  }

  function decide() {
    if (caravans.some((caravan) => caravan.phase === ARRIVED)) {
      return higherScoreIfAnyoneScored(caravans.map((caravan) => caravan.distance));
    }
    if (secondsLeft > 0) return null;
    return higherScoreIfAnyoneScored(caravans.map(progress), roadLength * TIE_SHARE_OF_ROAD);
  }

  function update(givenInputs, dt) {
    const inputs = bothPlayers(givenInputs);
    if (result !== null) return;
    const lead = Math.max(...caravans.map((caravan) => caravan.distance));
    caravans.forEach((caravan, player) => {
      travel(caravan, inputs[player], lead - caravan.distance, dt);
    });
    secondsLeft -= dt;
    result = decide();
  }

  function houseLeft(caravan) {
    const camelHalfWidth = scaledSize(spriteCanvas("camel"), CAMEL_SCALE).width / 2;
    return CAMEL_X + camelHalfWidth + HOUSE_GAP + roadLength - caravan.distance;
  }

  function houseMiddle(caravan) {
    return houseLeft(caravan) + scaledSize(spriteCanvas("house"), HOUSE_SCALE).width / 2;
  }

  function drawHouse(ctx, center, caravan) {
    const middle = houseMiddle(caravan);
    if (houseLeft(caravan) > LANE_SCENE_RIGHT) return;
    if (caravan.phase === ARRIVED)
      drawHalo(ctx, middle, center + HOUSE_FEET - HOUSE_HALO_HEIGHT, HOUSE_HALO_RADIUS);
    drawStandingSprite(ctx, "house", {
      x: middle,
      feet: center + HOUSE_FEET,
      scale: HOUSE_SCALE,
    });
    if (caravan.phase !== ARRIVED) return;
    GIFT_IDS.forEach((id, index) => {
      const x = middle + (index - 1) * DOOR_GIFT_SPACING;
      drawStandingSprite(ctx, id, { x, feet: center + FEET });
    });
  }

  function drawStar(ctx, center, caravan) {
    const x = Math.min(STAR_REST_X, houseMiddle(caravan) + STAR_BESIDE_DOME);
    drawSprite(ctx, "star", x, center + STAR_Y);
  }

  function drawRocks(ctx, center, caravan) {
    bumps.forEach((bump) => {
      const x = CAMEL_X + ROCK_UNDER_FOOT + bump.at - caravan.distance;
      const onScreen =
        x > LANE_SCENE.left - ROCK_SHAPE.base.width && x < LANE_SCENE_RIGHT + ROCK_SHAPE.base.width;
      if (onScreen) drawRock(ctx, { ...ROCK_SHAPE, x, bottom: center + FEET });
    });
  }

  function drawScene(ctx, center, caravan, player) {
    ctx.save();
    clipToLaneScene(ctx, center);
    drawLand(ctx, center, caravan.distance, STRETCHES[caravan.stretch]);
    drawWind(ctx, center, caravan.phase === WALKING ? caravan.gust : null, caravan.sinceGust);
    drawHouse(ctx, center, caravan);
    drawStar(ctx, center, caravan);
    drawRocks(ctx, center, caravan);
    drawSparkles(ctx, center, caravan);
    drawCamel(ctx, center, caravan);
    drawStack(ctx, center, caravan);
    drawLooseGift(ctx, center, caravan);
    drawLeanArrow(ctx, center, caravan);
    if (caravan.phase !== ARRIVED) drawGauge(ctx, center, caravan, player);
    ctx.restore();
  }

  function headline(caravan) {
    if (result !== null) return null;
    if (caravan.sinceStretch < LABEL_SECONDS) return STRETCHES[caravan.stretch].name;
    if (caravan.gust && caravan.sinceGust < WIND_WORDS_SECONDS) return WIND_WORDS;
    return null;
  }

  function braceable(caravan) {
    return caravan.lastKick !== 0 && caravan.sinceBump <= BRACE_WINDOW;
  }

  function captionFor(caravan) {
    if (caravan.phase === FALLEN) return { words: PICK_UP_WORDS, color: WORD_COLORS.warning };
    if (braceable(caravan)) return { words: BRACE_WORDS };
    if (caravan.phase === WALKING && caravan.braceLock > 0) {
      return { words: TOO_SOON_WORDS, color: WORD_COLORS.warning };
    }
    if (leanWarning(caravan) !== 0) {
      return {
        words: LEAN_WARNING_WORDS[leanWarning(caravan)],
        color: WORD_COLORS.warning,
      };
    }
    if (boosting(caravan)) return { words: BOOST_WORDS };
    const words = headline(caravan);
    return words ? { words } : null;
  }

  function drawWords(ctx, player, caravan) {
    const caption = captionFor(caravan);
    if (caption) drawLaneCaption(ctx, player, caption.words, caption.color);
  }

  function draw(ctx) {
    caravans.forEach((caravan, player) => {
      const center = laneY(player);
      drawScene(ctx, center, caravan, player);
      drawWords(ctx, player, caravan);
    });
    drawStrip(ctx, caravans, roadLength);
    drawSecondsLeft(ctx, secondsLeft, seconds);
  }

  return {
    update,
    draw,
    winner: () => result,
    progress: () => caravans.reduce((total, caravan) => total + caravan.distance, 0),
    distances: () => caravans.map((caravan) => caravan.distance),
    leans: () => caravans.map((caravan) => caravan.lean),
    drops: () => caravans.map((caravan) => caravan.drops),
    leanWarnings: () => caravans.map(leanWarning),
    messages: () => caravans.map((caravan) => captionFor(caravan)?.words ?? null),
    boosts: () => caravans.map((caravan) => caravan.boostLeft),
    takeEvents: events.take,
    longestSeconds: seconds,
  };
}
