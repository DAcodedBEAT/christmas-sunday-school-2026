import { clamp, higherScoreIfAnyoneScored } from "../scoring.js";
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

const WALKING = "walking";
const FALLEN = "fallen";
const STOOPING = "stooping";
const ARRIVED = "arrived";

const WALK_SPEED = 190;
const CATCH_UP_LIMIT = 0.25;
const CATCH_UP_PER_SHARE_BEHIND = 1.5;
const LEAN_LIMIT = 1;
const FALL_RATE = 0.7;
const PUSH_RATE = 1.3;
const TILT_DEAD_ZONE = 0.1;
const FALL_SECONDS = 0.4;
const PICK_UP_SECONDS = 1;
const TIE_SHARE_OF_ROAD = 0.01;
const SPACING_JITTER = 0.4;
const CLEAR_ROAD_BEFORE_HOUSE = 500;
const BUMP_LIFT_SECONDS = 0.25;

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
    road: PALETTE.stone,
    hills: PALETTE.night2,
    hillHeight: 0.7,
  },
];

const LANE_LEFT = 35;
const LANE_WIDTH = 1530;
const LANE_HALF_HEIGHT = 125;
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
const STRIDE_LENGTH = 45;
const BUMP_LIFT = 2 * PIXEL;
const ROCK = { width: 50, height: 20, color: PALETTE.unlitPale };
const ROCK_UNDER_FOOT = 35;
const ROAD_MARK = { spacing: 160, width: 30, height: 10, top: 100, color: PALETTE.amber2 };

const HILL_PARALLAX = 0.25;
const HILLS = [
  { width: 300, height: 60 },
  { width: 220, height: 95 },
  { width: 340, height: 45 },
  { width: 260, height: 80 },
];
const HILL_PERIOD = HILLS.reduce((total, hill) => total + hill.width, 0);
const HILL_TIERS = [
  { inset: 0, rise: 0.3 },
  { inset: 0.12, rise: 0.55 },
  { inset: 0.24, rise: 0.8 },
  { inset: 0.36, rise: 1 },
];

const HOUSE_SCALE = 2;
const HOUSE_GAP = 40;
const HOUSE_FEET = 105;
const HOUSE_HALO_RADIUS = 170;
const HOUSE_HALO_HEIGHT = 70;
const DOOR_GIFT_SPACING = 70;
const STAR_REST_X = 1350;
const STAR_Y = -82;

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

const WORDS_X = 1050;
const WORDS_Y = -95;
const LABEL_SECONDS = 2.5;
const WIND_WORDS = "Wind!";
const WIND_WORDS_SECONDS = 1.5;
const PICK_UP_WORDS = "Pick it up!";
const PICK_UP_X = CAMEL_X + 330;
const PICK_UP_Y = -40;
const WORDS_COLOR = PALETTE.light;
const PICK_UP_COLOR = PALETTE.ruby;

const STRIP = { left: 200, right: 1320, y: 815, height: 20 };
const STRIP_MARKER_SIZE = 30;
const STRIP_MARKER_YS = [790, 860];
const STRIP_HOUSE = { x: 1430, feet: 850 };

function steering(x) {
  return Math.abs(x) <= TILT_DEAD_ZONE ? 0 : clamp(x, -1, 1);
}

function catchUpShare(gap, roadLength) {
  return clamp((CATCH_UP_PER_SHARE_BEHIND * gap) / roadLength, 0, CATCH_UP_LIMIT);
}

function wrapped(value, period) {
  return ((value % period) + period) % period;
}

function lerp(from, to, share) {
  return from + (to - from) * share;
}

function newCaravan() {
  return {
    distance: 0,
    lean: 0,
    phase: WALKING,
    phaseSeconds: 0,
    actionHeld: false,
    nextBump: 0,
    sinceBump: Infinity,
    stretch: 0,
    sinceStretch: 0,
    sinceGust: Infinity,
    gust: null,
    fallSide: 1,
    drops: 0,
    tended: false,
  };
}

function scaledSize(canvas, scale) {
  return { width: canvas.width * PIXEL * scale, height: canvas.height * PIXEL * scale };
}

function drawStanding(ctx, id, { x, feet, scale = 1, rows }) {
  const canvas = spriteCanvas(id);
  const shown = Math.min(rows ?? canvas.height, canvas.height);
  const { width } = scaledSize(canvas, scale);
  const height = shown * PIXEL * scale;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    canvas,
    0,
    0,
    canvas.width,
    shown,
    snap(x - width / 2),
    snap(feet - height),
    width,
    height,
  );
}

