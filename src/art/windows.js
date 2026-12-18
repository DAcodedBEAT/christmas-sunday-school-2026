import { castAt } from "./animation.js";
import { createGlass } from "./glass.js";
import { forEachCell, setCell, stamp } from "./grid.js";
import { spritePixels } from "./pixels.js";
import { seededRandom } from "./random.js";
import { below, both, ellipse, pointedArch, polygon, rect, ridge } from "./shapes.js";

export const WINDOW = { width: 100, height: 150, radius: 70 };

const FRAME_WIDTH = 2;
const LEAD = "lead";
const SKY_SECTORS = 16;
const SKY_RINGS = [8, 17, 29, 43, 59, 79, 103];
const SKY_TONES = ["light", "sand", "night4", "night3", "night3", "night2", "night2", "night1"];
const SKY_JEWEL = "violet";
const SKY_JEWEL_FROM_RING = 4;
const SKY_JEWEL_SHARE = 0.1;
const STAR_DISC = { radius: 10, color: "amber2" };
const LAND_STEP = 34;
const SHADED_SHARE = 0.35;
const DEFAULT_STAR = [50, 26];
const STAR_FOOT_BELOW_CENTER = 8;

const RAMPS = {
  farHills: ["violet", "violet", "night1", "violet", "night1"],
  grass: ["green3", "green3", "green2", "green2", "green1"],
  sand: ["light", "sand", "sand", "sand", "amber2"],
  shadow: ["violet", "night2", "night1", "night1", "night1"],
};

export const isInsideWindow = pointedArch(WINDOW);

function skyTone(ring, sector) {
  const shaded = ring + (ring >= 2 ? sector % 2 : 0);
  return SKY_TONES[Math.min(shaded, SKY_TONES.length - 1)];
}

function skyColor(random) {
  const isJewel = (ring) => ring >= SKY_JEWEL_FROM_RING && random() < SKY_JEWEL_SHARE;
  return (ring, sector) => (isJewel(ring) ? SKY_JEWEL : skyTone(ring, sector));
}

function litBy([starX, starY], ramp, random) {
  return (x, y) => {
    const step = Math.floor(Math.hypot(x - starX, y - starY) / LAND_STEP);
    const shaded = random() < SHADED_SHARE ? step + 1 : step;
    return ramp[Math.min(shaded, ramp.length - 1)];
  };
}

function createScene(seed, star = DEFAULT_STAR) {
  const glass = createGlass(WINDOW.width, WINDOW.height);
  const random = seededRandom(seed);
  const cast = [{ id: "star", centerX: star[0], footY: star[1] + STAR_FOOT_BELOW_CENTER }];

  glass.rays(isInsideWindow, {
    center: star,
    sectors: SKY_SECTORS,
    rings: SKY_RINGS,
    colorAt: skyColor(random),
  });

  glass.pane(STAR_DISC.color, ellipse(star[0], star[1], STAR_DISC.radius, STAR_DISC.radius));

  function panes(covers, ramp, cell = 13) {
    glass.shatter(covers, { cell, colorAt: litBy(star, RAMPS[ramp], random), random });
  }

  function land(points, ramp, cell) {
    panes(below(ridge(points)), ramp, cell);
  }

  function stand(id, centerX, footY) {
    cast.push({ id, centerX, footY });
  }

  function building({ left, top, width, height, wall = "white", dome = false }) {
    if (dome) {
      const cap = ellipse(left + width / 2, top - 2, width * 0.3, width * 0.26);
      glass.pane(wall, both(cap, rect(0, 0, WINDOW.width, top - 2)));
    }
    glass.pane("amber1", rect(left - 1, top - 3, width + 2, 4));
    glass.pane(wall, rect(left, top, width, height));
  }

  const staged = () => ({ glazing: glass.leaded(), cast });

  return { glass, panes, land, stand, building, staged };
}

function nearEdge(x, y) {
  for (let dy = -FRAME_WIDTH; dy <= FRAME_WIDTH; dy += 1) {
    for (let dx = -FRAME_WIDTH; dx <= FRAME_WIDTH; dx += 1) {
      if (!isInsideWindow(x + dx, y + dy)) return true;
    }
  }
  return false;
}

