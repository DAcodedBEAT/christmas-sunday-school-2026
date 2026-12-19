import { BOTH, NONE, clamp } from "../scoring.js";
import { PALETTE } from "../art/palette.js";
import { drawCast, feetBelow } from "./cast.js";
import {
  PIXEL,
  PLAYER_COLORS,
  PLAYER_NAMES,
  SHARED_SCENE,
  STAGE,
  WORD_COLORS,
  drawHalo,
  drawHeading,
  drawMeter,
  drawSecondsLeft,
  drawSprite,
  drawText,
  fillPanel,
  laneY,
  snap,
} from "../stage.js";
import { drawChevron } from "../scenery.js";
import { calmMotionWanted } from "../motion.js";
import { BAD, BIG, GOOD, createEventLog } from "./events.js";
import { lerp } from "./blend.js";
import { bothPlayers } from "./inputs.js";

const GOLD = 0;
const BLUE = 1;
const STRETCHES = [
  { label: "Out of Bethlehem", bend: 170, halfWidth: 125, burn: 1, longestReach: 380 },
  { label: "The desert road", bend: 280, halfWidth: 110, burn: 1.5, longestReach: 300 },
  { label: "Almost there", bend: 240, halfWidth: 100, burn: 1.8, longestReach: 200 },
];
const BEND_SPACING = 480;
const LEAST_BEND_SHARE = 0.5;
const FORK_AT_SHARE = 0.8;
const FORK_SPREAD = 300;
const DEAD_END_LENGTH = 300;
const DEAD_END_ROCKS = 40;

const WALK_SPEED = 130;
const CRAWL_SHARE = 0.3;
const STEER_SPEED = 480;
const FAMILY_RANGE = 540;
const FULL_OIL = 1;
const REFILL_PER_ENERGY = 0.6;
const LOW_OIL = 0.3;
const SHORTEST_REACH = 60;
const FLARE_REACH = 430;
const FLARE_SECONDS = 1.2;
const FLARE_COOLDOWN_SECONDS = 4;
const SWAP_SECONDS = 2;
const TEAM_FILL_PER_SECOND = 0.09;
const TEAM_DRAIN_PER_SECOND = 0.03;
const FLARE_TEAM_BONUS = 0.12;
const TEAM_BOOST_SECONDS = 3;
const TEAM_BOOST_SPEED = 1.3;

const SCENE = SHARED_SCENE;
const SCENE_RIGHT = SCENE.x + SCENE.width;
const SCENE_CENTER_X = 900;
const SKY_HEIGHT = 70;
const GROUND_TOP = SCENE.y + SKY_HEIGHT;
const FEET_Y = 715;
const LIT_BEHIND = SCENE.y + SCENE.height - FEET_Y;
const DAYLIGHT_REACH = FEET_Y - GROUND_TOP;
const DARK_GROUND = PALETTE.night1;
const NEAR_LIGHT = { ground: PALETTE.night3, path: PALETTE.sand };
const FAR_LIGHT = { ground: PALETTE.night2, path: PALETTE.amber1 };
const FLARE_NEAR_LIGHT = { ground: PALETTE.night4, path: PALETTE.light };
const FLARE_FAR_LIGHT = { ground: PALETTE.night3, path: PALETTE.sand };
const NEAR_LIGHT_SHARE = 0.6;
const POOL_LEAST_HALF_WIDTH = 150;
const POOL_WIDTH_PER_REACH = 0.6;
const DAWN_SKIES = [
  PALETTE.night1,
  PALETTE.night2,
  PALETTE.night3,
  PALETTE.violet,
  PALETTE.amber1,
  PALETTE.amber2,
];
const MOON = { x: 320, y: 250 };
const SKY_STARS = [
  [140, 14],
  [420, 40],
  [560, 18],
  [700, 44],
  [840, 12],
  [980, 36],
  [1120, 20],
  [1240, 46],
];
const STAR_LAST_DAWN_SHARE = 0.6;
const STAR_TWINKLE_SECONDS = 0.7;
const calmMotion = calmMotionWanted();
const HALFWAY_LINE = { height: 2 * PIXEL, color: PALETTE.gold };
const ROCKS_COLOR = PALETTE.stone;
const PALM = { gap: 150, halfHeight: 105, scale: 2 };

