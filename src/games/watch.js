import { calmMotionWanted } from "../motion.js";
import { looping } from "../art/actor.js";
import { clamp, higherScoreIfAnyoneScored } from "../scoring.js";
import { PALETTE } from "../art/palette.js";
import { LANE_SCENE, LANE_SCENE_RIGHT, clipToLaneScene } from "../scenery.js";
import { drawCast } from "./cast.js";
import {
  PIXEL,
  PLAYER_COLORS,
  WORD_COLORS,
  drawLaneCaption,
  drawSecondsLeft,
  drawText,
  laneY,
  snap,
} from "../stage.js";
import { BAD, BIG, GOOD, createEventLog } from "./events.js";
import { bothPlayers } from "./inputs.js";
import { catchUpShare, lerp } from "./blend.js";

const LEFT = -1;
const RIGHT = 1;
const STRAYING = "straying";
const RETURNING = "returning";
const LOST = "lost";
const HOME = "home";
const NIGHT = "night";
const WARNING = "warning";
const LIGHT = "light";

const FIRST_STRAY_SECONDS = 1;
const STRAY_END_MARGIN_SECONDS = 5;
const SHORTEST_STRAY_INTERVAL = 0.5;
const LATE_INTERVAL_SHARE = 0.45;
const INTERVAL_JITTER = 0.2;
const PAIRS_FROM_PROGRESS = 0.5;
const EARLY_STRAY_SPEED = 75;
const LATE_STRAY_SPEED = 130;
const RETURN_BASE_SPEED = 150;
const RETURN_SPEED_PER_PIXEL_STRAYED = 0.6;
const LEAVING_SPEED = 260;
const SHEPHERD_SPEED = 480;
const REACH = 70;
const HOOK_SPEED = 520;
const HOOK_REACH = 260;
const HOOK_REACH_PER_STREAK = 55;
const HOOK_STREAK_REACH_CAP = 3;
const DOUBLE_HOOK_STREAK = 4;
const MILESTONE_STREAK = 3;
const WHIFF_SECONDS = 0.45;
const CATCH_UP_LIMIT = 0.5;
const CATCH_UP_DEAD_BAND = 1;
const STILL_TILT = 0.25;
const STILL_ENERGY = 0.15;

const LIGHTS_FROM_SECONDS = 8;
const LIGHTS_END_MARGIN_SECONDS = 1.5;
const WARNING_SECONDS = 0.6;
const LIGHT_SECONDS = 3;
const LIGHT_GAP_SECONDS = 1.5;
const LIGHT_GRACE_SECONDS = 0.3;

const LANE_LEFT = LANE_SCENE.left;
const LANE_RIGHT = LANE_SCENE_RIGHT;
const LANE_HALF_HEIGHT = LANE_SCENE.halfHeight;
const LOST_EDGE_MARGIN = 60;
const SHEPHERD_EDGE_MARGIN = 45;
const OFF_LANE_MARGIN = 200;
const FOLD_X = 800;
const FOLD_SLOT_WIDTH = 90;
const FOLD_PADDING = 20;
const FOLD_NARROWEST_HALF_WIDTH = 200;
const FOLD_ROWS = 2;
const FOLD_ROW_FEET = [110, 75];
const FOLD_BACK_ROW_SHIFT = -45;
const FOLD_POST_SPACING = 100;
const FOLD_POST = { top: 80, width: 10, height: 30, color: PALETTE.brown };
const FOLD_RAIL_TOPS = [85];
const FOLD_RAIL_HEIGHT = 10;
const FEET_OFFSET = 110;
const GROUND_OFFSET = 45;
const SKY_PANES = 6;
const LOST_FEET_OFFSET = 90;
const SHEEP_SCALE = 2;
const SKY_COLORS = {
  [NIGHT]: [PALETTE.night1, PALETTE.night2],
  [WARNING]: [PALETTE.night3, PALETTE.night4],
  [LIGHT]: [PALETTE.light, PALETTE.white],
};
const GROUND_COLORS = {
  [NIGHT]: PALETTE.green1,
  [WARNING]: PALETTE.green1,
  [LIGHT]: PALETTE.green2,
};
const STARS = [
  [330, -100],
  [560, -70],
  [1060, -105],
  [1290, -65],
  [1470, -95],
  [140, -80],
  [720, -110],
  [880, -75],
  [1180, -100],
];
const TWINKLE_SECONDS = 0.8;
const calmMotion = calmMotionWanted();
const MISSED_WORDS = "Too far!";
const STAR_COLOR = PALETTE.light;
const COUNT = { x: 110, offsetY: -25 };
const BRING_HINT_SECONDS = 6;
const BRING_HINT_LONGEST_SECONDS = 12;
const CAUGHT_MESSAGE_SECONDS = 2;
const BRING_WORDS = "Hook it!";
const STILL_WORDS = "Be still";
const CROOK_SHOW_SECONDS = 0.25;
const CROOK = { height: 2 * PIXEL, rise: 55, color: PALETTE.brown };
const STREAK = { offsetY: -50, fromStreak: 2, color: PALETTE.gold };
const HINT_COLOR = PALETTE.light;
const HINT_IN_LIGHT_COLOR = PALETTE.night1;
const SHEEP_TROT = { kind: "walk", stepSeconds: 0.3, stride: 0 };
const GRAZE = { kind: "nod", seconds: 2.4, sprite: "sheepGrazing" };
const GRAZE_EVERY = 9.6;
const GRAZE_STAGGER = 1.2;
const STARTLE_HOP = { kind: "hop", height: 3 };
const SHEPHERD_BREATH = { kind: "breathe", every: 0.8 };

