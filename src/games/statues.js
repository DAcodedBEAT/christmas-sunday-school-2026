import { PALETTE } from "../art/palette.js";
import { drawHillRange } from "../scenery.js";
import { NONE } from "../scoring.js";
import { PIXEL, STAGE, drawMeter, drawStandingSprite, drawText, snap } from "../stage.js";
import {
  DARK,
  LIGHT,
  WARNING,
  WARNING_SECONDS,
  nightSchedule,
  phaseIndexAt,
} from "./statues-schedule.js";

const ROUND_SECONDS = 55;
const OVER = "over";
const HORIZON = 600;
const SKY_PANES = 8;
const FRAME_WIDTH = 24;
const WORD_SCALE = 2;
const WORD_Y = 330;
const WORD_LINE_SPACING = 180;
const BETHLEHEM = { x: 1360, feet: HORIZON + 60, scale: 3 };
const TIMER = { x: 200, y: 740, width: 1200, height: 15 };
const STARS = [
  [150, 120],
  [380, 210],
  [560, 90],
  [820, 170],
  [1040, 80],
  [1230, 220],
  [1450, 130],
  [290, 450],
  [1330, 470],
];
const NIGHT_LOOK = {
  sky: [PALETTE.night1, PALETTE.night2],
  land: PALETTE.green1,
  stars: true,
  words: ["Tiptoe..."],
  wordColor: PALETTE.light,
  timerColor: PALETTE.light,
};
const WARNING_SKIES = [
  [PALETTE.night2, PALETTE.night3],
  [PALETTE.night3, PALETTE.night4],
  [PALETTE.night4, PALETTE.light],
];
const LIGHT_LOOK = {
  sky: [PALETTE.light, PALETTE.white],
  land: PALETTE.green2,
  stars: false,
  words: ["FREEZE!"],
  wordColor: PALETTE.ruby,
  timerColor: PALETTE.night2,
  frame: PALETTE.ruby,
};
const OVER_LOOK = {
  sky: [PALETTE.sand, PALETTE.light],
  land: PALETTE.green2,
  stars: false,
  words: ["Well done,", "shepherds!"],
  wordColor: PALETTE.night1,
  timerColor: PALETTE.night2,
};

function warningLook(secondsIntoWarning) {
  const steps = WARNING_SKIES.length;
  const shownStep = Math.min(Math.floor((secondsIntoWarning / WARNING_SECONDS) * steps), steps - 1);
  return {
    ...NIGHT_LOOK,
    sky: WARNING_SKIES[shownStep],
    stars: shownStep === 0,
    words: ["Freeze soon..."],
    wordColor: PALETTE.gold,
  };
}

const LOOKS = {
  [DARK]: () => NIGHT_LOOK,
  [WARNING]: warningLook,
  [LIGHT]: () => LIGHT_LOOK,
  [OVER]: () => OVER_LOOK,
};

function drawSky(ctx, colors) {
  const width = STAGE.width / SKY_PANES;
  for (let pane = 0; pane < SKY_PANES; pane += 1) {
    ctx.fillStyle = colors[pane % colors.length];
    ctx.fillRect(snap(pane * width), 0, snap(width), HORIZON);
    ctx.fillStyle = PALETTE.lead;
    ctx.fillRect(snap(pane * width), 0, PIXEL, HORIZON);
  }
}

function drawStars(ctx) {
  ctx.fillStyle = PALETTE.light;
  STARS.forEach(([x, y]) => {
    ctx.fillRect(x - PIXEL, y, 3 * PIXEL, PIXEL);
    ctx.fillRect(x, y - PIXEL, PIXEL, 3 * PIXEL);
  });
}

function drawFrame(ctx, color) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, STAGE.width, FRAME_WIDTH);
  ctx.fillRect(0, STAGE.height - FRAME_WIDTH, STAGE.width, FRAME_WIDTH);
  ctx.fillRect(0, 0, FRAME_WIDTH, STAGE.height);
  ctx.fillRect(STAGE.width - FRAME_WIDTH, 0, FRAME_WIDTH, STAGE.height);
}

function drawLand(ctx, color) {
  ctx.fillStyle = PALETTE.lead;
  ctx.fillRect(0, HORIZON - PIXEL, STAGE.width, PIXEL);
  ctx.fillStyle = color;
  ctx.fillRect(0, HORIZON, STAGE.width, STAGE.height - HORIZON);
  drawHillRange(ctx, { base: HORIZON, shift: 0, color });
}

function drawBigWords(ctx, words, color) {
  const firstY = WORD_Y - ((words.length - 1) * WORD_LINE_SPACING) / 2;
  words.forEach((line, index) => {
    ctx.save();
    ctx.translate(STAGE.width / 2, firstY + index * WORD_LINE_SPACING);
    ctx.scale(WORD_SCALE, WORD_SCALE);
    drawText(ctx, line, 0, 0, color);
    ctx.restore();
  });
}

export function createStatues({
  seconds = ROUND_SECONDS,
  random = Math.random,
  onLight = () => {},
} = {}) {
  const schedule = nightSchedule({ seconds, random });
  let elapsed = 0;
  let phaseIndex = 0;
  let over = false;

  function update(inputs, dt) {
    if (over) return;
    elapsed += dt;
    const nowIndex = phaseIndexAt(schedule, elapsed);
    if (nowIndex !== phaseIndex && schedule[nowIndex].kind === LIGHT) onLight();
    phaseIndex = nowIndex;
    over = elapsed >= seconds;
  }

  function currentLook() {
    if (over) return LOOKS[OVER]();
    const phase = schedule[phaseIndex];
    return LOOKS[phase.kind](elapsed - phase.from);
  }

  function drawTimer(ctx, color) {
    const fraction = Math.max(0, 1 - elapsed / seconds);
    drawMeter(ctx, { ...TIMER, fraction, color });
  }

  function draw(ctx) {
    const look = currentLook();
    drawSky(ctx, look.sky);
    if (look.stars) drawStars(ctx);
    drawLand(ctx, look.land);
    drawStandingSprite(ctx, "town", BETHLEHEM);
    drawBigWords(ctx, look.words, look.wordColor);
    if (look.frame) drawFrame(ctx, look.frame);
    if (!over) drawTimer(ctx, look.timerColor);
  }

  return {
    update,
    draw,
    winner: () => (over ? NONE : null),
    longestSeconds: seconds,
  };
}
