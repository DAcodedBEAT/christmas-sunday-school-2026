import { clamp, higherScoreIfAnyoneScored } from "../scoring.js";
import { PALETTE } from "../art/palette.js";
import { drawCast, feetBelow } from "./cast.js";
import {
  PIXEL,
  PLAYER_COLORS,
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
import { BAD, BIG, GOOD, createEventLog } from "./events.js";
import { bothPlayers } from "./inputs.js";
import { drawTwinkles } from "./twinkle.js";

const VERSE_WORDS = ["First verse", "Second verse", "Third verse"];
const VERSE_TEMPOS = [[1], [1.15], [1.25, 1.4, 1.2]];
const VERSE_INTERRUPTION_SPACING = [Infinity, 1, 0.6];
const VERSE_COUNT = VERSE_WORDS.length;
const SECONDS_PER_MINUTE = 60;
const FULL_TURN = 2 * Math.PI;

const CENTER_ZONE = 0.5;
const SIDE_REACH = 0.25;
const FULL_AFTER_SHARE = 1;
const DRAIN_SHARE = 0.5;
const ROUGH_ENERGY = 0.6;
const WAKE_KNOCK = 0.15;
const STIR_KNOCK = 0.12;
const NEEDLESS_HUSH_KNOCK = 0.05;
const AWAKE_SECONDS = 1.5;
const HUSH_WINDOW_SECONDS = 1.5;
const SHORTEST_GAP_SECONDS = HUSH_WINDOW_SECONDS + 0.5;
const GAP_MIN_SHARE = 0.5;
const GAP_SPREAD_SHARE = 1;
const TIE_MARGIN = 0.03;
const ROCK_EASE_PER_SECOND = 12;
const PERFECT_SHARE = 0.6;
const SWEET_DREAMS_EVERY = 5;
const SWEET_DREAMS_BONUS = 0.025;
const SWEET_DREAMS_SECONDS = 1.5;
const COMBO_SHOWN_FROM = 2;
const STABLE_ANIMALS = ["sheep", "ox", "donkey"];

const IN_STEP = "inStep";
const OUT_OF_STEP = "outOfStep";
const BETWEEN = "between";
const NO_TARGET = 0;

const VERSE_LABEL_SECONDS = 2.5;
const ROCK_HINT = { words: "Rock in time", until: 7 };
const HUSH_WORDS = "Hush! Press now";
const SWEET_DREAMS_WORDS = "Sweet dreams!";
const SWELL = { least: 70, perRock: 12, most: 170, offsetY: -30 };
const SWEET_DREAMS_MARK = { offsetY: -105, color: WORD_COLORS.praise };
const MANGER = { x: 360, offsetY: 15, scale: 3, rockReach: 40 };
const ASLEEP_MARK = { sprite: "zzz", offsetX: 170, offsetY: -70, scale: 2 };
const AWAKE_MARK = { words: "!", offsetX: -120, offsetY: -60, color: PALETTE.amber2 };
const TRACK = { left: 640, width: 660, offsetY: 35, height: 50 };
const COMBO_MARK = { x: TRACK.left + TRACK.width / 2, offsetY: 105, color: PALETTE.light };
const TRACK_RESTING = PALETTE.night1;
const TRACK_TARGET = PALETTE.night3;
const GUIDE = { sprite: "swayBob", offsetY: -20, scale: 2, haloRadius: 60 };
const GUIDE_INSET = 40;
const PLAYER_MARKER = { width: 30, height: 70, offsetY: 60 };
const IN_STEP_HALO_RADIUS = 50;
const SLEEP_METER = { offsetY: -100, height: 35 };
const BEST_TICK = { width: 2 * PIXEL, rise: 10, color: PALETTE.light };
const ANIMAL = { x: 1440, offsetY: 25, scale: 2 };
const ALERT = { words: "Hush!", offsetY: -85, color: WORD_COLORS.warning };
const HUSHED_FORMS = { sheep: "sheepGrazing", donkey: "donkeyNodding" };
const ANIMAL_ARRIVES = [
  { kind: "enter", from: "unfold" },
  { kind: "shiver", at: 0.3 },
];
const MANGER_STARS = [
  { x: 250, y: -85 },
  { x: 330, y: -125 },
  { x: 440, y: -95 },
  { x: 500, y: -130 },
];
const HUSHED_MARK = { sprite: "check", offsetY: -75, scale: 2 };

function verseTempo(verse, shareOfVerse) {
  const tempos = VERSE_TEMPOS[verse];
  return tempos[Math.min(Math.floor(shareOfVerse * tempos.length), tempos.length - 1)];
}

function targetSide(phase) {
  const sway = Math.sin(phase);
  return Math.abs(sway) < CENTER_ZONE ? 0 : Math.sign(sway);
}

function heldSide(x) {
  if (Math.abs(x) < SIDE_REACH) return 0;
  return Math.sign(x);
}

function freshSegment() {
  return { target: NO_TARGET, time: 0, inStep: 0 };
}

function trackX(position) {
  const reach = TRACK.width / 2 - GUIDE_INSET;
  return TRACK.left + TRACK.width / 2 + clamp(position, -1, 1) * reach;
}

export function createCradle({
  seconds = 45,
  swaysPerMinute = 30,
  interruptionEvery = 5,
  random = Math.random,
} = {}) {
  const verseSeconds = seconds / VERSE_COUNT;
  const fillPerSecond = 1 / (FULL_AFTER_SHARE * seconds);
  const drainPerSecond = fillPerSecond * DRAIN_SHARE;
  const interruptions = planInterruptions();
  const sleep = [0, 0];
  const best = [0, 0];
  const awakeLeft = [0, 0];
  const steps = [BETWEEN, BETWEEN];
  const reaches = [0, 0];
  const rocking = [0, 0];
  const combos = [0, 0];
  const sweetDreamsLeft = [0, 0];
  const segments = [freshSegment(), freshSegment()];
  let elapsed = 0;
  let secondsInStep = 0;
  let phase = 0;
  let result = null;
  const events = createEventLog();

  function gapSeconds(spacing) {
    return Math.max(spacing * (GAP_MIN_SHARE + random() * GAP_SPREAD_SHARE), SHORTEST_GAP_SECONDS);
  }

  function pickAnimal() {
    return STABLE_ANIMALS[Math.floor(random() * STABLE_ANIMALS.length)];
  }

  function verseInterruptions(verse) {
    const end = (verse + 1) * verseSeconds;
    const spacing = interruptionEvery * VERSE_INTERRUPTION_SPACING[verse];
    const planned = [];
    for (let at = verse * verseSeconds + gapSeconds(spacing); at + HUSH_WINDOW_SECONDS <= end;) {
      planned.push({ at, animal: pickAnimal(), hushed: [false, false], settled: false });
      at += gapSeconds(spacing);
    }
    return planned;
  }

  function planInterruptions() {
    return VERSE_WORDS.flatMap((_, verse) => verseInterruptions(verse));
  }

  function currentVerse() {
    return Math.min(Math.floor(elapsed / verseSeconds), VERSE_COUNT - 1);
  }

  function swaysPerSecond() {
    const verse = currentVerse();
    const shareOfVerse = elapsed / verseSeconds - verse;
    return (swaysPerMinute / SECONDS_PER_MINUTE) * verseTempo(verse, shareOfVerse);
  }

  function judgeStep(x) {
    const target = targetSide(phase);
    if (target === 0) return BETWEEN;
    return heldSide(x) === target ? IN_STEP : OUT_OF_STEP;
  }

  const isAwake = (player) => awakeLeft[player] > 0;

  function wake(player, knock) {
    if (!isAwake(player)) events.push(BAD, player, MANGER.x);
    combos[player] = 0;
    sleep[player] = Math.max(sleep[player] - knock, 0);
    awakeLeft[player] = AWAKE_SECONDS;
  }

  function sleepChange(step) {
    if (step === IN_STEP) return fillPerSecond;
    return step === OUT_OF_STEP ? -drainPerSecond : 0;
  }

  function rock(player, { x, energy }, dt) {
    reaches[player] = x;
    rocking[player] += (x - rocking[player]) * Math.min(1, dt * ROCK_EASE_PER_SECOND);
    awakeLeft[player] = Math.max(awakeLeft[player] - dt, 0);
    if (energy > ROUGH_ENERGY && !isAwake(player)) wake(player, WAKE_KNOCK);
    steps[player] = isAwake(player) ? BETWEEN : judgeStep(x);
    if (steps[player] === IN_STEP) secondsInStep += dt;
    sleep[player] = clamp(sleep[player] + sleepChange(steps[player]) * dt, 0, 1);
    best[player] = Math.max(best[player], sleep[player]);
    trackSegment(player, dt);
  }

  function trackSegment(player, dt) {
    const target = targetSide(phase);
    if (target !== segments[player].target) {
      closeSegment(player);
      segments[player] = { ...freshSegment(), target };
    }
    const segment = segments[player];
    segment.time += dt;
    if (steps[player] === IN_STEP) segment.inStep += dt;
  }

  function closeSegment(player) {
    const { target, time, inStep } = segments[player];
    if (target === NO_TARGET) return;
    if (inStep >= time * PERFECT_SHARE) perfectRock(player);
    else combos[player] = 0;
  }

  function perfectRock(player) {
    combos[player] += 1;
    events.push(GOOD, player, COMBO_MARK.x);
    if (combos[player] % SWEET_DREAMS_EVERY === 0) sweetDreams(player);
  }

  function sweetDreams(player) {
    sleep[player] = clamp(sleep[player] + SWEET_DREAMS_BONUS, 0, 1);
    best[player] = Math.max(best[player], sleep[player]);
    sweetDreamsLeft[player] = SWEET_DREAMS_SECONDS;
    events.push(BIG, player, MANGER.x);
  }

  function activeInterruption() {
    return interruptions.find(({ at }) => elapsed >= at && elapsed < at + HUSH_WINDOW_SECONDS);
  }

  function hush(player) {
    const interruption = activeInterruption();
    if (interruption) {
      if (!interruption.hushed[player]) events.push(GOOD, player, ANIMAL.x);
      interruption.hushed[player] = true;
    } else wake(player, NEEDLESS_HUSH_KNOCK);
  }

  function settle(interruption) {
    interruption.settled = true;
    interruption.hushed.forEach((hushed, player) => hushed || wake(player, STIR_KNOCK));
  }

  function settleInterruptions() {
    interruptions
      .filter(({ at, settled }) => !settled && elapsed >= at + HUSH_WINDOW_SECONDS)
      .forEach(settle);
  }

  function decide() {
    const scores = sleep.map((meter, player) => (meter + best[player]) / 2);
    return higherScoreIfAnyoneScored(scores, TIE_MARGIN);
  }

  function update(givenInputs, dt) {
    const inputs = bothPlayers(givenInputs);
    if (result !== null) return;
    const verseBefore = currentVerse();
    elapsed += dt;
    if (currentVerse() !== verseBefore) events.push(BIG);
    phase += dt * swaysPerSecond() * FULL_TURN;
    inputs.forEach((input, player) => rock(player, input, dt));
    inputs.forEach(({ swing }, player) => swing && hush(player));
    sweetDreamsLeft.forEach((left, player) => {
      sweetDreamsLeft[player] = Math.max(left - dt, 0);
    });
    settleInterruptions();
    if (elapsed >= seconds) result = decide();
  }

  function headingWords() {
    const verse = currentVerse();
    if (elapsed - verse * verseSeconds < VERSE_LABEL_SECONDS) return VERSE_WORDS[verse];
    if (activeInterruption() === interruptions[0]) return HUSH_WORDS;
    return elapsed < ROCK_HINT.until ? ROCK_HINT.words : null;
  }

  function drawVerseHeading(ctx) {
    const words = result === null ? headingWords() : null;
    if (words) drawHeading(ctx, words);
  }

  function drawSwell(ctx, player, x, y) {
    if (combos[player] < COMBO_SHOWN_FROM || isAwake(player)) return;
    const radius = Math.min(SWELL.least + combos[player] * SWELL.perRock, SWELL.most);
    drawHalo(ctx, x, y + SWELL.offsetY, radius);
  }

  function drawCombo(ctx, player, y) {
    if (result !== null) return;
    if (sweetDreamsLeft[player] > 0) {
      drawText(
        ctx,
        SWEET_DREAMS_WORDS,
        MANGER.x,
        y + SWEET_DREAMS_MARK.offsetY,
        SWEET_DREAMS_MARK.color,
      );
    }
    if (combos[player] >= COMBO_SHOWN_FROM) {
      drawText(
        ctx,
        `Perfect rocks x${combos[player]}`,
        COMBO_MARK.x,
        y + COMBO_MARK.offsetY,
        COMBO_MARK.color,
      );
    }
  }

  function drawManger(ctx, player, y) {
    const x = MANGER.x + rocking[player] * MANGER.rockReach;
    const stirring = isAwake(player) && result === null;
    drawTwinkles(
      ctx,
      MANGER_STARS.map((star) => ({ x: star.x, y: y + star.y })),
      elapsed + player,
    );
    drawSwell(ctx, player, x, y);
    drawSprite(ctx, stirring ? "mangerStirring" : "manger", x, y + MANGER.offsetY, MANGER.scale);
    if (stirring) {
      drawText(
        ctx,
        AWAKE_MARK.words,
        x + AWAKE_MARK.offsetX,
        y + AWAKE_MARK.offsetY,
        AWAKE_MARK.color,
      );
    } else if (steps[player] === IN_STEP) {
      drawSprite(
        ctx,
        ASLEEP_MARK.sprite,
        x + ASLEEP_MARK.offsetX,
        y + ASLEEP_MARK.offsetY,
        ASLEEP_MARK.scale,
      );
    }
  }

  function drawTrackHalf(ctx, side, top) {
    const lit = result === null && targetSide(phase) === side;
    const half = TRACK.width / 2;
    const left = side < 0 ? TRACK.left : TRACK.left + half;
    ctx.fillStyle = lit ? TRACK_TARGET : TRACK_RESTING;
    ctx.fillRect(snap(left), snap(top), snap(half), TRACK.height);
  }

  function drawTrack(ctx, player, y) {
    const top = y + TRACK.offsetY;
    fillPanel(ctx, {
      x: TRACK.left,
      y: top,
      width: TRACK.width,
      height: TRACK.height,
      color: TRACK_RESTING,
    });
    drawTrackHalf(ctx, -1, top);
    drawTrackHalf(ctx, 1, top);
    if (steps[player] === IN_STEP && result === null) {
      drawHalo(ctx, trackX(reaches[player]), y + PLAYER_MARKER.offsetY, IN_STEP_HALO_RADIUS);
    }
    const markerX = trackX(reaches[player]) - PLAYER_MARKER.width / 2;
    const markerY = y + PLAYER_MARKER.offsetY - PLAYER_MARKER.height / 2;
    fillPanel(ctx, {
      x: markerX,
      y: markerY,
      width: PLAYER_MARKER.width,
      height: PLAYER_MARKER.height,
      color: PLAYER_COLORS[player],
    });
  }

  function drawGuide(ctx, y) {
    const x = trackX(Math.sin(phase));
    drawHalo(ctx, x, y + GUIDE.offsetY, GUIDE.haloRadius);
    drawSprite(ctx, GUIDE.sprite, x, y + GUIDE.offsetY, GUIDE.scale);
  }

  function drawSleepMeter(ctx, player, y) {
    const top = y + SLEEP_METER.offsetY;
    drawMeter(ctx, {
      x: TRACK.left,
      y: top,
      width: TRACK.width,
      height: SLEEP_METER.height,
      fraction: sleep[player],
      color: PLAYER_COLORS[player],
    });
    ctx.fillStyle = BEST_TICK.color;
    const tickX = snap(TRACK.left + TRACK.width * best[player]);
    ctx.fillRect(
      tickX - BEST_TICK.width / 2,
      snap(top) - BEST_TICK.rise,
      BEST_TICK.width,
      SLEEP_METER.height + 2 * BEST_TICK.rise,
    );
  }

  function animalActor(interruption, player, y) {
    const hushed = interruption.hushed[player];
    const sprite = hushed
      ? (HUSHED_FORMS[interruption.animal] ?? interruption.animal)
      : interruption.animal;
    return {
      sprite,
      x: ANIMAL.x,
      feet: feetBelow(sprite, y + ANIMAL.offsetY, ANIMAL.scale),
      scale: ANIMAL.scale,
      motions: hushed ? [] : ANIMAL_ARRIVES,
    };
  }

  function drawAnimal(ctx, player, y) {
    const interruption = activeInterruption();
    if (!interruption || result !== null) return;
    drawCast(ctx, animalActor(interruption, player, y), elapsed - interruption.at);
    if (interruption.hushed[player]) {
      drawSprite(ctx, HUSHED_MARK.sprite, ANIMAL.x, y + HUSHED_MARK.offsetY, HUSHED_MARK.scale);
    } else {
      drawText(ctx, ALERT.words, ANIMAL.x, y + ALERT.offsetY, ALERT.color);
    }
  }

  function draw(ctx) {
    drawVerseHeading(ctx);
    [0, 1].forEach((player) => {
      const y = laneY(player);
      drawManger(ctx, player, y);
      drawCombo(ctx, player, y);
      drawSleepMeter(ctx, player, y);
      drawTrack(ctx, player, y);
      drawGuide(ctx, y);
      drawAnimal(ctx, player, y);
    });
    drawSecondsLeft(ctx, seconds - elapsed, seconds);
  }

  return {
    update,
    draw,
    winner: () => result,
    progress: () => secondsInStep,
    sway: () => Math.sin(phase),
    combo: (player) => combos[player],
    takeEvents: events.take,
    longestSeconds: seconds,
  };
}
