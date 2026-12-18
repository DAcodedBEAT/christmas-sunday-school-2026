import { clamp, higherScoreIfAnyoneScored } from "../scoring.js";
import { PALETTE, unlit } from "../art/palette.js";
import { mapCells } from "../art/grid.js";
import { spritePixels } from "../art/pixels.js";
import { canvasOf, remembered, spriteCanvas } from "../art/raster.js";
import { PIXEL, PLAYER_COLORS, drawSecondsLeft, drawText, laneY, snap } from "../stage.js";

const LEFT = -1;
const RIGHT = 1;
const STRAYING = "straying";
const RETURNING = "returning";
const LOST = "lost";
const HOME = "home";
const NIGHT = "night";
const WARNING = "warning";
const LIGHT = "light";

const FIRST_STRAY_SECONDS = 2;
const STRAY_END_MARGIN_SECONDS = 5;
const SHORTEST_STRAY_INTERVAL = 0.5;
const LATE_INTERVAL_SHARE = 0.45;
const INTERVAL_JITTER = 0.2;
const PAIRS_FROM_PROGRESS = 0.5;
const EARLY_STRAY_SPEED = 60;
const LATE_STRAY_SPEED = 130;
const RETURN_BASE_SPEED = 150;
const RETURN_SPEED_PER_PIXEL_STRAYED = 0.6;
const LEAVING_SPEED = 260;
const SHEPHERD_SPEED = 480;
const REACH = 70;
const STILL_TILT = 0.25;
const STILL_ENERGY = 0.15;

const LIGHTS_FROM_SECONDS = 8;
const LIGHTS_END_MARGIN_SECONDS = 1.5;
const WARNING_SECONDS = 0.6;
const LIGHT_SECONDS = 3;
const LAST_LIGHT_SECONDS = 4.5;
const LIGHT_GAP_SECONDS = 1.5;
const LIGHT_GRACE_SECONDS = 0.15;

const LANE_LEFT = 35;
const LANE_RIGHT = 1565;
const LANE_HALF_HEIGHT = 125;
const LOST_EDGE_MARGIN = 60;
const SHEPHERD_EDGE_MARGIN = 45;
const OFF_LANE_MARGIN = 200;
const FOLD_X = 800;
const FOLD_SLOT_WIDTH = 90;
const FOLD_PADDING = 20;
const FOLD_NARROWEST_HALF_WIDTH = 200;
const FOLD_ROWS = 2;
const FOLD_ROW_FEET = [110, 70];
const FOLD_POST_SPACING = 100;
const FOLD_POST = { top: 80, width: 10, height: 30, color: PALETTE.brown };
const FOLD_RAIL_TOPS = [85];
const FOLD_RAIL_HEIGHT = 10;
const FEET_OFFSET = 110;
const GROUND_OFFSET = 45;
const SKY_PANES = 6;
const FIELD_SHEEP_SCALE = 2;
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
];
const STAR_COLOR = PALETTE.light;
const COUNT_OFFSET_Y = -25;
const MESSAGE_OFFSET_Y = -90;
const BRING_HINT_SECONDS = 6;
const BRING_HINT_LONGEST_SECONDS = 12;
const CAUGHT_MESSAGE_SECONDS = 2;
const BRING_WORDS = "Bring them back";
const STILL_WORDS = "Be still";
const HINT_COLOR = PALETTE.light;
const HINT_IN_LIGHT_COLOR = PALETTE.night1;
const CAUGHT_COLOR = PALETTE.ruby;

function lerp(from, to, share) {
  return from + (to - from) * share;
}

function lightDuration(index, count) {
  return index === count - 1 ? LAST_LIGHT_SECONDS : LIGHT_SECONDS;
}