const FAMILY_SCALE = 2;
const JOSEPH_OFFSET_X = -100;
const DONKEY_OFFSET_X = 80;
const MARY_OFFSET = { x: 60, y: -190 };
const PERSON_HALF_HEIGHT = 125;
const DONKEY_HALF_HEIGHT = 95;
const LAMP_OFFSET = { x: -60, y: -270 };
const LAMP_HALO_LEAST = 60;
const LAMP_HALO_PER_OIL = 50;
const STRIDE_LENGTH = 30;
const DONKEY_GAIT = [{ kind: "walk", stepSeconds: 2 * STRIDE_LENGTH, stride: 0 }];
const JOSEPH_GAIT = [{ ...DONKEY_GAIT[0], at: -STRIDE_LENGTH }];

const PROGRESS = { x: 1200, y: 92, width: 300, height: 25, color: PALETTE.light };
const ROLE_WORD_OFFSET_Y = -30;
const ROLE_ICON = { offsetY: 45, scale: 2, readyHaloRadius: 50 };
const ROLE_X = 135;
const OIL_METER = { x: 55, offsetY: 105, width: 160, height: 15 };
const HINT_Y = SCENE.y + SKY_HEIGHT / 2;
const CHEVRON_GAP = 270;
const SWAP_Y = 330;
const SWAP_LINE_GAP = 75;
const OPENING_HINT_SECONDS = 2.5;
const TEAM_METER = { x: 1200, y: 130, width: 300, height: 18, color: PALETTE.amber2 };
const TEAM_WORDS = { building: "Team spirit", boosted: "Together!" };
const FLARE_BURST = { fromRadius: 60, toRadius: 380, sharePerRing: 0.5 };
const LAMP_PASS = { arcHeight: 70, arcSideways: 160, haloRadius: 70 };
const SWAP_HEADING = "Halfway! Swap jobs";
const LOW_OIL_WORDS = "Lamp is low: shake or tap!";
const SCORE = { y: 175, size: 25, spacing: 40, most: 30, color: PALETTE.gold };

function stretchIndex(distance, pathLength) {
  return clamp(Math.floor((STRETCHES.length * distance) / pathLength), 0, STRETCHES.length - 1);
}

function forkIndex(pathLength) {
  return Math.round((pathLength * FORK_AT_SHARE) / BEND_SPACING);
}

function bendOffsets(pathLength, random) {
  const fork = forkIndex(pathLength);
  const forkSide = random() < 0.5 ? -1 : 1;
  const count = Math.ceil(pathLength / BEND_SPACING) + 2;
  return Array.from({ length: count }, (_, index) => {
    if (index === 0 || index === fork) return 0;
    if (index === fork + 1) return forkSide * FORK_SPREAD;
    const { bend } = STRETCHES[stretchIndex(index * BEND_SPACING, pathLength)];
    const side = index % 2 === 0 ? 1 : -1;
    return side * bend * (LEAST_BEND_SHARE + (1 - LEAST_BEND_SHARE) * random());
  });
}

function smoothStep(share) {
  return share * share * (3 - 2 * share);
}

function centerAt(offsets, distance) {
  const place = clamp(distance / BEND_SPACING, 0, offsets.length - 1);
  const index = Math.min(Math.floor(place), offsets.length - 2);
  const share = smoothStep(place - index);
  return offsets[index] + (offsets[index + 1] - offsets[index]) * share;
}

function dawnSky(share) {
  const step = Math.floor(clamp(share, 0, 1) * DAWN_SKIES.length);
  return DAWN_SKIES[Math.min(step, DAWN_SKIES.length - 1)];
}

function poolHalfWidth(ahead, reach) {
  const middle = (reach - LIT_BEHIND) / 2;
  const halfSpan = (reach + LIT_BEHIND) / 2;
  const across = (ahead - middle) / halfSpan;
  if (Math.abs(across) >= 1) return 0;
  const widest = POOL_LEAST_HALF_WIDTH + POOL_WIDTH_PER_REACH * reach;
  return snap(widest * Math.sqrt(1 - across * across));
}

function fillSpan(ctx, y, left, right, color) {
  if (right <= left) return;
  ctx.fillStyle = color;
  ctx.fillRect(snap(left), y, snap(right) - snap(left), PIXEL);
}

function drawScoreRow(ctx, count) {
  const shown = Math.min(count, SCORE.most);
  const left = STAGE.width / 2 - ((shown - 1) * SCORE.spacing) / 2;
  for (let pane = 0; pane < shown; pane += 1) {
    const x = left + pane * SCORE.spacing - SCORE.size / 2;
    fillPanel(ctx, {
      x,
      y: SCORE.y - SCORE.size / 2,
      width: SCORE.size,
      height: SCORE.size,
      color: SCORE.color,
    });
  }
}