function lightSchedule({ seconds, lights, random }) {
  const span = seconds - LIGHTS_FROM_SECONDS - LIGHTS_END_MARGIN_SECONDS;
  const needed = WARNING_SECONDS + LIGHT_SECONDS + LIGHT_GAP_SECONDS;
  const count = clamp(Math.floor(span / needed), 0, lights);
  const slot = span / count;
  return Array.from({ length: count }, (_, index) => {
    const slack = slot - needed;
    const warnAt = LIGHTS_FROM_SECONDS + index * slot + random() * slack;
    const shineAt = warnAt + WARNING_SECONDS;
    return { warnAt, shineAt, endAt: shineAt + LIGHT_SECONDS };
  });
}

function straySides(progress, random) {
  if (progress >= PAIRS_FROM_PROGRESS) return [LEFT, RIGHT];
  return [random() < 0.5 ? LEFT : RIGHT];
}

function strayInterval(strayEvery, progress, random) {
  const jitter = 1 + INTERVAL_JITTER * (2 * random() - 1);
  const interval = strayEvery * lerp(1, LATE_INTERVAL_SHARE, progress) * jitter;
  return Math.max(interval, SHORTEST_STRAY_INTERVAL);
}

function straySchedule({ seconds, strayEvery, random }) {
  const strays = [];
  for (let time = FIRST_STRAY_SECONDS; time <= seconds - STRAY_END_MARGIN_SECONDS;) {
    const progress = time / seconds;
    const speed = lerp(EARLY_STRAY_SPEED, LATE_STRAY_SPEED, progress);
    strays.push({ time, speed, sides: straySides(progress, random) });
    time += strayInterval(strayEvery, progress, random);
  }
  return strays;
}

function skyAt(lights, time) {
  const index = lights.findIndex((light) => time >= light.warnAt && time < light.endAt);
  if (index < 0) return { phase: NIGHT, index };
  const light = lights[index];
  return { phase: time < light.shineAt ? WARNING : LIGHT, index, light };
}

function shaking(energy, energyBefore) {
  return energy > STILL_ENERGY && energy > energyBefore;
}

function moving(input, energyBefore) {
  return (
    input.pressed ||
    input.action ||
    input.swing ||
    Math.abs(input.x) > STILL_TILT ||
    shaking(input.energy, energyBefore)
  );
}

function steering(x) {
  const reach = Math.abs(x);
  return reach <= STILL_TILT ? 0 : (Math.sign(x) * (reach - STILL_TILT)) / (1 - STILL_TILT);
}

function foldColumns(flockSize) {
  return Math.ceil(flockSize / FOLD_ROWS);
}

function foldHalfWidth(flockSize) {
  const fitted = (foldColumns(flockSize) * FOLD_SLOT_WIDTH) / 2 + FOLD_PADDING;
  return Math.max(fitted, FOLD_NARROWEST_HALF_WIDTH);
}

function lostEdge(side) {
  return side === LEFT ? LANE_LEFT + LOST_EDGE_MARGIN : LANE_RIGHT - LOST_EDGE_MARGIN;
}

