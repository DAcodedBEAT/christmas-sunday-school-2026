import assert from "node:assert/strict";
import { test } from "node:test";
import {
  NARROWING_STEPS,
  TIMINGS,
  durationOf,
  inSequence,
  looping,
  poseAt,
} from "../src/art/actor.js";
import { posedPixels, shadowPixels } from "../src/art/actor-pixels.js";
import { PALETTE } from "../src/art/palette.js";
import { spritePixels } from "../src/art/pixels.js";

const SWEEP_STEP_SECONDS = 0.01;
const SWEEP_SECONDS = 6;
const JUST_AFTER = 0.001;
const SWEEP = Array.from(
  { length: SWEEP_SECONDS / SWEEP_STEP_SECONDS + 100 },
  (_, step) => (step - 50) * SWEEP_STEP_SECONDS,
);
const MOTIONS = {
  bob: { kind: "bob" },
  breathe: { kind: "breathe" },
  sway: { kind: "sway" },
  hop: { kind: "hop", at: 1 },
  nod: { kind: "nod", at: 1 },
  nodWithHeadDown: { kind: "nod", at: 1, sprite: "sheepGrazing" },
  flip: { kind: "flip", at: 1 },
  slideIn: { kind: "enter", from: "right", at: 1, distance: 13, frames: 5 },
  dropIn: { kind: "enter", from: "top", at: 1 },
  popUp: { kind: "enter", from: "ground", at: 1 },
  unfold: { kind: "enter", from: "unfold", at: 1 },
  walk: { kind: "walk" },
  walkIn: { kind: "walk", at: 1, steps: 4, stride: 2 },
  shiver: { kind: "shiver", at: 1 },
  glimpse: { kind: "glimpse", at: 1 },
  become: { kind: "become", at: 1, sprite: "sheepGrazing", dy: 2 },
  loop: looping([{ kind: "hop" }, { kind: "rest", seconds: 1 }, { kind: "shiver" }], { at: 0.5 }),
};

function actorDoing(...motions) {
  return { sprite: "sheep", x: 40, y: 90, scale: 2, shadow: true, motions };
}

const REST_POSE = poseAt(actorDoing());
const sweepOf = (motion) => SWEEP.map((seconds) => poseAt(actorDoing(motion), seconds));
const liftOf = (pose) => REST_POSE.y - pose.y;

test("an actor with no motion rests where it was put, feet down, facing as drawn", () => {
  assert.deepEqual(REST_POSE, {
    sprite: "sheep",
    x: 40,
    y: 90,
    scaleX: 2,
    scaleY: 2,
    flipped: false,
    squash: 0,
    lean: 0,
    rows: null,
    hidden: false,
    shadow: { x: 40, y: 90, halfWidth: 8, dots: 8 },
  });
  assert.equal(poseAt({ sprite: "sheep", x: 1, y: 2, facing: -1 }).flipped, true);
  assert.equal(poseAt({ sprite: "sheep", x: 1, y: 2 }).shadow, null);
});

test("every motion keeps whole pixels, whole scales and the defined narrowing steps", () => {
  Object.entries(MOTIONS).forEach(([name, motion]) =>
    sweepOf(motion).forEach((pose) => {
      ["x", "y", "scaleY", "squash", "lean"].forEach((field) =>
        assert.ok(Number.isInteger(pose[field]), `${name} ${field} ${pose[field]}`),
      );
      assert.ok(pose.rows === null || Number.isInteger(pose.rows), name);
      assert.ok(NARROWING_STEPS.includes(pose.scaleX / pose.scaleY), name);
      assert.ok(Number.isInteger(pose.shadow.halfWidth) && pose.shadow.halfWidth >= 1, name);
    }),
  );
});

test("with reduced motion every actor holds its rest pose", () => {
  ["bob", "breathe", "sway", "hop", "nod", "walk", "walkIn", "shiver", "loop"].forEach((name) =>
    [-1, 0, 1.03, 1.2, 3, 100].forEach((seconds) =>
      assert.deepEqual(
        poseAt(actorDoing(MOTIONS[name]), seconds, { calmMotion: true }),
        REST_POSE,
        name,
      ),
    ),
  );
  ["slideIn", "dropIn", "popUp", "unfold"].forEach((name) =>
    assert.deepEqual(poseAt(actorDoing(MOTIONS[name]), 0, { calmMotion: true }), REST_POSE, name),
  );
});

