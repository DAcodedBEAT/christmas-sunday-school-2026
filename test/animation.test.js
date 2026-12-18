import assert from "node:assert/strict";
import { test } from "node:test";
import { beatAt, castAt } from "../src/art/animation.js";
import { cellAt } from "../src/art/grid.js";
import { PALETTE } from "../src/art/palette.js";
import { SPRITE_IDS } from "../src/art/pixels.js";
import { SCENE_IDS, windowPixels } from "../src/art/windows.js";

const LONGEST_ANIMATION_SECONDS = 4;
const STORY_SCENES = SCENE_IDS.filter((id) => id !== "title");
const stillBeat = (sceneId) => beatAt(sceneId, Infinity);
const beatsOf = (sceneId) => Array.from({ length: stillBeat(sceneId) + 1 }, (_, beat) => beat);
const one = (id, centerX = 50, footY = 100) => [{ id, centerX, footY }];

test("every story window moves for a few seconds and then holds still", () => {
  STORY_SCENES.forEach((id) => {
    assert.ok(stillBeat(id) > beatAt(id, 1), id);
    assert.equal(beatAt(id, LONGEST_ANIMATION_SECONDS), stillBeat(id), id);
    assert.equal(beatAt(id, 3600), stillBeat(id), id);
  });
});

test("the title window does not move, and time before the start counts as the start", () => {
  assert.equal(stillBeat("title"), 0);
  assert.equal(beatAt("magi", -1), 0);
});

test("a figure with no part in the script stays where the window put it", () => {
  assert.deepEqual(castAt("annunciation", one("cypress"), 3), one("cypress"));
  assert.deepEqual(castAt("title", one("angel"), 3), one("angel"));
});

test("the angel comes down to Mary and she is startled only once the angel is there", () => {
  const angelHeights = beatsOf("annunciation").map(
    (beat) => castAt("annunciation", one("angel"), beat)[0].footY,
  );
  assert.ok(angelHeights[0] < 100);
  assert.equal(angelHeights.at(-1), 100);
  assert.deepEqual(
    angelHeights,
    angelHeights.toSorted((a, b) => a - b),
  );
  const arrivedAt = angelHeights.indexOf(100);
  const startled = beatsOf("annunciation").filter(
    (beat) => castAt("annunciation", one("exclaim"), beat).length > 0,
  );
  assert.ok(startled[0] > arrivedAt);
  assert.ok(!startled.includes(stillBeat("annunciation")));
});

test("Joseph sleeps, the angel appears, and then he wakes", () => {
  const shows = (id, beat) => castAt("dream", one(id), beat).length > 0;
  const firstBeat = (id) => beatsOf("dream").find((beat) => shows(id, beat));
  assert.equal(firstBeat("zzz"), 0);
  assert.ok(firstBeat("angel") > 0);
  assert.ok(firstBeat("exclaim") > firstBeat("angel"));
  assert.ok(!shows("zzz", firstBeat("exclaim")));
  assert.ok(shows("angel", stillBeat("dream")));
  assert.ok(!shows("exclaim", stillBeat("dream")));
});

test("the star goes ahead of the Magi and stops before they do", () => {
  const stoppedAt = (id) =>
    beatsOf("magi").find((beat) => castAt("magi", one(id), beat)[0].centerX === 50);
  assert.ok(castAt("magi", one("star"), 0)[0].centerX < 50);
  assert.ok(castAt("magi", one("magus"), 0)[0].centerX < 50);
  assert.ok(stoppedAt("star") < stoppedAt("magus"));
  assert.equal(stoppedAt("camel"), stoppedAt("magus"));
});

test("the holy family stays still while the star brightens", () => {
  ["mary", "joseph", "manger"].forEach((id) =>
    beatsOf("nativity").forEach((beat) =>
      assert.deepEqual(castAt("nativity", one(id), beat), one(id)),
    ),
  );
  const looks = beatsOf("nativity").map((beat) => castAt("nativity", one("star"), beat)[0].id);
  assert.equal(looks[0], "spark");
  assert.equal(looks.at(-1), "starBright");
});

test("Simeon ends with the child lifted", () => {
  assert.equal(castAt("temple", one("elder"), 0)[0].id, "elder");
  assert.equal(castAt("temple", one("elder"), stillBeat("temple"))[0].id, "elderLifting");
});

test("every frame of every window is whole palette pixels inside the arch", () => {
  STORY_SCENES.forEach((id) =>
    beatsOf(id).forEach((beat) => {
      const grid = windowPixels(id, beat);
      assert.ok(
        grid.cells.every((color) => color === null || color in PALETTE),
        `${id} ${beat}`,
      );
      assert.equal(cellAt(grid, 0, 0), null);
    }),
  );
});

test("every sprite a script swaps in exists", () => {
  ["spark", "starBright", "elderLifting", "exclaim", "zzz"].forEach((id) =>
    assert.ok(SPRITE_IDS.includes(id), id),
  );
});
