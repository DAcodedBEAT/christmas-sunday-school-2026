import assert from "node:assert/strict";
import { test } from "node:test";
import { createGlass } from "../src/art/glass.js";
import { cellAt } from "../src/art/grid.js";
import { PALETTE, unlit } from "../src/art/palette.js";
import { SPRITE_IDS, spritePixels } from "../src/art/pixels.js";
import { seededRandom } from "../src/art/random.js";
import { rect } from "../src/art/shapes.js";
import { SCENE_IDS, WINDOW, sceneFor, windowPixels } from "../src/art/windows.js";
import { questions } from "../src/quiz.js";
import { beats, finale, intro } from "../src/story.js";

const EMOJI = /\p{Extended_Pictographic}/u;
const SPRITE_SETTINGS = ["figure", "visitor", "target", "watcher", "walker", "goal", "traveler"];

function usesOnlyPalette({ cells }) {
  return cells.every((color) => color === null || color in PALETTE);
}

function edgeCells(grid) {
  return grid.cells.filter((_, index) => {
    const x = index % grid.width;
    const y = Math.floor(index / grid.width);
    return x === 0 || y === 0 || x === grid.width - 1 || y === grid.height - 1;
  });
}

test("every sprite is drawn only in palette colors", () => {
  SPRITE_IDS.forEach((id) => assert.ok(usesOnlyPalette(spritePixels(id)), id));
});

test("every sprite is bounded by a lead outline", () => {
  SPRITE_IDS.forEach((id) => {
    const outline = edgeCells(spritePixels(id)).filter((color) => color !== null);
    assert.ok(outline.length > 0, id);
    assert.ok(
      outline.every((color) => color === "lead" || color === "unlitDark"),
      id,
    );
  });
});

test("earned stars are drawn in the player colors", () => {
  assert.ok(spritePixels("goldStar").cells.includes("gold"));
  assert.ok(spritePixels("blueStar").cells.includes("blue"));
  assert.ok(!spritePixels("goldStar").cells.includes("light"));
});

test("a mirrored sprite keeps its size and its paint", () => {
  const facingRight = spritePixels("donkey");
  const facingLeft = spritePixels("donkeyFacingLeft");
  assert.equal(facingLeft.width, facingRight.width);
  assert.deepEqual([...facingLeft.cells].sort(), [...facingRight.cells].sort());
  assert.notDeepEqual(facingLeft.cells, facingRight.cells);
});

test("unlit glass keeps its lead and loses its color", () => {
  assert.equal(unlit("lead"), "lead");
  assert.equal(unlit(null), null);
  assert.equal(unlit("light"), "unlitPale");
  assert.equal(unlit("night1"), "unlitDark");
});

test("two panes that touch are separated by lead", () => {
  const glass = createGlass(8, 4);
  glass.pane("ruby", rect(0, 0, 4, 4));
  glass.pane("night3", rect(4, 0, 4, 4));
  const grid = glass.leaded();
  assert.equal(cellAt(grid, 0, 0), "ruby");
  assert.equal(cellAt(grid, 3, 0), "lead");
  assert.equal(cellAt(grid, 5, 0), "night3");
});

test("shattered glass is the same for the same seed", () => {
  const shattered = () => {
    const glass = createGlass(30, 30);
    const random = seededRandom(5);
    glass.shatter(() => true, { cell: 8, colorAt: () => "green2", random });
    return glass.leaded();
  };
  assert.deepEqual(shattered(), shattered());
  assert.ok(shattered().cells.includes("lead"));
});

test("every window is an arch of palette glass", () => {
  SCENE_IDS.forEach((id) => {
    const grid = windowPixels(id);
    assert.equal(grid.width, WINDOW.width);
    assert.equal(grid.height, WINDOW.height);
    assert.ok(usesOnlyPalette(grid), id);
    assert.equal(cellAt(grid, 0, 0), null);
    assert.equal(cellAt(grid, WINDOW.width / 2, WINDOW.height - 1), "lead");
    assert.ok(grid.cells.includes("light"), id);
  });
});

test("every card has a window to show", () => {
  const steps = [{ kind: "title" }, { kind: "quiz" }, { kind: "finale" }];
  const beatSteps = beats.map((beat) => ({ kind: "story", beat }));
  [...steps, ...beatSteps].forEach((step) => assert.ok(SCENE_IDS.includes(sceneFor(step))));
});

test("each beat shows a window that exists", () => {
  beats.forEach((beat) => assert.ok(SCENE_IDS.includes(beat.scene), beat.id));
});

test("every game names sprites that exist", () => {
  beats
    .flatMap((beat) => [beat.game, beat.extraGame])
    .filter(Boolean)
    .forEach((game) => {
      const named = SPRITE_SETTINGS.map((setting) => game.settings[setting]).filter(Boolean);
      [...named, ...(game.settings.decoys ?? [])].forEach((id) =>
        assert.ok(SPRITE_IDS.includes(id), id),
      );
    });
});

test("no emoji is left in the story or the quiz", () => {
  const words = JSON.stringify({ intro, beats, finale, questions });
  assert.ok(!EMOJI.test(words.replaceAll("®", "").replaceAll("©", "")));
});
