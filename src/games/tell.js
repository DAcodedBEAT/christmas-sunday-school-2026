import { higherScoreIfAnyoneScored } from "../scoring.js";
import { PALETTE } from "../art/palette.js";
import {
  LANE_SCENE,
  LANE_SCENE_RIGHT,
  clipToLaneScene,
  drawRoadMarks,
  fillLaneBand,
  fillLeadedLaneBand,
  fillScoreColumn,
  wrapped,
} from "../scenery.js";
import { drawCast } from "./cast.js";
import {
  UNLIT_PANE_COLOR,
  WORD_COLORS,
  drawHalo,
  drawLaneCaption,
  drawScorePanes,
  drawSecondsLeft,
  drawSprite,
  drawStandingSprite,
  laneY,
  snap,
} from "../stage.js";
import { BAD, BIG, GOOD, createEventLog } from "./events.js";
import { bothPlayers } from "./inputs.js";
import { catchUpShare, shakeEffort } from "./blend.js";

const TOP_SPEED = 220;
const CATCH_UP = { limit: 0.12, deadBand: 250 };
const FIRST_DOOR = 450;
const DOOR_SPACING = 480;
const STREET_AFTER_LAST_DOOR = 200;
const DOOR_REACH = 90;
const TRAILING_DOOR_REACH = 140;
const MISSED_WORDS_SECONDS = 1;
const LIT_WORDS_SECONDS = 0.8;
const WASTED_PRESS_LOCK_SECONDS = 0.9;

const STREET_TOP = 75;
const FEET = 105;
const RUNNER_X = 310;
const STRIDE_LENGTH = 40;
const ROAD_MARK_TOP = 115;
const HOUSE = { scale: 2, halfWidth: 105, height: 140, feet: 90 };
const WINDOW = { lefts: [20, 150], top: 60, size: 30 };
const LIT_HALO = { rise: 70, radius: 130 };
const DOOR_CUE = { rise: 25, radius: 50 };
const SKYLINE = { spacing: 700, parallax: 0.3, scale: 2 };
const STARS = [
  { x: 470, y: -95 },
  { x: 820, y: -60 },
  { x: 1120, y: -100 },
  { x: 1430, y: -70 },
];
const SHARE_WORDS = "Share the news!";
const MISSED_WORDS = "Missed a door!";
const LIT_WORDS = "Lit!";

const doorAt = (door) => FIRST_DOOR + door * DOOR_SPACING;