function giftHeight(id) {
  return spriteCanvas(id).height * PIXEL - GIFT_OVERLAP;
}

function fillLaneBand(ctx, centre, top, bottom, color) {
  ctx.fillStyle = color;
  ctx.fillRect(LANE_LEFT, centre + top, LANE_WIDTH, bottom - top);
}

function drawHill(ctx, horizon, { x, width, tall, color }) {
  HILL_TIERS.forEach(({ inset, rise }) => {
    const height = tall * rise;
    const side = width * inset;
    fillPanel(ctx, { x: x + side, y: horizon - height, width: width - 2 * side, height, color });
  });
}

function drawHillRange(ctx, centre, distance, stretch) {
  if (stretch.hillHeight === 0) return;
  let left = LANE_LEFT - wrapped(distance * HILL_PARALLAX, HILL_PERIOD);
  for (; left < LANE_LEFT + LANE_WIDTH; left += HILL_PERIOD) {
    HILLS.reduce((x, { width, height }) => {
      const tall = height * stretch.hillHeight;
      drawHill(ctx, centre + HORIZON, { x, width, tall, color: stretch.hills });
      return x + width;
    }, left);
  }
}

function drawRoadMarks(ctx, centre, distance) {
  let x = LANE_LEFT - wrapped(distance, ROAD_MARK.spacing);
  ctx.fillStyle = ROAD_MARK.color;
  for (; x < LANE_LEFT + LANE_WIDTH; x += ROAD_MARK.spacing) {
    ctx.fillRect(snap(x), centre + ROAD_MARK.top, ROAD_MARK.width, ROAD_MARK.height);
  }
}

function drawLand(ctx, centre, distance, stretch) {
  fillLaneBand(ctx, centre, -LANE_HALF_HEIGHT, HORIZON, stretch.sky);
  drawHillRange(ctx, centre, distance, stretch);
  fillPanel(ctx, {
    x: LANE_LEFT,
    y: centre + HORIZON,
    width: LANE_WIDTH,
    height: ROAD_TOP - HORIZON,
    color: stretch.land,
  });
  fillPanel(ctx, {
    x: LANE_LEFT,
    y: centre + ROAD_TOP,
    width: LANE_WIDTH,
    height: LANE_HALF_HEIGHT - ROAD_TOP,
    color: stretch.road,
  });
  drawRoadMarks(ctx, centre, distance);
}

function drawWind(ctx, centre, gust, sinceGust) {
  if (!gust) return;
  ctx.fillStyle = WIND_STREAK.color;
  WIND_STREAKS.forEach(({ offset, y }) => {
    const x =
      LANE_LEFT + wrapped(offset + gust.direction * WIND_STREAK_SPEED * sinceGust, LANE_WIDTH);
    ctx.fillRect(snap(x), centre + y, WIND_STREAK.width, WIND_STREAK.height);
  });
}

function drawRock(ctx, x, centre) {
  fillPanel(ctx, { ...ROCK, x: x - ROCK.width / 2, y: centre + FEET - ROCK.height });
}

function kneeling(caravan) {
  return caravan.phase === STOOPING || caravan.phase === ARRIVED;
}

function camelLift(caravan) {
  if (kneeling(caravan)) return 0;
  const bumped = caravan.sinceBump < BUMP_LIFT_SECONDS ? BUMP_LIFT : 0;
  const stride =
    caravan.phase === WALKING && Math.floor(caravan.distance / STRIDE_LENGTH) % 2 === 1;
  return bumped + (stride ? PIXEL : 0);
}

function camelDrop(caravan) {
  const camelRows = spriteCanvas("camel").height;
  return kneeling(caravan) ? (camelRows - KNEELING_ROWS) * PIXEL * CAMEL_SCALE : 0;
}

function drawCamel(ctx, centre, caravan) {
  drawStanding(ctx, "camel", {
    x: CAMEL_X,
    feet: centre + FEET - camelLift(caravan),
    scale: CAMEL_SCALE,
    rows: kneeling(caravan) ? KNEELING_ROWS : undefined,
  });
}

function stackedGifts(caravan) {
  if (caravan.phase === ARRIVED) return [];
  return caravan.phase === WALKING ? GIFT_IDS : GIFT_IDS.slice(0, -1);
}

