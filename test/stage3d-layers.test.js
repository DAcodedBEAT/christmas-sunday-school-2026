import assert from "node:assert/strict";
import { test } from "node:test";
import { createGrid, stamp } from "../src/art/grid.js";
import { PALETTE } from "../src/art/palette.js";
import { SCENE_IDS, WINDOW, windowPixels, windowPoses, windowStage } from "../src/art/windows.js";
import { WINDOW_AT, WORLD, wallPixels } from "../src/backdrop.js";
import { GLIDE } from "../src/stage3d/camera.js";
import { stageItems } from "../src/stage3d/frame.js";
import {
  DEPTHS,
  GLASS_DEPTHS,
  depthOfRole,
  itemsKey,
  layerOffset,
  windowItems,
} from "../src/stage3d/layers.js";
import {
  SHAFTS,
  SHAFT_ENDS_BELOW_STAR,
  SHAFT_STARTS_BELOW_STAR,
  moteCountFor,
  motesAt,
  shaftPixels,
  shaftShiftAt,
} from "../src/stage3d/light.js";

const OFFSETS = [-3, -2, -1, 0, 1, 2, 3];
const CAMERAS = OFFSETS.flatMap((cx) => OFFSETS.map((cy) => ({ cx, cy })));
const AT_REST = { cx: 0, cy: 0 };
const MOTE_FIELD = { left: 10, top: 20, width: 30, height: 40 };

function viewOf(sceneId, { camera = AT_REST, seconds = Infinity, light = false, wallX = 0 } = {}) {
  const stage = windowStage(sceneId, seconds);
  return { sceneId, stage, camera, wallX, light, lightSeconds: 0, calmMotion: false };
}

function composed(items) {
  const frame = createGrid(WORLD.width, WORLD.height, "wall");
  items.forEach(({ grid, left, top }) => stamp(frame, grid, left, top));
  return frame;
}

function flatFrame(sceneId, seconds) {
  const frame = wallPixels({ niche: true });
  const poses = windowPoses(sceneId, seconds);
  stamp(frame, windowPixels(sceneId, poses), WINDOW_AT.left, WINDOW_AT.top);
  return frame;
}

test("every layer moves in whole pixels, by its parallax share of the camera offset", () => {
  Object.keys(DEPTHS).forEach((depth) =>
    CAMERAS.forEach((camera) => {
      const { dx, dy } = layerOffset(depth, camera);
      assert.ok(Number.isInteger(dx) && Number.isInteger(dy));
      assert.equal(dx, Math.round(DEPTHS[depth].parallax * camera.cx) || 0);
      assert.equal(dy, Math.round(DEPTHS[depth].parallax * camera.cy) || 0);
    }),
  );
});

test("farther glass moves more, the wall stays put and the foreground moves the other way", () => {
  const offsets = GLASS_DEPTHS.map((depth) => layerOffset(depth, { cx: 3, cy: 0 }).dx);
  assert.deepEqual(offsets, [3, 2, 1]);
  assert.deepEqual(layerOffset("wall", { cx: 3, cy: 1 }), { dx: 0, dy: 0 });
  assert.equal(layerOffset("foreground", { cx: 3, cy: 0 }).dx, -1);
});

test("sky figures hang far away, the town sits on the hills, everyone else stands near", () => {
  assert.equal(depthOfRole("star"), "far");
  assert.equal(depthOfRole("moon"), "far");
  assert.equal(depthOfRole("town"), "mid");
  assert.equal(depthOfRole("mary"), "near");
});

test("every window splits into far, mid and near glass in palette colors", () => {
  SCENE_IDS.forEach((sceneId) => {
    const { layers } = windowStage(sceneId);
    assert.equal(layers.length, GLASS_DEPTHS.length, sceneId);
    layers.forEach((layer) => {
      assert.equal(layer.width, WINDOW.width);
      assert.ok(layer.cells.every((color) => color === null || color in PALETTE));
    });
  });
});

test("at rest the layers stack into exactly the flat window, still or mid-animation", () => {
  SCENE_IDS.forEach((sceneId) =>
    [Infinity, 0, 1.3, 1.4, 1.5, 2.1, 6].forEach((seconds) => {
      const deep = composed(windowItems(viewOf(sceneId, { seconds })));
      assert.deepEqual(deep.cells, flatFrame(sceneId, seconds).cells, `${sceneId} at ${seconds}`);
    }),
  );
});

test("every card sits on a whole pixel for every camera offset, with light and motes", () => {
  SCENE_IDS.forEach((sceneId) =>
    CAMERAS.forEach((camera) =>
      windowItems(viewOf(sceneId, { camera, light: true, seconds: 2 })).forEach((item) => {
        assert.ok(Number.isInteger(item.left) && Number.isInteger(item.top), item.key);
      }),
    ),
  );
});

test("a camera offset moves the glass but never the wall", () => {
  const rest = windowItems(viewOf("title"));
  const leaning = windowItems(viewOf("title", { camera: { cx: 3, cy: 1 } }));
  assert.notEqual(itemsKey(rest), itemsKey(leaning));
  assert.deepEqual(leaning.at(-1), rest.at(-1));
  assert.equal(rest.at(-1).key, "wall");
});

