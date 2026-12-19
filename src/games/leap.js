import { higherScoreIfAnyoneScored, lowerScore } from "../scoring.js";
import { PALETTE } from "../art/palette.js";
import {
  LANE_SCENE,
  clipToLaneScene,
  drawHillRange,
  fillLaneBand,
  fillLeadedLaneBand,
  fillScoreColumn,
} from "../scenery.js";
import {
  PLAYER_COLORS,
  drawHalo,
  drawLaneCaption,
  drawMeter,
  drawScorePanes,
  drawSecondsLeft,
  drawSprite,
  drawStandingSprite,
  laneY,
  snap,
} from "../stage.js";
import { BAD, BIG, GOOD, createEventLog } from "./events.js";
import { bothPlayers } from "./inputs.js";
import { easedEffort, rubberBand } from "./blend.js";

const SECONDS_TO_FILL_AT_FULL_SHAKE = 30;
const FULL_JOY = 1;
const CATCH_UP = { limit: 0.3, brake: 0.05, slope: 3 };
const BEAT_SECONDS = 3;
const GLOW_SECONDS = 1.2;
const LEAPS_TO_WIN = 3;
const LEAP_SECONDS = 0.6;
const TIE_MARGIN = 0.02;

const GROUND_TOP = 70;
const FEET = 105;
const HEART = { x: 330, restingY: 45, radius: 85 };
const LEAP_HEIGHT = { inTheGlow: 70, outsideTheGlow: 25 };
const METER = { x: 480, top: 40, width: 560, height: 30 };
const HOUSE = { x: 1400, scale: 2 };
const MARY_X = 1230;
const LEAP_WORDS = "Leap!";
const JOY_WORDS = "Joy!";
const JOY_WORDS_SECONDS = 0.8;
const STARS = [
  { x: 560, y: -90 },
  { x: 760, y: -60 },
  { x: 980, y: -100 },
  { x: 1180, y: -65 },
  { x: 1480, y: -95 },
];
const SHAKE_WORDS = "Shake!";
const WAIT_WORDS = "Wait for the glow...";

function newPlayer() {
  return {
    joy: 0,
    leaps: 0,
    sinceLeap: Infinity,
    leapHeight: 0,
    leapedOnBeat: null,
    thirdLeapAt: Infinity,
  };
}

function leapLift({ sinceLeap, leapHeight }) {
  if (sinceLeap >= LEAP_SECONDS) return 0;
  const share = sinceLeap / LEAP_SECONDS;
  return snap(4 * share * (1 - share) * leapHeight);
}

const finished = (player) => player.joy >= FULL_JOY && player.leaps >= LEAPS_TO_WIN;
const score = (player) => player.joy + player.leaps;

