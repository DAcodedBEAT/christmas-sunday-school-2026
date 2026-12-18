import assert from "node:assert/strict";
import { test } from "node:test";
import { IDLE_FROM_SECONDS, scriptSeconds } from "../src/art/animation.js";
import { cellAt } from "../src/art/grid.js";
import { PALETTE } from "../src/art/palette.js";
import { SPRITE_IDS } from "../src/art/pixels.js";
import { SCENE_IDS, windowPixels, windowPoses } from "../src/art/windows.js";

const LONGEST_ANIMATION_SECONDS = 4;
const FRAME_SECONDS = 0.05;
const IDLE_WATCHED_SECONDS = 20;
const SLOWEST_IDLE_STEP_SECONDS = 0.4;
const LARGEST_IDLE_MOVE_PIXELS = 2;
const STORY_SCENES = SCENE_IDS.filter((id) => id !== "title");

function timesUntil(seconds, from = 0) {
  const frames = Math.round((seconds - from) / FRAME_SECONDS);
  return Array.from({ length: frames + 1 }, (_, frame) => from + frame * FRAME_SECONDS);
}

const scriptTimes = (sceneId) => timesUntil(scriptSeconds(sceneId));
const idleTimes = timesUntil(IDLE_FROM_SECONDS + IDLE_WATCHED_SECONDS, IDLE_FROM_SECONDS);
const posesOf = (sceneId, sprite, seconds) =>
  windowPoses(sceneId, seconds).filter((pose) => pose.sprite === sprite);
const shows = (sceneId, sprite, seconds) => posesOf(sceneId, sprite, seconds).length > 0;
const firstShown = (sceneId, sprite) =>
  scriptTimes(sceneId).find((seconds) => shows(sceneId, sprite, seconds));
const lastShown = (sceneId, sprite) =>
  scriptTimes(sceneId).findLast((seconds) => shows(sceneId, sprite, seconds));
const still = (sceneId) => JSON.stringify(windowPoses(sceneId));
const at = (sceneId, seconds) => JSON.stringify(windowPoses(sceneId, seconds));

test("every story window moves for a few seconds and then holds still until the idle", () => {
  STORY_SCENES.forEach((id) => {
    assert.ok(scriptSeconds(id) > 1, id);
    assert.ok(scriptSeconds(id) <= LONGEST_ANIMATION_SECONDS, id);
    assert.notEqual(at(id, 0), still(id), id);
    timesUntil(IDLE_FROM_SECONDS - FRAME_SECONDS, LONGEST_ANIMATION_SECONDS).forEach((seconds) =>
      assert.equal(at(id, seconds), still(id), `${id} ${seconds}`),
    );
  });
});

test("the title window has no script, and time before the start counts as the start", () => {
  assert.equal(scriptSeconds("title"), 0);
  assert.equal(at("title", 0), still("title"));
  assert.equal(at("magi", -1), at("magi", 0));
});

test("with reduced motion every window shows its final still at any time", () => {
  SCENE_IDS.forEach((id) =>
    [0, 1, IDLE_FROM_SECONDS + 3].forEach((seconds) =>
      assert.equal(JSON.stringify(windowPoses(id, seconds, { calmMotion: true })), still(id), id),
    ),
  );
});

test("scenery with no part in the script stays where the window put it", () => {
  const cypress = posesOf("annunciation", "cypress", Infinity);
  [...scriptTimes("annunciation"), ...idleTimes].forEach((seconds) =>
    assert.deepEqual(posesOf("annunciation", "cypress", seconds), cypress),
  );
});

test("the angel pops in beside Mary and she is startled only once the angel is there", () => {
  const arrived = scriptTimes("annunciation").find(
    (seconds) => posesOf("annunciation", "angel", seconds)[0]?.scaleX === 1,
  );
  assert.ok(!shows("annunciation", "angel", 0));
  assert.ok(firstShown("annunciation", "angel") < arrived);
  assert.ok(firstShown("annunciation", "exclaim") > arrived);
  assert.ok(shows("annunciation", "angel", Infinity));
  assert.ok(!shows("annunciation", "exclaim", Infinity));
});