test("a leaning camera only ever uncovers lead behind the glass", () => {
  CAMERAS.forEach((camera) => {
    const frame = composed(windowItems(viewOf("magi", { camera })));
    assert.ok(frame.cells.every((color) => color in PALETTE));
  });
});

test("light shafts are flat light below the star and are the only glowing cards", () => {
  const star = [50, 26];
  SHAFTS.forEach((shaft) => {
    const { cells, width } = shaftPixels(shaft, star, WINDOW);
    assert.ok(cells.some((color) => color === "light"));
    assert.ok(cells.every((color) => color === null || color === "light"));
    const firstLit = Math.floor(cells.indexOf("light") / width);
    const lastLit = Math.floor(cells.lastIndexOf("light") / width);
    assert.equal(firstLit, star[1] + SHAFT_STARTS_BELOW_STAR);
    assert.equal(lastLit, star[1] + SHAFT_ENDS_BELOW_STAR);
  });
  const glowing = windowItems(viewOf("title", { light: true })).filter(({ glow }) => glow);
  assert.equal(glowing.length, SHAFTS.length);
  assert.ok(glowing.every(({ key }) => key.startsWith("shaft:")));
});

test("shafts sway one whole pixel and hold still for reduced motion", () => {
  const shifts = Array.from({ length: 200 }, (_, tick) => shaftShiftAt(tick * 0.1));
  assert.deepEqual([...new Set(shifts)].toSorted(), [-1, 0, 1]);
  assert.equal(shaftShiftAt(0), 0);
  assert.ok(shifts.every((_, tick) => shaftShiftAt(tick * 0.1, { calmMotion: true }) === 0));
});

test("dust motes are a few whole pixels that drift inside their field", () => {
  const frames = Array.from({ length: 300 }, (_, tick) => motesAt(tick * 0.2, MOTE_FIELD));
  frames.flat().forEach(({ x, y }) => {
    assert.ok(Number.isInteger(x) && Number.isInteger(y));
    assert.ok(y >= MOTE_FIELD.top && y < MOTE_FIELD.top + MOTE_FIELD.height);
    assert.ok(x >= MOTE_FIELD.left - 1 && x <= MOTE_FIELD.left + MOTE_FIELD.width);
  });
  assert.notDeepEqual(frames[0], frames[40]);
  assert.deepEqual(motesAt(8, MOTE_FIELD, { calmMotion: true }), frames[0]);
});

const SHOWN = { direction: 1, glides: true, calmMotion: false, light: true };
const wallsIn = (items) => items.filter(({ key }) => key === "wall").map(({ left }) => left);

test("mid-glide both windows are on the wall, one screen apart", () => {
  const items = stageItems({ ...SHOWN, scene: "dream", previous: "title", seconds: 0.6 });
  const [leaving, arriving] = wallsIn(items);
  assert.equal(arriving - leaving, GLIDE.distance);
  assert.ok(arriving > 0 && arriving < GLIDE.distance);
});

test("going back, the window arrives from the left", () => {
  const items = stageItems({
    ...SHOWN,
    direction: -1,
    scene: "title",
    previous: "dream",
    seconds: 0.6,
  });
  const [leaving, arriving] = wallsIn(items);
  assert.ok(arriving < 0 && leaving > 0);
});

test("after the glide only the new window remains, with its wall at rest", () => {
  const items = stageItems({ ...SHOWN, scene: "dream", previous: "title", seconds: 5 });
  assert.deepEqual(wallsIn(items), [0]);
});

test("a game card glides the window away and leaves a bare wall", () => {
  const leaving = stageItems({ ...SHOWN, scene: null, previous: "title", seconds: 0.6 });
  assert.equal(wallsIn(leaving).length, 1);
  assert.deepEqual(stageItems({ ...SHOWN, scene: null, previous: "title", seconds: 5 }), []);
});

test("reduced motion shows the new window at rest at once", () => {
  const calm = { ...SHOWN, calmMotion: true, scene: "dream", previous: "title" };
  assert.equal(
    itemsKey(stageItems({ ...calm, seconds: 0 })),
    itemsKey(stageItems({ ...calm, seconds: 30 })),
  );
  assert.deepEqual(wallsIn(stageItems({ ...calm, seconds: 0 })), [0]);
});

test("each earned star adds dust motes to the glass, up to a cap, and keeps the first ones in place", () => {
  assert.equal(moteCountFor(0), motesAt(0, MOTE_FIELD).length);
  assert.equal(moteCountFor(3), moteCountFor(0) + 6);
  assert.equal(moteCountFor(500), 30);
  assert.equal(moteCountFor(undefined), moteCountFor(0));
  const more = motesAt(5, MOTE_FIELD, { count: moteCountFor(4) });
  assert.deepEqual(more.slice(0, 6), motesAt(5, MOTE_FIELD));
});