export function createLeap({ seconds = 35 } = {}) {
  const players = [newPlayer(), newPlayer()];
  const events = createEventLog();
  let elapsed = 0;
  let result = null;

  const beat = () => Math.floor(elapsed / BEAT_SECONDS);
  const glowing = () => elapsed % BEAT_SECONDS >= BEAT_SECONDS - GLOW_SECONDS;
  const canLeapNow = (player) =>
    glowing() && player.leapedOnBeat !== beat() && player.leaps < LEAPS_TO_WIN;

  function fill(player, energy, margin, dt, seat) {
    if (player.joy >= FULL_JOY) return;
    const catchUp = rubberBand(margin, FULL_JOY, CATCH_UP);
    const gained = (easedEffort(energy) * catchUp * dt) / SECONDS_TO_FILL_AT_FULL_SHAKE;
    player.joy = Math.min(player.joy + gained, FULL_JOY);
    if (player.joy >= FULL_JOY) events.push(BIG, seat, HEART.x);
  }

  function leapInTheGlow(player, seat) {
    player.leaps += 1;
    player.leapedOnBeat = beat();
    if (player.leaps === LEAPS_TO_WIN) player.thirdLeapAt = elapsed;
    player.leapHeight = LEAP_HEIGHT.inTheGlow;
    events.push(player.leaps === LEAPS_TO_WIN ? BIG : GOOD, seat, HEART.x);
  }

  function leapOnSwing(player, swing, seat) {
    if (!swing || player.sinceLeap < LEAP_SECONDS) return;
    player.sinceLeap = 0;
    if (canLeapNow(player)) leapInTheGlow(player, seat);
    else player.leapHeight = LEAP_HEIGHT.outsideTheGlow;
  }

  function noteMissedGlow(beatBefore) {
    if (beat() === beatBefore) return;
    players.forEach((player, seat) => {
      const missed =
        player.joy >= FULL_JOY && player.leapedOnBeat !== beatBefore && player.leaps < LEAPS_TO_WIN;
      if (missed) events.push(BAD, seat, HEART.x);
    });
  }

  function decide() {
    if (players.every(finished)) return lowerScore(players.map((player) => player.thirdLeapAt));
    if (players.some(finished)) return higherScoreIfAnyoneScored(players.map(finished).map(Number));
    if (elapsed < seconds) return null;
    return higherScoreIfAnyoneScored(players.map(score), TIE_MARGIN);
  }

  function update(givenInputs, dt) {
    if (result !== null) return;
    const inputs = bothPlayers(givenInputs);
    const [first, second] = players.map((player) => player.joy);
    players.forEach((player, seat) => {
      const margin = seat === 0 ? first - second : second - first;
      fill(player, inputs[seat].energy, margin, dt, seat);
      leapOnSwing(player, inputs[seat].swing, seat);
      player.sinceLeap += dt;
    });
    const beatBefore = beat();
    elapsed += dt;
    noteMissedGlow(beatBefore);
    result = decide();
  }

  function drawBackdrop(ctx, center) {
    fillLaneBand(ctx, center, -LANE_SCENE.halfHeight, LANE_SCENE.halfHeight, PALETTE.night4);
    STARS.forEach((star) => drawSprite(ctx, "spark", star.x, center + star.y));
    drawHillRange(ctx, { base: center + GROUND_TOP, shift: 0, color: PALETTE.green2 });
    fillLeadedLaneBand(ctx, center, GROUND_TOP, LANE_SCENE.halfHeight, PALETTE.sand);
    drawStandingSprite(ctx, "house", { ...HOUSE, feet: center + FEET });
    drawStandingSprite(ctx, "mary", { x: MARY_X, feet: center + FEET });
  }

  function drawHeart(ctx, center, player) {
    const y = center + HEART.restingY - leapLift(player);
    if (canLeapNow(player)) drawHalo(ctx, HEART.x, y, HEART.radius);
    drawSprite(ctx, "messageHeart", HEART.x, y);
  }

  function drawScene(ctx, center, player, seat) {
    ctx.save();
    clipToLaneScene(ctx, center);
    drawBackdrop(ctx, center);
    drawHeart(ctx, center, player);
    drawMeter(ctx, {
      ...METER,
      y: center + METER.top,
      fraction: player.joy,
      color: PLAYER_COLORS[seat],
    });
    fillScoreColumn(ctx, center);
    ctx.restore();
  }

  const celebrating = (player) =>
    player.sinceLeap < JOY_WORDS_SECONDS && player.leapHeight === LEAP_HEIGHT.inTheGlow;

  function captionFor(player) {
    if (result !== null || finished(player)) return null;
    if (celebrating(player)) return JOY_WORDS;
    if (canLeapNow(player)) return LEAP_WORDS;
    return player.joy < FULL_JOY ? SHAKE_WORDS : WAIT_WORDS;
  }

  function draw(ctx) {
    players.forEach((player, seat) => {
      drawScene(ctx, laneY(seat), player, seat);
      drawScorePanes(ctx, seat, { count: LEAPS_TO_WIN, lit: player.leaps });
      const words = captionFor(player);
      if (words) drawLaneCaption(ctx, seat, words);
    });
    drawSecondsLeft(ctx, seconds - elapsed, seconds);
  }

  return {
    update,
    draw,
    winner: () => result,
    progress: () => players.reduce((total, player) => total + score(player), 0),
    joys: () => players.map((player) => player.joy),
    leaps: () => players.map((player) => player.leaps),
    glowing,
    takeEvents: events.take,
    longestSeconds: seconds,
  };
}