function drawStack(ctx, centre, caravan) {
  let feet = centre + STACK_BASE + camelDrop(caravan) - camelLift(caravan);
  const gifts = stackedGifts(caravan);
  gifts.forEach((id, level) => {
    const shift = (caravan.lean * TOP_GIFT_SHIFT * (level + 1)) / GIFT_IDS.length;
    drawStanding(ctx, id, { x: CAMEL_X + STACK_OFFSET_X + shift, feet });
    feet -= giftHeight(id);
  });
}

function stackTop(caravan) {
  const below = GIFT_IDS.slice(0, -1).reduce((total, id) => total + giftHeight(id), 0);
  return STACK_BASE + camelDrop(caravan) - below;
}

function looseGiftSpot(caravan) {
  const ground = { x: CAMEL_X + STACK_OFFSET_X + caravan.fallSide * FALLEN_GIFT_REACH, feet: FEET };
  const top = { x: CAMEL_X + STACK_OFFSET_X, feet: stackTop(caravan) };
  if (caravan.phase === STOOPING) {
    const share = Math.min(caravan.phaseSeconds / PICK_UP_SECONDS, 1);
    return { x: lerp(ground.x, top.x, share), feet: lerp(ground.feet, top.feet, share) };
  }
  const share = Math.min(caravan.phaseSeconds / FALL_SECONDS, 1);
  const edge = { x: top.x + caravan.fallSide * TOP_GIFT_SHIFT, feet: top.feet };
  return { x: lerp(edge.x, ground.x, share), feet: lerp(edge.feet, ground.feet, share) };
}

function drawLooseGift(ctx, centre, caravan) {
  if (caravan.phase !== FALLEN && caravan.phase !== STOOPING) return;
  const spot = looseGiftSpot(caravan);
  drawStanding(ctx, GIFT_IDS.at(-1), { x: spot.x, feet: centre + spot.feet });
}

function drawGauge(ctx, centre, caravan, player) {
  const top = centre + GAUGE.top;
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
  const marker = { x, y: top - PIXEL, width: GAUGE.marker, height: GAUGE.height + 2 * PIXEL };
  fillPanel(ctx, { ...marker, color: PLAYER_COLORS[player] });
}

function drawStrip(ctx, caravans, roadLength) {
  const width = STRIP.right - STRIP.left;
  STRETCHES.forEach(({ hills: color }, index) => {
    const left = STRIP.left + (index * width) / STRETCHES.length;
    fillPanel(ctx, {
      x: left,
      y: STRIP.y,
      width: width / STRETCHES.length,
      height: STRIP.height,
      color,
    });
  });
  drawStanding(ctx, "house", { x: STRIP_HOUSE.x, feet: STRIP_HOUSE.feet });
  caravans.forEach((caravan, player) => {
    const x = STRIP.left + (width * caravan.distance) / roadLength - STRIP_MARKER_SIZE / 2;
    const y = STRIP_MARKER_YS[player] - STRIP_MARKER_SIZE / 2;
    const size = STRIP_MARKER_SIZE;
    fillPanel(ctx, { x, y, width: size, height: size, color: PLAYER_COLORS[player] });
  });
}