test("with reduced motion a one-off change shows its end and never its middle", () => {
  const calm = (name) => poseAt(actorDoing(MOTIONS[name]), 1.1, { calmMotion: true });
  assert.deepEqual(calm("flip"), { ...REST_POSE, flipped: true });
  assert.equal(calm("become").sprite, "sheepGrazing");
  assert.equal(calm("glimpse").hidden, true);
});

test("the idle bob rises one pixel every half second and the breath stretches one row", () => {
  const bobbing = (seconds) => liftOf(poseAt(actorDoing(MOTIONS.bob), seconds));
  assert.deepEqual([0.1, 0.6, 1.1, 1.6].map(bobbing), [0, 2, 0, 2]);
  assert.equal(poseAt({ sprite: "sheep", x: 0, y: 9, motions: [MOTIONS.bob] }, 0.6).y, 8);
  const breathing = sweepOf(MOTIONS.breathe);
  assert.deepEqual([...new Set(breathing.map((pose) => pose.squash))].sort(), [-1, 0]);
  assert.ok(breathing.every((pose) => pose.y === REST_POSE.y));
});

test("the sway leans two pixels each way in single steps with the feet planted", () => {
  const leans = sweepOf(MOTIONS.sway).map((pose) => pose.lean);
  assert.equal(Math.max(...leans), 2);
  assert.equal(Math.min(...leans), -2);
  leans.slice(1).forEach((lean, index) => assert.ok(Math.abs(lean - leans[index]) <= 1));
  assert.ok(sweepOf(MOTIONS.sway).every((pose) => pose.x === 40 && pose.y === 90));
});

test("a hop squashes on take-off, rises and falls, squashes on landing and ends on the ground", () => {
  const poses = sweepOf(MOTIONS.hop);
  const lifts = poses.map(liftOf);
  const peak = lifts.indexOf(Math.max(...lifts));
  assert.equal(Math.max(...lifts), 12);
  assert.ok(lifts.every((lift) => lift >= 0));
  assert.deepEqual(
    lifts.slice(0, peak + 1),
    lifts.slice(0, peak + 1).toSorted((a, b) => a - b),
  );
  assert.deepEqual(
    lifts.slice(peak),
    lifts.slice(peak).toSorted((a, b) => b - a),
  );
  const takeOff = poseAt(actorDoing(MOTIONS.hop), 1.01);
  const landing = poseAt(actorDoing(MOTIONS.hop), 1 + TIMINGS.hopAir + 0.01);
  [takeOff, landing].forEach((pose) => assert.deepEqual([liftOf(pose), pose.squash], [0, 1]));
  assert.deepEqual(
    poseAt(actorDoing(MOTIONS.hop), 1 + durationOf(MOTIONS.hop) + JUST_AFTER),
    REST_POSE,
  );
  assert.deepEqual(poses.at(-1), REST_POSE);
  assert.deepEqual(poses[0], REST_POSE);
});

test("the ground shadow stays put, and shrinks and fades in steps as the actor rises", () => {
  const poses = sweepOf({ ...MOTIONS.hop, height: 9 });
  const byLift = poses.toSorted((a, b) => liftOf(a) - liftOf(b));
  byLift.slice(1).forEach(({ shadow }, index) => {
    assert.ok(shadow.halfWidth <= byLift[index].shadow.halfWidth);
    assert.ok(shadow.dots <= byLift[index].shadow.dots);
    assert.deepEqual([shadow.x, shadow.y], [40, 90]);
  });
  assert.ok(byLift.at(-1).shadow.halfWidth < REST_POSE.shadow.halfWidth);
  assert.ok(byLift.at(-1).shadow.dots < REST_POSE.shadow.dots);
  const carried = poseAt({ ...actorDoing(), hop: 5 });
  assert.equal(liftOf(carried), 10);
  assert.ok(carried.shadow.dots < REST_POSE.shadow.dots);
});

