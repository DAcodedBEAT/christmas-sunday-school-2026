import { spritePixels } from "./pixels.js";

export const TIMINGS = {
  breath: 0.5,
  swayStep: 0.6,
  hopAir: 0.4,
  squashFrame: 0.08,
  nod: 0.8,
  flipFrame: 0.07,
  enterFrame: 0.08,
  walkStep: 0.4,
  shiverStep: 0.08,
  shiver: 0.5,
  blink: 0.25,
};

export const NARROWING_STEPS = [1, 0.5, 0.25, 0];

const FLIP_WIDTHS = [1, 0.5, 0.25, 0, 0.25, 0.5, 1];
const FLIP_TURNED_FROM = 3;
const UNFOLD_WIDTHS = [0, 0.25, 0.5, 1];
const STRETCHED_SHARE_OF_HOP = 0.25;
const SQUASHED = { squash: 1 };
const SHADOW_DOTS_BY_HEIGHT = [8, 6, 4, 2];
const SHADOW_LIFT_PER_STEP = 2;
const SHADOW_NARROWEST_HALF_WIDTH = 1;
const DEFAULT_CLOCK = "seconds";

const REST = {
  dx: 0,
  dy: 0,
  lift: 0,
  squash: 0,
  lean: 0,
  narrow: 1,
  reveal: 1,
  mirrored: false,
  hidden: false,
  sprite: null,
};

const DEFAULTS = {
  bob: { every: TIMINGS.breath, rise: 1 },
  breathe: { every: TIMINGS.breath, rise: 1 },
  sway: { every: TIMINGS.swayStep, reach: 2 },
  hop: {
    seconds: TIMINGS.hopAir,
    height: 6,
    windUp: TIMINGS.squashFrame,
    settle: TIMINGS.squashFrame,
  },
  nod: { seconds: TIMINGS.nod, sprite: null, dip: 1 },
  flip: { frameSeconds: TIMINGS.flipFrame, into: null, mirrors: true },
  enter: { from: "left", distance: 8, frames: 3, frameSeconds: TIMINGS.enterFrame },
  walk: { stepSeconds: TIMINGS.walkStep, stride: 1, direction: 1, steps: Infinity },
  shiver: { seconds: TIMINGS.shiver, every: TIMINGS.shiverStep, reach: 1 },
  glimpse: { seconds: 1, blink: TIMINGS.blink },
  become: { seconds: Infinity, sprite: null, dx: 0, dy: 0 },
  rest: { seconds: 0 },
  loop: { motions: [] },
};

const DURATIONS = {
  hop: ({ seconds, settle }) => seconds + settle,
  nod: ({ seconds }) => seconds,
  flip: ({ frameSeconds }) => frameSeconds * (FLIP_WIDTHS.length - 1),
  enter: ({ frames, frameSeconds }) => frames * frameSeconds,
  walk: ({ steps, stepSeconds }) => steps * stepSeconds,
  shiver: ({ seconds }) => seconds,
  glimpse: ({ seconds, blink }) => seconds + 2 * blink,
  rest: ({ seconds }) => seconds,
};

function alternates(elapsed, every) {
  return Number.isFinite(elapsed) && Math.floor(elapsed / every) % 2 === 1;
}

function during(elapsed, seconds) {
  return elapsed >= 0 && (elapsed < seconds || seconds === Infinity);
}

function frameAt(elapsed, frameSeconds, lastFrame) {
  return Math.min(Math.floor(elapsed / frameSeconds), lastFrame);
}

function bob({ every, rise }, elapsed) {
  return { dy: alternates(elapsed, every) ? -rise : 0 };
}

function breathe({ every, rise }, elapsed) {
  return { squash: alternates(elapsed, every) ? -rise : 0 };
}

function swayLeans(reach) {
  const out = Array.from({ length: reach }, (_, step) => step + 1);
  const there = [0, ...out, ...out.toReversed().slice(1)];
  return [...there, ...there.map((lean) => 0 - lean)];
}

function sway({ every, reach }, elapsed) {
  if (elapsed < 0 || !Number.isFinite(elapsed)) return {};
  const leans = swayLeans(reach);
  return { lean: leans[Math.floor(elapsed / every) % leans.length] };
}

function airborne(share, height) {
  return {
    lift: Math.round(4 * share * (1 - share) * height),
    squash: share < STRETCHED_SHARE_OF_HOP ? -1 : 0,
  };
}

function hop({ seconds, height, windUp, settle }, elapsed) {
  if (elapsed < 0) return {};
  if (elapsed < windUp) return SQUASHED;
  if (elapsed < seconds) return airborne((elapsed - windUp) / (seconds - windUp), height);
  return elapsed < seconds + settle ? SQUASHED : {};
}

function nod({ seconds, sprite, dip }, elapsed) {
  if (!during(elapsed, seconds)) return {};
  return sprite ? { sprite } : { squash: dip };
}

function flip({ frameSeconds, into, mirrors }, elapsed) {
  if (elapsed < 0) return {};
  const frame = frameAt(elapsed, frameSeconds, FLIP_WIDTHS.length - 1);
  const turned = frame >= FLIP_TURNED_FROM;
  return { narrow: FLIP_WIDTHS[frame], mirrored: turned && mirrors, sprite: turned ? into : null };
}