export function createGifts({
  seconds = 55,
  roadLength = 8000,
  bumpEvery = 650,
  random = Math.random,
} = {}) {
  const stretchLength = roadLength / STRETCHES.length;
  const bumps = layBumps();
  const gusts = layGusts();
  const caravans = [newCaravan(), newCaravan()];
  let secondsLeft = seconds;
  let result = null;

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
    enterPhase(caravan, FALLEN);
  }

  function meetBumps(caravan, from, to) {
    while (caravan.nextBump < bumps.length && bumps[caravan.nextBump].at <= to) {
      if (bumps[caravan.nextBump].at > from) {
        caravan.lean += bumps[caravan.nextBump].kick;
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
    const speed = WALK_SPEED * (1 + catchUpShare(gap, roadLength));
    caravan.distance = Math.min(from + speed * dt, roadLength);
    noteGust(caravan);
    sway(caravan, input, dt);
    meetBumps(caravan, from, caravan.distance);
    if (Math.abs(caravan.lean) >= LEAN_LIMIT) dropTopGift(caravan);
    else if (caravan.distance >= roadLength) enterPhase(caravan, ARRIVED);
  }

  function pickUp(caravan, freshPress) {
    if (caravan.phase === FALLEN && freshPress) enterPhase(caravan, STOOPING);
    if (caravan.phase === STOOPING && caravan.phaseSeconds >= PICK_UP_SECONDS) {
      enterPhase(caravan, WALKING);
    }
  }

  function noteInput(caravan, input) {
    const action = Boolean(input.action);
    const freshPress = action && !caravan.actionHeld;
    caravan.actionHeld = action;
    if (action || steering(input.x) !== 0) caravan.tended = true;
    return freshPress;
  }

  function noteStretch(caravan, dt) {
    const stretch = stretchAt(caravan.distance);
    caravan.sinceStretch = stretch === caravan.stretch ? caravan.sinceStretch + dt : 0;
    caravan.stretch = stretch;
  }

  function travel(caravan, input, gap, dt) {
    const freshPress = noteInput(caravan, input);
    caravan.phaseSeconds += dt;
    caravan.sinceBump += dt;
    caravan.sinceGust += dt;
    if (caravan.phase === WALKING) walk(caravan, input, gap, dt);
    else pickUp(caravan, freshPress);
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

  function update(inputs, dt) {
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

  function drawHouse(ctx, centre, caravan) {
    const middle = houseMiddle(caravan);
    if (houseLeft(caravan) > LANE_LEFT + LANE_WIDTH) return;
    if (caravan.phase === ARRIVED)
      drawHalo(ctx, middle, centre + HOUSE_FEET - HOUSE_HALO_HEIGHT, HOUSE_HALO_RADIUS);
    drawStanding(ctx, "house", { x: middle, feet: centre + HOUSE_FEET, scale: HOUSE_SCALE });
    if (caravan.phase !== ARRIVED) return;
    GIFT_IDS.forEach((id, index) => {
      const x = middle + (index - 1) * DOOR_GIFT_SPACING;
      drawStanding(ctx, id, { x, feet: centre + FEET });
    });
  }

  function drawStar(ctx, centre, caravan) {
    const x = Math.min(STAR_REST_X, houseMiddle(caravan));
    const star = scaledSize(spriteCanvas("star"), 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      spriteCanvas("star"),
      snap(x - star.width / 2),
      snap(centre + STAR_Y - star.height / 2),
      star.width,
      star.height,
    );
  }

  function drawRocks(ctx, centre, caravan) {
    bumps.forEach((bump) => {
      const x = CAMEL_X + ROCK_UNDER_FOOT + bump.at - caravan.distance;
      if (x > LANE_LEFT - ROCK.width && x < LANE_LEFT + LANE_WIDTH + ROCK.width)
        drawRock(ctx, x, centre);
    });
  }

  function drawScene(ctx, centre, caravan, player) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(LANE_LEFT, centre - LANE_HALF_HEIGHT, LANE_WIDTH, 2 * LANE_HALF_HEIGHT);
    ctx.clip();
    drawLand(ctx, centre, caravan.distance, STRETCHES[caravan.stretch]);
    drawWind(ctx, centre, caravan.phase === WALKING ? caravan.gust : null, caravan.sinceGust);
    drawStar(ctx, centre, caravan);
    drawHouse(ctx, centre, caravan);
    drawRocks(ctx, centre, caravan);
    drawCamel(ctx, centre, caravan);
    drawStack(ctx, centre, caravan);
    drawLooseGift(ctx, centre, caravan);
    if (caravan.phase !== ARRIVED) drawGauge(ctx, centre, caravan, player);
    ctx.restore();
  }

  function headline(caravan) {
    if (result !== null) return null;
    if (caravan.sinceStretch < LABEL_SECONDS) return STRETCHES[caravan.stretch].name;
    if (caravan.gust && caravan.sinceGust < WIND_WORDS_SECONDS) return WIND_WORDS;
    return null;
  }

  function drawWords(ctx, centre, caravan) {
    const words = headline(caravan);
    if (words) drawText(ctx, words, WORDS_X, centre + WORDS_Y, WORDS_COLOR);
    if (caravan.phase === FALLEN)
      drawText(ctx, PICK_UP_WORDS, PICK_UP_X, centre + PICK_UP_Y, PICK_UP_COLOR);
  }

  function draw(ctx) {
    caravans.forEach((caravan, player) => {
      const centre = laneY(player);
      drawScene(ctx, centre, caravan, player);
      drawWords(ctx, centre, caravan);
    });
    drawStrip(ctx, caravans, roadLength);
    drawSecondsLeft(ctx, secondsLeft, seconds);
  }

  return {
    update,
    draw,
    winner: () => result,
    distances: () => caravans.map((caravan) => caravan.distance),
    leans: () => caravans.map((caravan) => caravan.lean),
    drops: () => caravans.map((caravan) => caravan.drops),
    longestSeconds: seconds,
  };
}