test("Joseph sleeps, the angel appears, and then he wakes", () => {
  assert.equal(firstShown("dream", "zzz"), 0);
  assert.ok(firstShown("dream", "angel") > 0);
  assert.ok(firstShown("dream", "exclaim") > firstShown("dream", "angel"));
  assert.ok(!shows("dream", "zzz", firstShown("dream", "exclaim")));
  assert.ok(shows("dream", "angel", Infinity));
  assert.ok(!shows("dream", "exclaim", Infinity));
});

test("the shepherds are startled only after the angel appears", () => {
  assert.ok(firstShown("shepherds", "exclaim") > firstShown("shepherds", "angel"));
  assert.ok(lastShown("shepherds", "exclaim") < scriptSeconds("shepherds"));
});

test("the star goes ahead of the Magi and stops before they do", () => {
  const restX = (sprite) => posesOf("magi", sprite, Infinity)[0].x;
  const stoppedAt = (sprite) =>
    scriptTimes("magi").find((seconds) => posesOf("magi", sprite, seconds)[0].x === restX(sprite));
  assert.ok(posesOf("magi", "star", 0)[0].x < restX("star"));
  assert.ok(posesOf("magi", "magus", 0)[0].x < restX("magus"));
  assert.ok(stoppedAt("star") < stoppedAt("magus"));
  assert.equal(stoppedAt("camel"), stoppedAt("magus"));
});

test("the holy family stays still while the star brightens", () => {
  ["mary", "joseph", "manger"].forEach((sprite) =>
    scriptTimes("nativity").forEach((seconds) =>
      assert.deepEqual(posesOf("nativity", sprite, seconds), posesOf("nativity", sprite, Infinity)),
    ),
  );
  assert.ok(shows("nativity", "spark", 0));
  assert.ok(shows("nativity", "starBright", Infinity));
});

test("Simeon ends with the child lifted", () => {
  assert.ok(shows("temple", "elder", 0));
  assert.ok(shows("temple", "elderLifting", Infinity));
  assert.equal(posesOf("temple", "elderLifting", Infinity)[0].flipped, false);
});

test("the idle is small and slow: no figure moves far or often", () => {
  SCENE_IDS.forEach((id) => {
    const rest = windowPoses(id);
    const frames = idleTimes.map((seconds) => windowPoses(id, seconds));
    frames.flat().forEach((pose, index) => {
      const resting = rest[index % rest.length];
      assert.ok(Math.abs(pose.x - resting.x) <= LARGEST_IDLE_MOVE_PIXELS, id);
      assert.ok(Math.abs(pose.y - resting.y) <= LARGEST_IDLE_MOVE_PIXELS, id);
      assert.ok(Math.abs(pose.lean) + Math.abs(pose.squash) <= LARGEST_IDLE_MOVE_PIXELS, id);
    });
    rest.forEach((_, member) => {
      const changes = idleTimes.filter(
        (_seconds, frame) =>
          frame > 0 &&
          JSON.stringify(frames[frame][member]) !== JSON.stringify(frames[frame - 1][member]),
      );
      changes
        .slice(1)
        .forEach((seconds, change) =>
          assert.ok(seconds - changes[change] >= SLOWEST_IDLE_STEP_SECONDS - FRAME_SECONDS, id),
        );
    });
  });
});

test("every frame of every window is whole palette pixels inside the arch", () => {
  SCENE_IDS.forEach((id) =>
    [...scriptTimes(id), ...idleTimes].forEach((seconds) => {
      const grid = windowPixels(id, windowPoses(id, seconds));
      assert.ok(
        grid.cells.every((color) => color === null || color in PALETTE),
        `${id} ${seconds}`,
      );
      assert.equal(cellAt(grid, 0, 0), null);
    }),
  );
});

test("every sprite a script swaps in exists", () => {
  [
    "spark",
    "starBright",
    "elderLifting",
    "exclaim",
    "zzz",
    "sheepGrazing",
    "donkeyNodding",
  ].forEach((id) => assert.ok(SPRITE_IDS.includes(id), id));
});