export function createTell({ seconds = 35, doorCount = 8 } = {}) {
  const streetLength = doorAt(doorCount - 1) + STREET_AFTER_LAST_DOOR;
  const runners = [newRunner(), newRunner()];
  const events = createEventLog();
  let secondsLeft = seconds;
  let result = null;

  function newRunner() {
    return {
      distance: 0,
      lit: Array(doorCount).fill(false),
      nextDoor: 0,
      reach: DOOR_REACH,
      sinceMiss: Infinity,
      sinceLit: Infinity,
      lockedFor: 0,
    };
  }

  const litCount = (runner) => runner.lit.filter(Boolean).length;
  const gapToDoor = (runner) =>
    runner.nextDoor < doorCount ? doorAt(runner.nextDoor) - runner.distance : Infinity;
  const atDoor = (runner) => Math.abs(gapToDoor(runner)) <= runner.reach;

  function lightWindow(runner, player) {
    runner.lit[runner.nextDoor] = true;
    runner.sinceLit = 0;
    runner.nextDoor += 1;
    events.push(litCount(runner) === doorCount ? BIG : GOOD, player, RUNNER_X);
  }

  function passDoor(runner, player) {
    runner.nextDoor += 1;
    runner.sinceMiss = 0;
    events.push(BAD, player, RUNNER_X);
  }

  function move(runner, input, { gap, reach }, dt, player) {
    const speed = TOP_SPEED * shakeEffort(input.energy);
    const stride = speed * (1 + catchUpShare(gap, streetLength, CATCH_UP)) * dt;
    runner.distance = Math.min(runner.distance + stride, streetLength);
    runner.reach = reach;
    runner.sinceMiss += dt;
    runner.sinceLit += dt;
    runner.lockedFor = Math.max(0, runner.lockedFor - dt);
    const pressed = input.swing && runner.lockedFor === 0;
    if (input.swing && !atDoor(runner)) runner.lockedFor = WASTED_PRESS_LOCK_SECONDS;
    if (pressed && atDoor(runner)) lightWindow(runner, player);
    else if (gapToDoor(runner) < -runner.reach) passDoor(runner, player);
  }

  function decide() {
    const everyoneArrived = runners.every((runner) => runner.distance >= streetLength);
    if (!everyoneArrived && secondsLeft > 0) return null;
    return higherScoreIfAnyoneScored(runners.map(litCount));
  }

  function update(givenInputs, dt) {
    if (result !== null) return;
    const inputs = bothPlayers(givenInputs);
    const lead = Math.max(...runners.map((runner) => runner.distance));
    const mostLit = Math.max(...runners.map(litCount));
    runners.forEach((runner, player) => {
      const reach = litCount(runner) < mostLit ? TRAILING_DOOR_REACH : DOOR_REACH;
      move(runner, inputs[player], { gap: lead - runner.distance, reach }, dt, player);
    });
    secondsLeft -= dt;
    result = decide();
  }

  function drawSkyline(ctx, center, distance) {
    STARS.forEach((star) => drawSprite(ctx, "spark", star.x, center + star.y));
    let x = LANE_SCENE.left - wrapped(distance * SKYLINE.parallax, SKYLINE.spacing);
    for (; x < LANE_SCENE_RIGHT + SKYLINE.spacing; x += SKYLINE.spacing) {
      drawStandingSprite(ctx, "town", {
        x,
        feet: center + STREET_TOP,
        scale: SKYLINE.scale,
      });
    }
  }

  function drawBackdrop(ctx, center, distance) {
    fillLaneBand(ctx, center, -LANE_SCENE.halfHeight, LANE_SCENE.halfHeight, PALETTE.night1);
    drawSkyline(ctx, center, distance);
    fillLeadedLaneBand(ctx, center, STREET_TOP, LANE_SCENE.halfHeight, PALETTE.unlitPale);
    drawRoadMarks(ctx, center + ROAD_MARK_TOP, distance);
  }

  function darkenWindows(ctx, x, feet) {
    ctx.fillStyle = UNLIT_PANE_COLOR;
    WINDOW.lefts.forEach((left) => {
      ctx.fillRect(
        snap(x) - HOUSE.halfWidth + left,
        snap(feet) - HOUSE.height + WINDOW.top,
        WINDOW.size,
        WINDOW.size,
      );
    });
  }

  function drawHouse(ctx, center, runner, door) {
    const x = RUNNER_X + doorAt(door) - runner.distance;
    if (Math.abs(x - LANE_SCENE.left - LANE_SCENE.width / 2) > LANE_SCENE.width) return;
    const feet = center + HOUSE.feet;
    if (runner.lit[door]) drawHalo(ctx, x, feet - LIT_HALO.rise, LIT_HALO.radius);
    drawStandingSprite(ctx, "house", { x, feet, scale: HOUSE.scale });
    if (!runner.lit[door]) darkenWindows(ctx, x, feet);
    if (door === runner.nextDoor && atDoor(runner)) {
      drawHalo(ctx, x, feet - DOOR_CUE.rise, DOOR_CUE.radius);
    }
  }

  function drawRunner(ctx, center, runner) {
    const actor = {
      sprite: "shepherd",
      x: RUNNER_X,
      feet: center + FEET,
      shadow: true,
      motions: [{ kind: "walk", clock: "strides", stepSeconds: 2 * STRIDE_LENGTH }],
    };
    drawCast(ctx, actor, { strides: runner.distance });
  }

  function drawScene(ctx, center, runner) {
    ctx.save();
    clipToLaneScene(ctx, center);
    drawBackdrop(ctx, center, runner.distance);
    runner.lit.forEach((_, door) => drawHouse(ctx, center, runner, door));
    drawRunner(ctx, center, runner);
    fillScoreColumn(ctx, center);
    ctx.restore();
  }

  function captionFor(runner) {
    if (result !== null) return null;
    if (runner.sinceLit < LIT_WORDS_SECONDS) return { words: LIT_WORDS, color: WORD_COLORS.praise };
    if (atDoor(runner)) return { words: SHARE_WORDS };
    if (runner.sinceMiss < MISSED_WORDS_SECONDS) {
      return { words: MISSED_WORDS, color: WORD_COLORS.warning };
    }
    return null;
  }

  function draw(ctx) {
    runners.forEach((runner, player) => {
      drawScene(ctx, laneY(player), runner);
      drawScorePanes(ctx, player, { count: doorCount, lit: litCount(runner) });
      const caption = captionFor(runner);
      if (caption) drawLaneCaption(ctx, player, caption.words, caption.color);
    });
    drawSecondsLeft(ctx, secondsLeft, seconds);
  }

  return {
    update,
    draw,
    winner: () => result,
    progress: () => runners.map((runner) => runner.distance + litCount(runner)),
    distances: () => runners.map((runner) => runner.distance),
    litCounts: () => runners.map(litCount),
    doorGaps: () => runners.map(gapToDoor),
    takeEvents: events.take,
    longestSeconds: seconds,
  };
}