function aimedAt(lane, sheep) {
  return Math.sign(sheep.x - lane.shepherdX) || lane.facing;
}

function nearestTo(lane, flock) {
  const distance = (sheep) => Math.abs(sheep.x - lane.shepherdX);
  return flock.reduce(
    (best, sheep) => (!best || distance(sheep) < distance(best) ? sheep : best),
    null,
  );
}

function beyond(x, edge, side) {
  return side * (x - edge) >= 0;
}

function freshLane(flockSize) {
  return {
    safe: flockSize,
    shepherdX: FOLD_X,
    facing: RIGHT,
    field: [],
    caughtInLight: -1,
    caughtAt: -Infinity,
    turnedBack: 0,
    energy: 0,
    streak: 0,
    hookedAt: -Infinity,
    hookReach: 0,
    readyAt: 0,
  };
}

function fillBlock(ctx, { x, y, width, height, color }) {
  ctx.fillStyle = color;
  ctx.fillRect(snap(x), snap(y), snap(width), snap(height));
}

function fillLeaded(ctx, block) {
  fillBlock(ctx, {
    x: block.x - PIXEL,
    y: block.y - PIXEL,
    width: block.width + 2 * PIXEL,
    height: block.height + 2 * PIXEL,
    color: PALETTE.lead,
  });
  fillBlock(ctx, block);
}

function fieldSheep(sheep, middle) {
  const lost = sheep.state === LOST;
  return {
    sprite: lost ? "sheepOut" : "sheep",
    x: sheep.x,
    feet: middle + (lost ? LOST_FEET_OFFSET : FEET_OFFSET),
    scale: SHEEP_SCALE,
    facing: sheep.state === RETURNING ? -sheep.side : sheep.side,
    shadow: !lost,
    motions: lost ? [] : [SHEEP_TROT],
  };
}

function foldSheep({ x, row, index }, middle, grazes) {
  return {
    sprite: "sheep",
    x,
    feet: middle + FOLD_ROW_FEET[row],
    scale: SHEEP_SCALE,
    motions: grazes ? [looping([GRAZE], { every: GRAZE_EVERY, at: index * GRAZE_STAGGER })] : [],
  };
}

function shepherdMotions(lane, sky) {
  if (sky.phase === LIGHT) return [{ ...STARTLE_HOP, at: sky.light.shineAt }, caughtShiver(lane)];
  return [SHEPHERD_BREATH, caughtShiver(lane)];
}

function caughtShiver(lane) {
  return { kind: "shiver", at: lane.caughtAt };
}

function drawSky(ctx, top, phase) {
  const width = (LANE_RIGHT - LANE_LEFT) / SKY_PANES;
  const height = LANE_HALF_HEIGHT + GROUND_OFFSET;
  SKY_COLORS[phase].forEach((color, shade) => {
    for (let pane = shade; pane < SKY_PANES; pane += SKY_COLORS[phase].length) {
      fillBlock(ctx, {
        x: LANE_LEFT + pane * width,
        y: top,
        width,
        height,
        color,
      });
    }
  });
  for (let pane = 1; pane < SKY_PANES; pane += 1) {
    fillBlock(ctx, {
      x: LANE_LEFT + pane * width,
      y: top,
      width: PIXEL,
      height,
      color: PALETTE.lead,
    });
  }
}

function drawStars(ctx, middle, elapsed) {
  STARS.forEach(([x, offset], index) => {
    if (!calmMotion && Math.floor(elapsed / TWINKLE_SECONDS + index) % 4 === 0) return;
    fillBlock(ctx, {
      x: x - PIXEL,
      y: middle + offset,
      width: 3 * PIXEL,
      height: PIXEL,
      color: STAR_COLOR,
    });
    fillBlock(ctx, {
      x,
      y: middle + offset - PIXEL,
      width: PIXEL,
      height: 3 * PIXEL,
      color: STAR_COLOR,
    });
  });
}

function drawGround(ctx, middle, phase) {
  const top = middle + GROUND_OFFSET;
  const height = LANE_HALF_HEIGHT - GROUND_OFFSET;
  fillBlock(ctx, {
    x: LANE_LEFT,
    y: top,
    width: LANE_RIGHT - LANE_LEFT,
    height,
    color: GROUND_COLORS[phase],
  });
  fillBlock(ctx, {
    x: LANE_LEFT,
    y: top,
    width: LANE_RIGHT - LANE_LEFT,
    height: PIXEL,
    color: PALETTE.lead,
  });
}