function lightSchedule({ seconds, lights, random }) {
  const span = seconds - LIGHTS_FROM_SECONDS - LIGHTS_END_MARGIN_SECONDS;
  const needed = WARNING_SECONDS + LAST_LIGHT_SECONDS + LIGHT_GAP_SECONDS;
  const count = clamp(Math.floor(span / needed), 0, lights);
  const slot = span / count;
  return Array.from({ length: count }, (_, index) => {
    const duration = lightDuration(index, count);
    const slack = slot - WARNING_SECONDS - duration - LIGHT_GAP_SECONDS;
    const warnAt = LIGHTS_FROM_SECONDS + index * slot + random() * slack;
    const shineAt = warnAt + WARNING_SECONDS;
    return { warnAt, shineAt, endAt: shineAt + duration };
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

function moving(input) {
  return (
    input.pressed || input.action || Math.abs(input.x) > STILL_TILT || input.energy > STILL_ENERGY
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
  };
}

function unlitCanvas(id) {
  return remembered(`unlit:${id}`, () => canvasOf(mapCells(spritePixels(id), unlit)));
}

function drawStanding(ctx, canvas, { x, feet, scale = 1, mirrored = false }) {
  const width = canvas.width * PIXEL * scale;
  const height = canvas.height * PIXEL * scale;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(snap(x), snap(feet));
  if (mirrored) ctx.scale(-1, 1);
  ctx.drawImage(canvas, snap(-width / 2), -height, width, height);
  ctx.restore();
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

function sheepSprite(sheep) {
  const facingRight = sheep.state === RETURNING ? sheep.side === LEFT : sheep.side === RIGHT;
  const id = facingRight ? "sheep" : "sheepFacingLeft";
  return sheep.state === LOST ? unlitCanvas(id) : spriteCanvas(id);
}

function drawSky(ctx, top, phase) {
  const width = (LANE_RIGHT - LANE_LEFT) / SKY_PANES;
  const height = LANE_HALF_HEIGHT + GROUND_OFFSET;
  SKY_COLORS[phase].forEach((color, shade) => {
    for (let pane = shade; pane < SKY_PANES; pane += SKY_COLORS[phase].length) {
      fillBlock(ctx, { x: LANE_LEFT + pane * width, y: top, width, height, color });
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

function drawStars(ctx, middle) {
  STARS.forEach(([x, offset]) => {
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

function drawBackdrop(ctx, middle, phase) {
  drawSky(ctx, middle - LANE_HALF_HEIGHT, phase);
  if (phase === NIGHT) drawStars(ctx, middle);
  drawGround(ctx, middle, phase);
}

function clipToLane(ctx, middle) {
  ctx.beginPath();
  ctx.rect(LANE_LEFT, middle - LANE_HALF_HEIGHT, LANE_RIGHT - LANE_LEFT, 2 * LANE_HALF_HEIGHT);
  ctx.clip();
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
  let elapsed = 0;
  let result = null;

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
    lane.field.push({ x: gateX(side), side, speed: LEAVING_SPEED, state: LOST });
  }

  function watchForMovement(lane, input, sky) {
    const settling = elapsed - sky.light.shineAt < LIGHT_GRACE_SECONDS;
    if (settling || lane.caughtInLight === sky.index || !moving(input)) return;
    lane.caughtInLight = sky.index;
    lane.caughtAt = elapsed;
    loseOneFromFold(lane);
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

  function stray(lane, sheep, dt) {
    sheep.x += sheep.side * sheep.speed * dt;
    if (Math.abs(sheep.x - lane.shepherdX) <= REACH) turnBack(lane, sheep);
    else if (beyond(sheep.x, lostEdge(sheep.side), sheep.side)) sheep.state = LOST;
  }

  function comeHome(lane, sheep, dt) {
    sheep.x -= sheep.side * sheep.speed * dt;
    if (beyond(sheep.x, gateX(sheep.side), sheep.side)) return;
    sheep.state = HOME;
    lane.safe += 1;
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

  function tend(lane, input, sky, dt) {
    if (sky.phase === LIGHT) watchForMovement(lane, input, sky);
    else walk(lane, input, dt);
    lane.field.forEach((sheep) => moveSheep(lane, sheep, dt));
    lane.field = lane.field.filter(stillInField);
  }

  function update(inputs, dt) {
    if (result !== null) return;
    elapsed += dt;
    const sky = skyAt(lightTimes, elapsed);
    releaseStrays();
    lanes.forEach((lane, player) => tend(lane, inputs[player], sky, dt));
    if (elapsed >= seconds) result = higherScoreIfAnyoneScored(lanes.map((lane) => lane.safe));
  }

  function foldSlot(index) {
    const columns = foldColumns(flockSize);
    const left = FOLD_X - (columns * FOLD_SLOT_WIDTH) / 2;
    const column = index % columns;
    const row = Math.floor(index / columns);
    return { x: left + (column + 0.5) * FOLD_SLOT_WIDTH, row, mirrored: (column + row) % 2 === 1 };
  }

  function drawFoldSheep(ctx, lane, middle) {
    const slots = Array.from({ length: lane.safe }, (_, index) => foldSlot(index)).reverse();
    slots.forEach(({ x, row, mirrored }) => {
      drawStanding(ctx, spriteCanvas("sheep"), { x, feet: middle + FOLD_ROW_FEET[row], mirrored });
    });
  }

  function drawFence(ctx, middle) {
    const left = FOLD_X - halfWidth;
    const posts = Math.round((2 * halfWidth) / FOLD_POST_SPACING);
    for (let post = 0; post <= posts; post += 1) {
      const x = left + (post * 2 * halfWidth) / posts - FOLD_POST.width / 2;
      fillLeaded(ctx, { ...FOLD_POST, x, y: middle + FOLD_POST.top });
    }
    FOLD_RAIL_TOPS.forEach((top) => {
      const rail = { x: left, y: middle + top, width: 2 * halfWidth, height: FOLD_RAIL_HEIGHT };
      fillLeaded(ctx, { ...rail, color: FOLD_POST.color });
    });
  }

  function drawField(ctx, lane, middle) {
    lane.field.forEach((sheep) => {
      const feet = middle + FEET_OFFSET;
      drawStanding(ctx, sheepSprite(sheep), { x: sheep.x, feet, scale: FIELD_SHEEP_SCALE });
    });
  }

  function drawShepherd(ctx, lane, middle) {
    const mirrored = lane.facing === LEFT;
    drawStanding(ctx, spriteCanvas("watchShepherd"), {
      x: lane.shepherdX,
      feet: middle + FEET_OFFSET,
      mirrored,
    });
  }

  function messageFor(lane, sky) {
    if (elapsed - lane.caughtAt < CAUGHT_MESSAGE_SECONDS)
      return { words: STILL_WORDS, color: CAUGHT_COLOR };
    if (sky.index === 0) {
      return { words: STILL_WORDS, color: sky.phase === LIGHT ? HINT_IN_LIGHT_COLOR : HINT_COLOR };
    }
    if (stillLearningToBringBack(lane)) return { words: BRING_WORDS, color: HINT_COLOR };
    return null;
  }

  function stillLearningToBringBack(lane) {
    if (elapsed < BRING_HINT_SECONDS) return true;
    return lane.turnedBack === 0 && elapsed < BRING_HINT_LONGEST_SECONDS;
  }

  function drawWords(ctx, lane, sky, player) {
    const middle = laneY(player);
    drawText(ctx, String(lane.safe), FOLD_X, middle + COUNT_OFFSET_Y, PLAYER_COLORS[player]);
    const message = messageFor(lane, sky);
    if (message) drawText(ctx, message.words, FOLD_X, middle + MESSAGE_OFFSET_Y, message.color);
  }

  function drawLane(ctx, lane, player, sky) {
    const middle = laneY(player);
    ctx.save();
    clipToLane(ctx, middle);
    drawBackdrop(ctx, middle, sky.phase);
    drawFoldSheep(ctx, lane, middle);
    drawFence(ctx, middle);
    drawField(ctx, lane, middle);
    drawShepherd(ctx, lane, middle);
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
    safeSheep: () => lanes.map((lane) => lane.safe),
    lightShining: () => skyAt(lightTimes, elapsed).phase === LIGHT,
    longestSeconds: seconds,
  };
}