test("a nod dips one pixel, or shows the head-down drawing when the sprite has one", () => {
  assert.equal(poseAt(actorDoing(MOTIONS.nod), 1.2).squash, 1);
  assert.equal(poseAt(actorDoing(MOTIONS.nodWithHeadDown), 1.2).sprite, "sheepGrazing");
  [MOTIONS.nod, MOTIONS.nodWithHeadDown].forEach((motion) =>
    assert.deepEqual(poseAt(actorDoing(motion), 1 + durationOf(motion) + JUST_AFTER), REST_POSE),
  );
});

test("a card-turn narrows to nothing and widens again mirrored, the same both ways", () => {
  const frame = (index) => poseAt(actorDoing(MOTIONS.flip), 1 + (index + 0.5) * TIMINGS.flipFrame);
  const widths = [0, 1, 2, 3, 4, 5, 6].map((index) => frame(index).scaleX / 2);
  assert.deepEqual(widths, [1, 0.5, 0.25, 0, 0.25, 0.5, 1]);
  assert.deepEqual(widths, widths.toReversed());
  assert.deepEqual(
    [0, 1, 2, 4, 5, 6].map((index) => frame(index).flipped),
    [false, false, false, true, true, true],
  );
  assert.deepEqual(poseAt(actorDoing(MOTIONS.flip), 60), { ...REST_POSE, flipped: true });
  const lifting = { kind: "flip", into: "sheepGrazing", mirrors: false };
  assert.deepEqual(poseAt(actorDoing(lifting), 60), { ...REST_POSE, sprite: "sheepGrazing" });
  assert.equal(poseAt(actorDoing(lifting), 0).sprite, "sheep");
});

test("every entrance starts out of sight or away and ends exactly at the target", () => {
  ["slideIn", "dropIn", "popUp", "unfold"].forEach((name) => {
    const poses = sweepOf(MOTIONS[name]);
    assert.equal(poses[0].hidden, true, name);
    assert.notDeepEqual(poseAt(actorDoing(MOTIONS[name]), 1), REST_POSE, name);
    assert.deepEqual(
      poseAt(actorDoing(MOTIONS[name]), 1 + durationOf(MOTIONS[name]) + JUST_AFTER),
      REST_POSE,
    );
    assert.deepEqual(poses.at(-1), REST_POSE, name);
  });
  const sliding = sweepOf(MOTIONS.slideIn).filter((pose) => !pose.hidden);
  assert.equal(sliding[0].x, 40 + 13 * 2);
  assert.deepEqual(
    sliding,
    sliding.toSorted((a, b) => b.x - a.x),
  );
  const rising = sweepOf(MOTIONS.popUp).filter((pose) => !pose.hidden && pose.rows !== null);
  assert.deepEqual(
    rising,
    rising.toSorted((a, b) => a.rows - b.rows),
  );
  assert.ok(rising[0].rows >= 1 && rising.at(-1).rows < spritePixels("sheep").height);
});

test("a walk lifts a foot each step, shifts one pixel forward and arrives at the target", () => {
  const strolling = sweepOf(MOTIONS.walk).filter((_, index) => SWEEP[index] >= 0);
  assert.deepEqual([...new Set(strolling.map(liftOf))].sort(), [0, 2]);
  assert.deepEqual([...new Set(strolling.map((pose) => pose.x))].sort(), [40, 42]);
  const arriving = sweepOf(MOTIONS.walkIn);
  assert.equal(arriving[0].x, 40 - 4 * 2 * 2);
  assert.deepEqual(
    arriving,
    arriving.toSorted((a, b) => a.x - b.x),
  );
  assert.deepEqual(arriving.at(-1), REST_POSE);
  assert.deepEqual(
    poseAt(actorDoing(MOTIONS.walkIn), 1 + durationOf(MOTIONS.walkIn) + JUST_AFTER),
    REST_POSE,
  );
});

test("a shiver jitters one pixel each way and then stops", () => {
  const offsets = sweepOf(MOTIONS.shiver).map((pose) => pose.x - 40);
  assert.deepEqual([...new Set(offsets)].sort(), [-2, 0, 2]);
  assert.deepEqual(
    poseAt(actorDoing(MOTIONS.shiver), 1 + durationOf(MOTIONS.shiver) + JUST_AFTER),
    REST_POSE,
  );
});