function drawBackdrop(ctx, middle, phase, elapsed) {
  drawSky(ctx, middle - LANE_HALF_HEIGHT, phase);
  if (phase === NIGHT) drawStars(ctx, middle, elapsed);
  drawGround(ctx, middle, phase);
}

export function createWatch({
  seconds = 50,
  flockSize = 8,
  strayEvery = 4,
  lights = 3,
  random = Math.random,
} = {}) {
  const lightTimes = lightSchedule({ seconds, lights, random });
  const strays = straySchedule({ seconds, strayEvery, random });
  const lanes = [freshLane(flockSize), freshLane(flockSize)];
  const halfWidth = foldHalfWidth(flockSize);
  let nextStray = 0;
  let sheepBroughtHome = 0;
  let elapsed = 0;
  let result = null;
  let skyPhaseBefore = NIGHT;
  const events = createEventLog();
  const playerOf = (lane) => lanes.indexOf(lane);

  function gateX(side) {
    return FOLD_X + side * halfWidth;
  }

  function sendOut(lane, { sides, speed }) {
    sides.forEach((side) => {
      if (lane.safe === 0) return;
      lane.safe -= 1;
      lane.field.push({ x: gateX(side), side, speed, state: STRAYING });
    });
  }

  function releaseStrays() {
    while (nextStray < strays.length && strays[nextStray].time <= elapsed) {
      const stray = strays[nextStray];
      lanes.forEach((lane) => sendOut(lane, stray));
      nextStray += 1;
    }
  }

  function loseOneFromFold(lane) {
    if (lane.safe === 0) return;
    lane.safe -= 1;
    const side = lane.shepherdX < FOLD_X ? RIGHT : LEFT;
    lane.field.push({
      x: gateX(side),
      side,
      speed: LEAVING_SPEED,
      state: LOST,
    });
  }

  function watchForMovement(lane, input, sky) {
    const settling = elapsed - sky.light.shineAt < LIGHT_GRACE_SECONDS;
    if (settling || lane.caughtInLight === sky.index || !moving(input, lane.energy)) return;
    lane.caughtInLight = sky.index;
    lane.caughtAt = elapsed;
    lane.streak = 0;
    loseOneFromFold(lane);
    events.push(BAD, playerOf(lane), lane.shepherdX);
  }

  function walk(lane, input, dt) {
    const step = steering(input.x);
    if (step === 0) return;
    lane.facing = Math.sign(step);
    const reachable = [LANE_LEFT + SHEPHERD_EDGE_MARGIN, LANE_RIGHT - SHEPHERD_EDGE_MARGIN];
    lane.shepherdX = clamp(lane.shepherdX + step * SHEPHERD_SPEED * dt, ...reachable);
  }

  function turnBack(lane, sheep) {
    sheep.state = RETURNING;
    sheep.speed =
      RETURN_BASE_SPEED + RETURN_SPEED_PER_PIXEL_STRAYED * Math.abs(sheep.x - gateX(sheep.side));
    lane.turnedBack += 1;
  }

  function hookReach(lane) {
    const streakReach = Math.min(lane.streak, HOOK_STREAK_REACH_CAP) * HOOK_REACH_PER_STREAK;
    const rival = lanes[1 - playerOf(lane)];
    const gap = rival.safe - lane.safe;
    const catchUp = catchUpShare(gap, flockSize, {
      limit: CATCH_UP_LIMIT,
      deadBand: CATCH_UP_DEAD_BAND,
    });
    return (HOOK_REACH + streakReach) * (1 + catchUp);
  }

  function hookTargets(lane, reach) {
    const strays = lane.field.filter(
      (sheep) => sheep.state === STRAYING && Math.abs(sheep.x - lane.shepherdX) <= reach,
    );
    const sides = lane.streak >= DOUBLE_HOOK_STREAK ? [LEFT, RIGHT] : [lane.facing];
    const aimed = (side) => strays.filter((sheep) => aimedAt(lane, sheep) === side);
    return sides.map((side) => nearestTo(lane, aimed(side))).filter(Boolean);
  }

  function flingHome(sheep) {
    sheep.state = RETURNING;
    sheep.speed = HOOK_SPEED;
    sheep.hooked = true;
  }

  function hookSucceeded(lane, caught) {
    caught.forEach(flingHome);
    lane.turnedBack += caught.length;
    lane.streak += 1;
    const player = playerOf(lane);
    events.push(GOOD, player, lane.shepherdX);
    if (lane.streak % MILESTONE_STREAK === 0 || caught.length > 1) {
      events.push(BIG, player, lane.shepherdX);
    }
  }

  function hook(lane) {
    if (elapsed < lane.readyAt) return;
    const reach = hookReach(lane);
    const caught = hookTargets(lane, reach);
    lane.hookedAt = elapsed;
    lane.hookReach = reach;
    if (caught.length > 0) return hookSucceeded(lane, caught);
    if (!lane.field.some((sheep) => sheep.state === STRAYING)) return;
    lane.streak = 0;
    lane.readyAt = elapsed + WHIFF_SECONDS;
  }

  function stray(lane, sheep, dt) {
    sheep.x += sheep.side * sheep.speed * dt;
    if (Math.abs(sheep.x - lane.shepherdX) <= REACH) turnBack(lane, sheep);
    else if (beyond(sheep.x, lostEdge(sheep.side), sheep.side)) loseStray(lane, sheep);
  }

  function loseStray(lane, sheep) {
    sheep.state = LOST;
    lane.streak = 0;
    events.push(BAD, playerOf(lane), sheep.x);
  }

  function comeHome(lane, sheep, dt) {
    sheep.x -= sheep.side * sheep.speed * dt;
    if (beyond(sheep.x, gateX(sheep.side), sheep.side)) return;
    sheep.state = HOME;
    lane.safe += 1;
    sheepBroughtHome += 1;
    if (!sheep.hooked) events.push(GOOD, playerOf(lane), FOLD_X);
  }

  function moveSheep(lane, sheep, dt) {
    if (sheep.state === STRAYING) stray(lane, sheep, dt);
    else if (sheep.state === RETURNING) comeHome(lane, sheep, dt);
    else sheep.x += sheep.side * sheep.speed * dt;
  }

  function stillInField(sheep) {
    const onLane = sheep.x > LANE_LEFT - OFF_LANE_MARGIN && sheep.x < LANE_RIGHT + OFF_LANE_MARGIN;
    return sheep.state !== HOME && onLane;
  }

  function tendOutOfLight(lane, input, dt) {
    walk(lane, input, dt);
    if (input.swing) hook(lane);
  }

  function tend(lane, input, sky, dt) {
    if (sky.phase === LIGHT) watchForMovement(lane, input, sky);
    else tendOutOfLight(lane, input, dt);
    lane.energy = input.energy;
    lane.field.forEach((sheep) => moveSheep(lane, sheep, dt));
    lane.field = lane.field.filter(stillInField);
  }

  function update(givenInputs, dt) {
    const inputs = bothPlayers(givenInputs);
    if (result !== null) return;
    elapsed += dt;
    const sky = skyAt(lightTimes, elapsed);
    if (sky.phase === LIGHT && skyPhaseBefore !== LIGHT) events.push(BIG);
    skyPhaseBefore = sky.phase;
    releaseStrays();
    lanes.forEach((lane, player) => tend(lane, inputs[player], sky, dt));
    if (elapsed >= seconds) result = higherScoreIfAnyoneScored(lanes.map((lane) => lane.safe));
  }

  function foldSlot(index) {
    const columns = foldColumns(flockSize);
    const left = FOLD_X - (columns * FOLD_SLOT_WIDTH) / 2;
    const column = index % columns;
    const row = Math.floor(index / columns);
    const stagger = row * FOLD_BACK_ROW_SHIFT;
    return { x: left + (column + 0.5) * FOLD_SLOT_WIDTH + stagger, row, index };
  }

  function drawFoldSheep(ctx, lane, middle, sky) {
    const slots = Array.from({ length: lane.safe }, (_, index) => foldSlot(index)).reverse();
    slots.forEach((slot) => drawCast(ctx, foldSheep(slot, middle, sky.phase === NIGHT), elapsed));
  }

  function drawFence(ctx, middle) {
    const left = FOLD_X - halfWidth;
    const posts = Math.round((2 * halfWidth) / FOLD_POST_SPACING);
    for (let post = 0; post <= posts; post += 1) {
      const x = left + (post * 2 * halfWidth) / posts - FOLD_POST.width / 2;
      fillLeaded(ctx, { ...FOLD_POST, x, y: middle + FOLD_POST.top });
    }
    FOLD_RAIL_TOPS.forEach((top) => {
      const rail = {
        x: left,
        y: middle + top,
        width: 2 * halfWidth,
        height: FOLD_RAIL_HEIGHT,
      };
      fillLeaded(ctx, { ...rail, color: FOLD_POST.color });
    });
  }

  function drawField(ctx, lane, middle) {
    const [lost, near] = [true, false].map((isLost) =>
      lane.field.filter((sheep) => (sheep.state === LOST) === isLost),
    );
    [...lost, ...near].forEach((sheep) => drawCast(ctx, fieldSheep(sheep, middle), elapsed));
  }

  function drawShepherd(ctx, lane, middle, sky) {
    const shepherd = {
      sprite: "watchShepherd",
      x: lane.shepherdX,
      feet: middle + FEET_OFFSET,
      facing: lane.facing,
      shadow: true,
      motions: shepherdMotions(lane, sky),
    };
    drawCast(ctx, shepherd, elapsed);
  }

  function drawCrook(ctx, lane, middle) {
    if (elapsed - lane.hookedAt > CROOK_SHOW_SECONDS) return;
    const length = lane.hookReach;
    const x = lane.facing === RIGHT ? lane.shepherdX : lane.shepherdX - length;
    fillBlock(ctx, {
      x,
      y: middle + FEET_OFFSET - CROOK.rise,
      width: length,
      height: CROOK.height,
      color: CROOK.color,
    });
  }

  function drawStreak(ctx, lane, middle) {
    if (lane.streak < STREAK.fromStreak) return;
    const words = `x${lane.streak}`;
    drawText(ctx, words, lane.shepherdX, middle + STREAK.offsetY, STREAK.color);
  }

  function messageFor(lane, sky) {
    if (elapsed - lane.caughtAt < CAUGHT_MESSAGE_SECONDS)
      return { words: STILL_WORDS, color: WORD_COLORS.warning };
    if (sky.index >= 0) {
      return {
        words: STILL_WORDS,
        color: sky.phase === LIGHT ? HINT_IN_LIGHT_COLOR : HINT_COLOR,
      };
    }
    if (elapsed < lane.readyAt) return { words: MISSED_WORDS, color: WORD_COLORS.warning };
    if (stillLearningToBringBack(lane)) return { words: BRING_WORDS, color: HINT_COLOR };
    return null;
  }

  function stillLearningToBringBack(lane) {
    if (elapsed < BRING_HINT_SECONDS) return true;
    return lane.turnedBack === 0 && elapsed < BRING_HINT_LONGEST_SECONDS;
  }

  function drawWords(ctx, lane, sky, player) {
    const y = laneY(player) + COUNT.offsetY;
    drawText(ctx, String(lane.safe), COUNT.x, y, PLAYER_COLORS[player]);
    const message = messageFor(lane, sky);
    if (message) drawLaneCaption(ctx, player, message.words, message.color);
  }

  function drawLane(ctx, lane, player, sky) {
    const middle = laneY(player);
    ctx.save();
    clipToLaneScene(ctx, middle);
    drawBackdrop(ctx, middle, sky.phase, elapsed);
    drawFoldSheep(ctx, lane, middle, sky);
    drawFence(ctx, middle);
    drawField(ctx, lane, middle);
    drawCrook(ctx, lane, middle);
    drawShepherd(ctx, lane, middle, sky);
    drawStreak(ctx, lane, middle);
    drawWords(ctx, lane, sky, player);
    ctx.restore();
  }

  function draw(ctx) {
    const sky = skyAt(lightTimes, elapsed);
    lanes.forEach((lane, player) => drawLane(ctx, lane, player, sky));
    drawSecondsLeft(ctx, seconds - elapsed, seconds);
  }

  return {
    update,
    draw,
    winner: () => result,
    progress: () => sheepBroughtHome,
    safeSheep: () => lanes.map((lane) => lane.safe),
    shepherdsAt: () => lanes.map((lane) => lane.shepherdX),
    strayingAt: () =>
      lanes.map((lane) =>
        lane.field.filter((sheep) => sheep.state === STRAYING).map((sheep) => sheep.x),
      ),
    lightShining: () => skyAt(lightTimes, elapsed).phase === LIGHT,
    messages: () =>
      lanes.map((lane) => messageFor(lane, skyAt(lightTimes, elapsed))?.words ?? null),
    takeEvents: events.take,
    longestSeconds: seconds,
  };
}