function framed(grid) {
  forEachCell(grid, (x, y) => {
    if (!isInsideWindow(x, y)) setCell(grid, x, y, null);
    else if (nearEdge(x, y)) setCell(grid, x, y, LEAD);
  });
  return grid;
}

function rollingHills(scene) {
  scene.land(
    [
      [0, 100],
      [25, 91],
      [55, 99],
      [80, 89],
      [100, 96],
    ],
    "farHills",
    15,
  );
}

function meadow(scene, ramp = "grass") {
  scene.land(
    [
      [0, 119],
      [40, 112],
      [100, 121],
    ],
    ramp,
  );
}

function titleWindow(scene) {
  rollingHills(scene);
  scene.stand("town", 64, 101);
  meadow(scene);
  scene.stand("cypress", 14, 124);
  scene.stand("cypress", 24, 128);
  scene.stand("palm", 84, 140);
  scene.stand("sheep", 46, 142);
  scene.stand("sheepFacingLeft", 26, 146);
}

function annunciation(scene) {
  rollingHills(scene);
  scene.building({ left: 60, top: 96, width: 30, height: 22, dome: true });
  scene.glass.pane("brown", rect(66, 104, 6, 14));
  scene.glass.pane("amber2", rect(78, 102, 6, 7));
  meadow(scene);
  scene.stand("cypress", 12, 122);
  scene.stand("angel", 28, 136);
  scene.stand("mary", 68, 143);
  scene.stand("exclaim", 68, 116);
}

function dream(scene) {
  rollingHills(scene);
  scene.stand("moon", 20, 60);
  scene.building({ left: 10, top: 90, width: 80, height: 60, wall: "brown" });
  scene.panes(rect(10, 91, 80, 59), "shadow", 17);
  scene.glass.pane("night4", rect(18, 98, 14, 16));
  scene.panes(rect(0, 140, 100, 10), "sand", 12);
  scene.stand("angel", 66, 124);
  scene.stand("josephAsleep", 44, 146);
  scene.stand("zzz", 40, 132);
  scene.stand("exclaim", 34, 132);
}

function road(scene) {
  rollingHills(scene);
  scene.stand("town", 72, 96);
  meadow(scene);
  scene.glass.pane(
    "sand",
    polygon([
      [22, 150],
      [78, 150],
      [76, 128],
      [80, 114],
      [72, 114],
      [56, 128],
    ]),
  );
  scene.stand("cypress", 10, 126);
  scene.stand("palm", 90, 134);
  scene.stand("mary", 59, 134);
  scene.stand("donkey", 60, 144);
  scene.stand("joseph", 34, 144);
}

function nativity(scene) {
  rollingHills(scene);
  meadow(scene);
  scene.panes(rect(14, 94, 72, 50), "shadow", 16);
  scene.glass.pane(
    "amber1",
    polygon([
      [6, 96],
      [50, 74],
      [50, 82],
      [6, 104],
    ]),
  );
  scene.glass.pane(
    "brown",
    polygon([
      [50, 74],
      [94, 96],
      [94, 104],
      [50, 82],
    ]),
  );
  scene.glass.pane("brown", rect(13, 100, 5, 44));
  scene.glass.pane("brown", rect(82, 100, 5, 44));
  scene.panes(rect(0, 140, 100, 10), "sand", 11);
  scene.stand("mary", 30, 143);
  scene.stand("joseph", 73, 143);
  scene.stand("manger", 51, 145);
}

function shepherds(scene) {
  rollingHills(scene);
  meadow(scene);
  scene.stand("angel", 32, 92);
  scene.stand("spark", 60, 62);
  scene.stand("spark", 76, 78);
  scene.stand("spark", 12, 70);
  scene.stand("shepherd", 66, 141);
  scene.stand("shepherd", 84, 145);
  scene.stand("exclaim", 64, 114);
  scene.stand("exclaim", 82, 118);
  scene.stand("sheepFacingLeft", 20, 138);
  scene.stand("sheep", 42, 146);
  scene.stand("fire", 50, 132);
}