export function createLamp({
  seconds = 55,
  pathLength = 5400,
  oilBurnPerSecond = 0.1,
  random = Math.random,
} = {}) {
  const offsets = bendOffsets(pathLength, random);
  const forkStart = forkIndex(pathLength) * BEND_SPACING;
  const halfway = pathLength / 2;
  let oil = FULL_OIL;
  let familyX = 0;
  let traveled = 0;
  let distanceWalkedWell = 0;
  let secondsLeft = seconds;
  let swapped = false;
  let swapLeft = 0;
  let sinceRolesSet = 0;
  let flareLeft = 0;
  let flareCooldown = 0;
  let team = 0;
  let boostLeft = 0;
  let wasOnPath = true;
  let result = null;
  let lampWentOut = false;
  const events = createEventLog();

  const lampCarrier = () => (swapped ? BLUE : GOLD);
  const guide = () => (swapped ? GOLD : BLUE);
  const stretch = () => STRETCHES[stretchIndex(traveled, pathLength)];
  const pathX = (distance) => centerAt(offsets, distance);

  function deadEndX(distance) {
    const onBranch = distance >= forkStart && distance <= forkStart + DEAD_END_LENGTH;
    return onBranch ? -pathX(distance) : null;
  }

  function isOnPath() {
    const { halfWidth } = stretch();
    const branchX = deadEndX(traveled);
    const nearBranch = branchX !== null && Math.abs(familyX - branchX) <= halfWidth;
    return nearBranch || Math.abs(familyX - pathX(traveled)) <= halfWidth;
  }

  function isBrightlyLit() {
    return flareLeft > 0 || boostLeft > 0 || result === BOTH;
  }

  function flareReady() {
    return flareCooldown <= 0 && oil > 0;
  }

  function reach() {
    if (isBrightlyLit()) return FLARE_REACH;
    if (oil <= 0) return 0;
    return SHORTEST_REACH + (stretch().longestReach - SHORTEST_REACH) * oil;
  }

  function flare(swung) {
    if (!swung || !flareReady()) return;
    flareLeft = FLARE_SECONDS;
    flareCooldown = FLARE_COOLDOWN_SECONDS;
    events.push(BIG, lampCarrier(), ROLE_X);
    fillTeam(FLARE_TEAM_BONUS);
  }

  function celebrateTogether() {
    [GOLD, BLUE].forEach((player) => events.push(BIG, player, ROLE_X));
  }

  function startBoost() {
    boostLeft = TEAM_BOOST_SECONDS;
    celebrateTogether();
  }

  function fillTeam(amount) {
    if (boostLeft > 0) return;
    team = clamp(team + amount, 0, 1);
    if (team >= 1) {
      team = 0;
      startBoost();
    }
  }

  function noteLampGoingOut() {
    if (oil > LOW_OIL) lampWentOut = false;
    if (oil > 0 || lampWentOut) return;
    lampWentOut = true;
    events.push(BAD, lampCarrier(), ROLE_X);
  }

  function tendLamp(input, dt) {
    flareLeft = Math.max(flareLeft - dt, 0);
    boostLeft = Math.max(boostLeft - dt, 0);
    flareCooldown = Math.max(flareCooldown - dt, 0);
    const burn = oilBurnPerSecond * stretch().burn;
    oil = clamp(oil + (input.energy * REFILL_PER_ENERGY - burn) * dt, 0, FULL_OIL);
    noteLampGoingOut();
    flare(input.swing);
  }

  function steer(input, dt) {
    familyX = clamp(familyX + input.x * STEER_SPEED * dt, -FAMILY_RANGE, FAMILY_RANGE);
  }

  function noteBackOnPath(onPath) {
    if (onPath && !wasOnPath) events.push(GOOD, guide(), ROLE_X);
    wasOnPath = onPath;
  }

  function walk(dt) {
    const onPath = isOnPath();
    noteBackOnPath(onPath);
    const canWalk = oil > 0 && onPath;
    const boost = boostLeft > 0 ? TEAM_BOOST_SPEED : 1;
    traveled += WALK_SPEED * (canWalk ? 1 : CRAWL_SHARE) * boost * dt;
    if (canWalk) distanceWalkedWell += WALK_SPEED * dt;
    fillTeam((canWalk ? TEAM_FILL_PER_SECOND : -TEAM_DRAIN_PER_SECOND) * dt);
  }

  function startSwapAtHalfway() {
    if (swapped || traveled < halfway) return;
    swapped = true;
    swapLeft = SWAP_SECONDS;
    sinceRolesSet = 0;
    flareLeft = 0;
    flareCooldown = 0;
    boostLeft = TEAM_BOOST_SECONDS;
    celebrateTogether();
  }

  function settle() {
    if (traveled >= pathLength) result = BOTH;
    else if (secondsLeft <= 0) result = NONE;
  }

  function journey(inputs, dt) {
    secondsLeft -= dt;
    sinceRolesSet += dt;
    tendLamp(inputs[lampCarrier()], dt);
    steer(inputs[guide()], dt);
    walk(dt);
    startSwapAtHalfway();
    settle();
  }

  function update(givenInputs, dt) {
    const inputs = bothPlayers(givenInputs);
    if (result !== null) return;
    if (swapLeft > 0) swapLeft -= dt;
    else journey(inputs, dt);
  }

  function screenY(distance) {
    return FEET_Y - (distance - traveled);
  }

  function sceneX(offset) {
    return SCENE_CENTER_X + offset;
  }

  function drawSky(ctx) {
    const color = dawnSky(1 - secondsLeft / seconds);
    fillPanel(ctx, { ...SCENE, color: DARK_GROUND });
    fillPanel(ctx, { x: SCENE.x, y: SCENE.y, width: SCENE.width, height: SKY_HEIGHT, color });
    drawSprite(ctx, "moon", MOON.x, MOON.y);
    drawSkyStars(ctx);
  }

  function drawSkyStars(ctx) {
    if (1 - secondsLeft / seconds > STAR_LAST_DAWN_SHARE) return;
    SKY_STARS.forEach(([x, y], index) => {
      const dim = !calmMotion && Math.floor(secondsLeft / STAR_TWINKLE_SECONDS + index) % 3 === 0;
      const size = dim ? PIXEL : 2 * PIXEL;
      fillPanel(ctx, {
        x: SCENE.x + x,
        y: SCENE.y + y,
        width: size,
        height: size,
        color: PALETTE.light,
        edge: dawnSky(0),
      });
    });
  }

  function lightFor(ahead, lit) {
    const isNear = ahead <= lit * NEAR_LIGHT_SHARE;
    if (isBrightlyLit()) return isNear ? FLARE_NEAR_LIGHT : FLARE_FAR_LIGHT;
    return isNear ? NEAR_LIGHT : FAR_LIGHT;
  }

  function drawStrip(ctx, row, center, color) {
    const { halfWidth } = stretch();
    const x = sceneX(center);
    fillSpan(
      ctx,
      row.y,
      Math.max(x - halfWidth - PIXEL, row.left),
      Math.min(x + halfWidth + PIXEL, row.right),
      PALETTE.lead,
    );
    fillSpan(
      ctx,
      row.y,
      Math.max(x - halfWidth, row.left),
      Math.min(x + halfWidth, row.right),
      color,
    );
  }

  function drawDeadEnd(ctx, row, distance, light) {
    const branchX = deadEndX(distance);
    if (branchX === null) return;
    const rocky = distance >= forkStart + DEAD_END_LENGTH - DEAD_END_ROCKS;
    drawStrip(ctx, row, branchX, rocky ? ROCKS_COLOR : light.path);
  }

  function drawLitRow(ctx, ahead, lit) {
    const halfWidth = dawnHasCome() ? SCENE.width : poolHalfWidth(ahead, lit);
    const y = FEET_Y - ahead - PIXEL;
    if (halfWidth === 0 || y < GROUND_TOP) return;
    const center = sceneX(snap(familyX));
    const row = {
      y,
      left: Math.max(center - halfWidth, SCENE.x),
      right: Math.min(center + halfWidth, SCENE_RIGHT),
    };
    const light = lightFor(ahead, lit);
    const distance = traveled + ahead;
    fillSpan(ctx, y, row.left, row.right, light.ground);
    if (distance > pathLength) return;
    drawDeadEnd(ctx, row, distance, light);
    drawStrip(ctx, row, pathX(distance), light.path);
  }

  function dawnHasCome() {
    return result === NONE;
  }

  function drawPool(ctx) {
    const lit = dawnHasCome() ? DAYLIGHT_REACH : reach();
    if (lit <= 0) return;
    for (let ahead = -LIT_BEHIND; ahead <= lit; ahead += PIXEL) drawLitRow(ctx, ahead, lit);
  }

  function isInView(y) {
    return y >= GROUND_TOP && y <= SCENE.y + SCENE.height;
  }

  function drawHalfwayLine(ctx) {
    const y = screenY(halfway);
    if (swapped && swapLeft <= 0) return;
    if (!isInView(y)) return;
    const { halfWidth } = STRETCHES[stretchIndex(halfway, pathLength)];
    const x = sceneX(pathX(halfway));
    fillPanel(ctx, {
      x: x - halfWidth,
      y,
      width: 2 * halfWidth,
      height: HALFWAY_LINE.height,
      color: HALFWAY_LINE.color,
    });
  }

  function drawPalms(ctx) {
    const y = screenY(pathLength) - PALM.halfHeight;
    if (!isInView(y)) return;
    const x = sceneX(pathX(pathLength));
    const { halfWidth } = STRETCHES.at(-1);
    [-1, 1].forEach((side) =>
      drawSprite(ctx, "palm", x + side * (halfWidth + PALM.gap), y, PALM.scale),
    );
  }

  function walker(sprite, x, centerY, gait) {
    return {
      sprite,
      x,
      feet: feetBelow(sprite, centerY, FAMILY_SCALE),
      scale: FAMILY_SCALE,
      motions: result === null && swapLeft <= 0 ? gait : [],
    };
  }

  function donkeySprite() {
    return oil > 0 && isOnPath() ? "donkey" : "donkeyNodding";
  }

  function lampSpot(x) {
    return { x: x + LAMP_OFFSET.x, y: FEET_Y + LAMP_OFFSET.y };
  }

  function drawLampGlow(ctx, x) {
    const lamp = lampSpot(x);
    if (oil > 0) drawHalo(ctx, lamp.x, lamp.y, LAMP_HALO_LEAST + LAMP_HALO_PER_OIL * oil);
  }

  function drawFlareBurst(ctx, x) {
    if (flareLeft <= 0) return;
    const share = 1 - flareLeft / FLARE_SECONDS;
    const lamp = lampSpot(x);
    [0, FLARE_BURST.sharePerRing].forEach((delay) => {
      const ring = share - delay;
      if (ring < 0) return;
      drawHalo(
        ctx,
        lamp.x,
        lamp.y,
        lerp(FLARE_BURST.fromRadius, FLARE_BURST.toRadius, ring / (1 - delay)),
      );
    });
  }

  function drawFamily(ctx) {
    const x = sceneX(snap(familyX));
    const donkeyX = x + DONKEY_OFFSET_X;
    const lamp = lampSpot(x);
    const family = [
      walker("mary", donkeyX - MARY_OFFSET.x, FEET_Y + MARY_OFFSET.y, DONKEY_GAIT),
      walker(donkeySprite(), donkeyX, FEET_Y - DONKEY_HALF_HEIGHT, DONKEY_GAIT),
      walker("joseph", x + JOSEPH_OFFSET_X, FEET_Y - PERSON_HALF_HEIGHT, JOSEPH_GAIT),
    ];
    drawLampGlow(ctx, x);
    drawFlareBurst(ctx, x);
    family.forEach((member) => drawCast(ctx, member, traveled));
    drawSprite(ctx, "lamp", lamp.x, lamp.y, FAMILY_SCALE);
  }

  function drawRole(ctx, player) {
    const isLamp = player === lampCarrier();
    const y = laneY(player);
    const color = PLAYER_COLORS[player];
    drawText(ctx, isLamp ? "lamp" : "guide", ROLE_X, y + ROLE_WORD_OFFSET_Y, color);
    const iconY = y + ROLE_ICON.offsetY;
    if (isLamp && flareReady()) drawHalo(ctx, ROLE_X, iconY, ROLE_ICON.readyHaloRadius);
    drawSprite(ctx, isLamp ? "lamp" : "guideArrows", ROLE_X, iconY, ROLE_ICON.scale);
    if (!isLamp) return;
    drawMeter(ctx, {
      x: OIL_METER.x,
      y: y + OIL_METER.offsetY,
      width: OIL_METER.width,
      height: OIL_METER.height,
      fraction: oil,
      color,
    });
  }

  function drawHeader(ctx) {
    drawSecondsLeft(ctx, secondsLeft, seconds);
    drawMeter(ctx, { ...PROGRESS, fraction: clamp(traveled / pathLength, 0, 1) });
    drawHeading(ctx, headingWords());
    if (result === null) drawTeamMeter(ctx);
    if (result === BOTH) drawScoreRow(ctx, Math.ceil(secondsLeft));
  }

  function drawTeamMeter(ctx) {
    drawMeter(ctx, { ...TEAM_METER, fraction: boostLeft > 0 ? 1 : team });
    const words = boostLeft > 0 ? TEAM_WORDS.boosted : TEAM_WORDS.building;
    const x = TEAM_METER.x + TEAM_METER.width / 2;
    drawText(ctx, words, x, TEAM_METER.y + 3 * TEAM_METER.height, TEAM_METER.color);
  }

  function headingWords() {
    if (swapLeft > 0 && result === null) return SWAP_HEADING;
    if (result === BOTH) return `Egypt! ${Math.ceil(secondsLeft)} to spare`;
    if (result === NONE) return "Dawn came";
    return stretch().label;
  }

  function hint() {
    if (sinceRolesSet < OPENING_HINT_SECONDS)
      return { words: "Keep the lamp lit", player: lampCarrier() };
    if (!isOnPath()) return { words: "Back on the path", player: guide() };
    if (oil < LOW_OIL) return { words: LOW_OIL_WORDS, player: lampCarrier() };
    if (isForkAhead()) return { words: "Flare!", player: lampCarrier() };
    if (sinceRolesSet < 2 * OPENING_HINT_SECONDS)
      return { words: "Stay on the path", player: guide() };
    return null;
  }

  function isForkAhead() {
    const toFork = forkStart - traveled;
    return toFork > -DEAD_END_LENGTH && toFork < FLARE_REACH && flareReady();
  }

  function drawHint(ctx) {
    const shown = hint();
    if (shown === null) return;
    const color = PLAYER_COLORS[shown.player];
    drawText(ctx, shown.words, SCENE_CENTER_X, HINT_Y, color);
    if (shown.words === "Back on the path") drawBackArrow(ctx, color);
  }

  function drawBackArrow(ctx, color) {
    const direction = pathX(traveled) > familyX ? 1 : -1;
    const x = sceneX(familyX) + direction * CHEVRON_GAP;
    drawChevron(ctx, x, FEET_Y - PERSON_HALF_HEIGHT, -direction, color);
  }

  function roleIconY(player) {
    return laneY(player) + ROLE_ICON.offsetY;
  }

  function drawLampPass(ctx) {
    const share = clamp(1 - swapLeft / SWAP_SECONDS, 0, 1);
    const arc = Math.sin(Math.PI * share);
    const x = ROLE_X + arc * LAMP_PASS.arcSideways;
    const y = lerp(roleIconY(guide()), roleIconY(lampCarrier()), smoothStep(share));
    drawHalo(ctx, x, y - arc * LAMP_PASS.arcHeight, LAMP_PASS.haloRadius);
    drawSprite(ctx, "lamp", x, y - arc * LAMP_PASS.arcHeight, ROLE_ICON.scale);
  }

  function drawSwap(ctx) {
    drawLampPass(ctx);
    drawText(ctx, "Swap!", SCENE_CENTER_X, SWAP_Y, WORD_COLORS.heading);
    [GOLD, BLUE].forEach((player, line) => {
      const job = player === lampCarrier() ? "lamp" : "guide";
      const y = SWAP_Y + (line + 1) * SWAP_LINE_GAP;
      drawText(ctx, `${PLAYER_NAMES[player]}: ${job}`, SCENE_CENTER_X, y, PLAYER_COLORS[player]);
    });
  }

  function draw(ctx) {
    drawSky(ctx);
    drawPool(ctx);
    drawHalfwayLine(ctx);
    drawPalms(ctx);
    drawFamily(ctx);
    [GOLD, BLUE].forEach((player) => drawRole(ctx, player));
    drawHeader(ctx);
    if (result !== null) return;
    if (swapLeft > 0) drawSwap(ctx);
    else drawHint(ctx);
  }

  return {
    update,
    draw,
    winner: () => result,
    progress: () => distanceWalkedWell,
    team: () => team,
    boosted: () => boostLeft > 0,
    oil: () => oil,
    reach,
    traveled: () => traveled,
    familyX: () => familyX,
    pathX,
    lampCarrier,
    takeEvents: events.take,
    longestSeconds: seconds + SWAP_SECONDS,
  };
}