const ENTRANCES = {
  left: (share, distance) => ({ dx: -Math.round(distance * (1 - share)) }),
  right: (share, distance) => ({ dx: Math.round(distance * (1 - share)) }),
  top: (share, distance) => ({ dy: -Math.round(distance * (1 - share)) }),
  ground: (share) => ({ reveal: share }),
  unfold: (share) => ({ narrow: UNFOLD_WIDTHS[Math.round(share * (UNFOLD_WIDTHS.length - 1))] }),
};

function enter({ from, distance, frames, frameSeconds }, elapsed) {
  if (elapsed < 0) return { hidden: true };
  return ENTRANCES[from](frameAt(elapsed, frameSeconds, frames) / frames, distance);
}

function walk({ stepSeconds, stride, direction, steps }, elapsed) {
  const halfSteps = Math.max(0, frameAt(elapsed, stepSeconds / 2, 2 * steps));
  const footUp = elapsed >= 0 && halfSteps < 2 * steps && halfSteps % 2 === 0;
  const strides = Number.isFinite(steps) ? Math.ceil(halfSteps / 2) - steps : Number(footUp);
  return { dx: direction * stride * strides, lift: Number(footUp) };
}

function shiver({ seconds, every, reach }, elapsed) {
  if (!during(elapsed, seconds)) return {};
  return { dx: alternates(elapsed, every) ? -reach : reach };
}

function glimpse({ seconds, blink }, elapsed) {
  const shown = during(elapsed, seconds) || during(elapsed - seconds - blink, blink);
  return { hidden: !shown };
}

function become({ seconds, sprite, dx, dy }, elapsed) {
  return during(elapsed, seconds) ? { sprite, dx, dy } : {};
}

function rest() {
  return {};
}

function loop({ every, motions }, elapsed) {
  if (elapsed < 0 || !Number.isFinite(elapsed)) return {};
  return combined(motions, () => elapsed % every);
}

const MOTIONS = {
  bob,
  breathe,
  sway,
  hop,
  nod,
  flip,
  enter,
  walk,
  shiver,
  glimpse,
  become,
  rest,
  loop,
};

function withDefaults(motion) {
  return { at: 0, clock: DEFAULT_CLOCK, ...DEFAULTS[motion.kind], ...motion };
}

function merged(pose, part) {
  const change = { ...REST, ...part };
  return {
    dx: pose.dx + change.dx,
    dy: pose.dy + change.dy,
    lift: pose.lift + change.lift,
    squash: pose.squash + change.squash,
    lean: pose.lean + change.lean,
    narrow: Math.min(pose.narrow, change.narrow),
    reveal: Math.min(pose.reveal, change.reveal),
    mirrored: pose.mirrored !== change.mirrored,
    hidden: pose.hidden || change.hidden,
    sprite: change.sprite ?? pose.sprite,
  };
}

function combined(motions, readClock) {
  return motions
    .map(withDefaults)
    .map((motion) => MOTIONS[motion.kind](motion, readClock(motion.clock) - motion.at))
    .reduce(merged, REST);
}

function clockReader(time, calmMotion) {
  if (calmMotion) return () => Infinity;
  return typeof time === "number" ? () => time : (clock) => time[clock];
}

function shadowUnder(actor, { x, lift, narrow }) {
  const tallest = SHADOW_DOTS_BY_HEIGHT.length - 1;
  const step = Math.min(Math.floor(lift / SHADOW_LIFT_PER_STEP), tallest);
  const restingHalfWidth = Math.floor(spritePixels(actor.sprite).width / 2);
  const halfWidth = Math.round(restingHalfWidth * narrow) - step;
  return {
    x,
    y: actor.y,
    halfWidth: Math.max(halfWidth, SHADOW_NARROWEST_HALF_WIDTH),
    dots: SHADOW_DOTS_BY_HEIGHT[step],
  };
}

function rowsShown(sprite, reveal) {
  return reveal < 1 ? Math.max(1, Math.round(spritePixels(sprite).height * reveal)) : null;
}

export function poseAt(actor, time = 0, { calmMotion = false } = {}) {
  const { scale = 1, facing = 1, hop: height = 0, squash = 0, motions = [] } = actor;
  const part = combined(motions, clockReader(time, calmMotion));
  const sprite = part.sprite ?? actor.sprite;
  const lift = height + part.lift;
  const x = actor.x + part.dx * scale;
  return {
    sprite,
    x,
    y: actor.y + (part.dy - lift) * scale,
    scaleX: scale * part.narrow,
    scaleY: scale,
    flipped: facing < 0 !== part.mirrored,
    squash: squash + part.squash,
    lean: part.lean,
    rows: rowsShown(sprite, part.reveal) ?? actor.rows ?? null,
    hidden: part.hidden,
    shadow: actor.shadow ? shadowUnder(actor, { x, lift, narrow: part.narrow }) : null,
  };
}

export function durationOf(motion) {
  const complete = withDefaults(motion);
  return DURATIONS[complete.kind]?.(complete) ?? 0;
}

export function endOf(motion) {
  return withDefaults(motion).at + durationOf(motion);
}

export function inSequence(motions, startAt = 0) {
  let at = startAt;
  return motions.map((motion) => {
    const timed = { ...motion, at };
    at += durationOf(motion);
    return timed;
  });
}

export function looping(motions, { every, at = 0 } = {}) {
  const timed = inSequence(motions);
  return { kind: "loop", at, every: every ?? endOf(timed.at(-1)), motions: timed };
}