test("motions run in sequence one after another, and a loop repeats them", () => {
  const [first, second, third] = inSequence(
    [MOTIONS.hop, { kind: "rest", seconds: 1 }, MOTIONS.nod],
    2,
  );
  assert.equal(first.at, 2);
  assert.equal(second.at, 2 + durationOf(MOTIONS.hop));
  assert.equal(third.at, second.at + 1);
  const every = MOTIONS.loop.every;
  assert.equal(every, durationOf({ kind: "hop" }) + 1 + durationOf({ kind: "shiver" }));
  [0.7, 1.2, 2.2].forEach((seconds) =>
    assert.deepEqual(
      poseAt(actorDoing(MOTIONS.loop), seconds),
      poseAt(actorDoing(MOTIONS.loop), seconds + 3 * every),
    ),
  );
  assert.deepEqual(poseAt(actorDoing(MOTIONS.loop), 0.4), REST_POSE);
});

test("motions can follow different named clocks", () => {
  const actor = actorDoing({ kind: "hop", clock: "sinceJump" }, { kind: "walk", clock: "strides" });
  const pose = poseAt(actor, { sinceJump: 0.2, strides: 0.25 });
  assert.ok(liftOf(pose) > 0);
  assert.equal(pose.x, 40);
  assert.deepEqual(poseAt(actor, { sinceJump: 9, strides: 0.25 }), REST_POSE);
});

test("a narrowed sprite drops whole columns, and a flipped one is the mirror image", () => {
  const full = spritePixels("joseph");
  const pose = { ...REST_POSE, sprite: "joseph" };
  assert.deepEqual(posedPixels(pose), full);
  const mirrored = posedPixels({ ...pose, flipped: true });
  assert.deepEqual(
    mirrored.cells.slice(full.width, 2 * full.width).toReversed(),
    full.cells.slice(full.width, 2 * full.width),
  );
  [0.5, 0.25].forEach((share) => {
    const narrow = posedPixels({ ...pose, scaleX: 2 * share });
    assert.equal(narrow.width, Math.round(full.width * share));
    assert.equal(narrow.height, full.height);
    assert.ok(narrow.cells.every((color) => full.cells.includes(color)));
  });
  const edgeOn = posedPixels({ ...pose, scaleX: 0 });
  assert.equal(edgeOn.width, 1);
  assert.ok(edgeOn.cells.every((color) => color === null || color === "lead"));
});

test("squash, stretch, lean and reveal change the drawing by whole rows and columns", () => {
  const full = spritePixels("joseph");
  const pose = { ...REST_POSE, sprite: "joseph" };
  const painted = (grid) => grid.cells.filter((color) => color !== null).length;
  assert.equal(posedPixels({ ...pose, squash: 1 }).height, full.height - 1);
  assert.equal(posedPixels({ ...pose, squash: -1 }).height, full.height + 1);
  assert.equal(posedPixels({ ...pose, rows: 6 }).height, 6);
  assert.deepEqual(posedPixels({ ...pose, rows: 6 }).cells, full.cells.slice(0, 6 * full.width));
  const leaning = posedPixels({ ...pose, lean: 2 });
  assert.equal(leaning.width, full.width + 4);
  assert.equal(painted(leaning), painted(full));
  assert.deepEqual(leaning.cells.slice(-leaning.width).slice(2, -2), full.cells.slice(-full.width));
  assert.ok(leaning.cells.every((color) => color === null || color in PALETTE));
});

test("the shadow is a flat lead ellipse thinned by the Bayer pattern", () => {
  const dark = shadowPixels({ halfWidth: 8, dots: 8 });
  const faint = shadowPixels({ halfWidth: 8, dots: 2 });
  const dotsIn = (grid) => grid.cells.filter((color) => color === "lead").length;
  assert.deepEqual([dark.width, dark.height], [17, 3]);
  assert.ok(dark.cells.every((color) => color === null || color === "lead"));
  assert.ok(dotsIn(dark) > dotsIn(faint) && dotsIn(faint) > 0);
  assert.ok(dotsIn(dark) < dark.cells.length);
});