function temple(scene) {
  rollingHills(scene);
  meadow(scene, "sand");
  scene.glass.pane("night1", rect(12, 90, 76, 42));
  scene.glass.pane("amber2", rect(40, 100, 20, 32));
  scene.glass.pane("light", rect(45, 106, 10, 26));
  [12, 30, 62, 80].forEach((left) => scene.glass.pane("white", rect(left, 90, 8, 42)));
  scene.glass.pane("sand", rect(8, 84, 84, 7));
  scene.glass.pane(
    "amber2",
    polygon([
      [8, 84],
      [50, 64],
      [92, 84],
    ]),
  );
  scene.glass.pane("light", ellipse(50, 77, 4, 4));
  scene.glass.pane("white", rect(6, 132, 88, 6));
  scene.glass.pane("stone", rect(2, 138, 96, 12));
  scene.stand("mary", 20, 145);
  scene.stand("elder", 48, 141);
  scene.stand("anna", 74, 141);
}

function magi(scene) {
  rollingHills(scene);
  meadow(scene, "sand");
  scene.building({ left: 58, top: 100, width: 38, height: 44, dome: true });
  scene.glass.pane("amber2", rect(70, 118, 14, 26));
  scene.glass.pane("light", rect(73, 123, 8, 21));
  scene.glass.pane("night3", rect(62, 106, 6, 8));
  scene.glass.pane("night3", rect(86, 106, 6, 8));
  scene.stand("camel", 22, 120);
  scene.stand("magusGreen", 14, 145);
  scene.stand("magus", 30, 143);
  scene.stand("magusBlue", 46, 145);
}

function egypt(scene) {
  scene.land(
    [
      [0, 104],
      [50, 98],
      [100, 106],
    ],
    "farHills",
    15,
  );
  scene.glass.pane(
    "amber1",
    polygon([
      [26, 112],
      [42, 92],
      [58, 112],
    ]),
  );
  scene.glass.pane(
    "sand",
    polygon([
      [48, 114],
      [72, 82],
      [78, 114],
    ]),
  );
  scene.glass.pane(
    "amber1",
    polygon([
      [78, 114],
      [72, 82],
      [96, 114],
    ]),
  );
  scene.land(
    [
      [0, 116],
      [30, 110],
      [70, 116],
      [100, 110],
    ],
    "sand",
    15,
  );
  scene.stand("moon", 22, 62);
  scene.stand("palm", 88, 140);
  scene.stand("mary", 57, 134);
  scene.stand("donkeyFacingLeft", 56, 144);
  scene.stand("joseph", 26, 144);
}

const SCENES = {
  title: { paint: titleWindow, seed: 11 },
  annunciation: { paint: annunciation, seed: 21 },
  dream: { paint: dream, seed: 31 },
  road: { paint: road, seed: 41 },
  nativity: { paint: nativity, seed: 51 },
  shepherds: { paint: shepherds, seed: 61 },
  temple: { paint: temple, seed: 71 },
  magi: { paint: magi, seed: 81, star: [76, 30] },
  egypt: { paint: egypt, seed: 91, star: [60, 28] },
};

const SCENE_FOR_CARD = { title: "title", quiz: "title", finale: "nativity" };

export const SCENE_IDS = Object.keys(SCENES);

export function sceneFor(step) {
  return step.beat?.scene ?? SCENE_FOR_CARD[step.kind];
}

const stagedScenes = new Map();

function stagedScene(sceneId) {
  if (!stagedScenes.has(sceneId)) {
    const { paint, seed, star } = SCENES[sceneId];
    const scene = createScene(seed, star);
    paint(scene);
    stagedScenes.set(sceneId, scene.staged());
  }
  return stagedScenes.get(sceneId);
}

function standOn(grid, { id, centerX, footY }) {
  const sprite = spritePixels(id);
  stamp(grid, sprite, Math.round(centerX - sprite.width / 2), footY - sprite.height + 1);
}

export function windowPixels(sceneId, beat = Infinity) {
  const { glazing, cast } = stagedScene(sceneId);
  const grid = { ...glazing, cells: [...glazing.cells] };
  castAt(sceneId, cast, beat).forEach((member) => standOn(grid, member));
  return framed(grid);
}
