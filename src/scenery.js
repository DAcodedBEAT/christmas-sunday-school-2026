import { STAGE, drawEmoji, drawHalo } from "./stage.js";

const GROUND_Y = 832;
const SILHOUETTE = "#070b24";
const WINDOW_GLOW = "#ffd98a";
const WINDOW = { width: 13, height: 20 };
const WARM_LIGHT = "255, 196, 110";
const MOON_LIGHT = "226, 232, 255";
const FAR_DUNE = "#2b2547";
const NEAR_DUNE = "#1c1836";
const ANIMAL_LIFT = 0.95;
const MOON = { x: 1420, y: 160, size: 84, halo: 130 };

function fillSilhouette(ctx) {
  ctx.fillStyle = SILHOUETTE;
}

function drawHouse(ctx, { x, width, height, dome = false, windows = [] }) {
  const roofY = GROUND_Y - height;
  fillSilhouette(ctx);
  ctx.fillRect(x, roofY, width, STAGE.height - roofY);
  if (dome) {
    ctx.beginPath();
    ctx.arc(x + width / 2, roofY, width * 0.3, Math.PI, 0);
    ctx.fill();
  }
  ctx.fillStyle = WINDOW_GLOW;
  windows.forEach(([left, top]) => {
    ctx.fillRect(x + left, roofY + top, WINDOW.width, WINDOW.height);
  });
}

function drawCypress(ctx, x, height) {
  fillSilhouette(ctx);
  ctx.beginPath();
  ctx.ellipse(x, GROUND_Y - height / 2, height * 0.13, height / 2, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPalmFrond(ctx, x, y, reach, droop) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + reach * 0.5, y - 26, x + reach, y + droop);
  ctx.stroke();
}

function drawPalm(ctx, x, height) {
  const crownY = GROUND_Y - height;
  ctx.strokeStyle = SILHOUETTE;
  ctx.lineCap = "round";
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x - 10, GROUND_Y);
  ctx.quadraticCurveTo(x - 14, GROUND_Y - height / 2, x, crownY);
  ctx.stroke();
  ctx.lineWidth = 7;
  [-52, -34, 34, 52].forEach((reach) => drawPalmFrond(ctx, x, crownY, reach, 20));
  [-24, 24].forEach((reach) => drawPalmFrond(ctx, x, crownY, reach, -8));
}

function drawMound(ctx, color, centerX, halfWidth, height) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(centerX, STAGE.height, halfWidth, height, 0, Math.PI, 0);
  ctx.fill();
}

function drawPyramid(ctx, centerX, halfWidth, height, baseY) {
  ctx.fillStyle = FAR_DUNE;
  ctx.beginPath();
  ctx.moveTo(centerX - halfWidth, baseY);
  ctx.lineTo(centerX, baseY - height);
  ctx.lineTo(centerX + halfWidth, baseY);
  ctx.fill();
}

function drawMoon(ctx) {
  drawHalo(ctx, MOON.x, MOON.y, MOON.halo, MOON_LIGHT, 0.22);
  drawEmoji(ctx, "🌙", MOON.x, MOON.y, MOON.size);
}

function drawStable(ctx, centerX) {
  const eavesY = GROUND_Y - 78;
  drawHalo(ctx, centerX, GROUND_Y - 30, 230, WARM_LIGHT, 0.4);
  fillSilhouette(ctx);
  ctx.beginPath();
  ctx.moveTo(centerX - 250, eavesY);
  ctx.lineTo(centerX, eavesY - 62);
  ctx.lineTo(centerX + 250, eavesY);
  ctx.lineTo(centerX + 250, eavesY + 18);
  ctx.lineTo(centerX - 250, eavesY + 18);
  ctx.fill();
  [-220, 204].forEach((offset) => {
    ctx.fillRect(centerX + offset, eavesY, 16, STAGE.height - eavesY);
  });
}

function drawAnimals(ctx, animals) {
  animals.forEach(([emoji, x, size]) =>
    drawEmoji(ctx, emoji, x, GROUND_Y - size * ANIMAL_LIFT, size),
  );
}

function drawHouses(ctx, houses) {
  houses.forEach((house) => drawHouse(ctx, house));
}

const NAZARETH_HOUSES = [
  { x: 40, width: 110, height: 78, windows: [[70, 26]] },
  { x: 150, width: 90, height: 112, dome: true, windows: [[22, 34]] },
  { x: 240, width: 130, height: 64 },
  { x: 1170, width: 120, height: 70, windows: [[30, 24]] },
  { x: 1290, width: 96, height: 118, windows: [[56, 30]] },
  { x: 1386, width: 150, height: 84, dome: true, windows: [[100, 30]] },
];

const SLEEPING_TOWN_HOUSES = [
  { x: 80, width: 150, height: 92 },
  { x: 230, width: 100, height: 60 },
  { x: 1220, width: 110, height: 66 },
  { x: 1330, width: 190, height: 108, dome: true, windows: [[130, 40]] },
];

const BETHLEHEM_HOUSES = [
  { x: 1130, width: 90, height: 58, windows: [[24, 20]] },
  { x: 1220, width: 100, height: 96, windows: [[60, 30]] },
  { x: 1320, width: 84, height: 128, dome: true, windows: [[20, 40]] },
  {
    x: 1404,
    width: 120,
    height: 84,
    windows: [
      [30, 24],
      [84, 24],
    ],
  },
  { x: 1524, width: 76, height: 110, windows: [[34, 36]] },
];

const VILLAGE_HOUSES = [
  { x: 30, width: 120, height: 82, windows: [[26, 28]] },
  { x: 150, width: 100, height: 116, dome: true, windows: [[58, 40]] },
  { x: 250, width: 140, height: 66, windows: [[96, 22]] },
  { x: 1140, width: 110, height: 72, windows: [[30, 24]] },
  {
    x: 1250,
    width: 130,
    height: 104,
    windows: [
      [24, 32],
      [86, 32],
    ],
  },
  { x: 1380, width: 96, height: 126, dome: true, windows: [[42, 44]] },
  { x: 1476, width: 110, height: 76, windows: [[60, 26]] },
];

function drawNazareth(ctx) {
  drawHouses(ctx, NAZARETH_HOUSES);
  [400, 1120, 1560].forEach((x) => drawCypress(ctx, x, 120));
}

function drawSleepingTown(ctx) {
  drawMoon(ctx);
  drawHouses(ctx, SLEEPING_TOWN_HOUSES);
  drawCypress(ctx, 360, 110);
  drawCypress(ctx, 1190, 96);
}

function drawRoad(ctx) {
  drawHalo(ctx, 1380, GROUND_Y - 40, 260, WARM_LIGHT, 0.22);
  drawHouses(ctx, BETHLEHEM_HOUSES);
  [90, 300].forEach((x) => drawCypress(ctx, x, 116));
  drawPalm(ctx, 200, 104);
}

function drawManger(ctx) {
  drawStable(ctx, STAGE.width / 2);
  drawAnimals(ctx, [
    ["🐑", 470, 62],
    ["🐄", 1130, 76],
    ["🐑", 1230, 54],
  ]);
}

function drawFields(ctx) {
  drawHalo(ctx, 800, GROUND_Y - 30, 150, WARM_LIGHT, 0.45);
  drawAnimals(ctx, [
    ["🔥", 800, 56],
    ["🐑", 240, 60],
    ["🐑", 330, 50],
    ["🐑", 1180, 56],
    ["🐑", 1290, 64],
    ["🐑", 1440, 50],
  ]);
  drawCypress(ctx, 90, 110);
}

function drawVillage(ctx) {
  drawHouses(ctx, VILLAGE_HOUSES);
  drawPalm(ctx, 440, 100);
  drawPalm(ctx, 1100, 112);
}

function drawDesert(ctx) {
  drawMoon(ctx);
  drawPyramid(ctx, 1210, 120, 100, GROUND_Y);
  drawPyramid(ctx, 1040, 80, 64, GROUND_Y);
  drawMound(ctx, FAR_DUNE, 300, 620, 124);
  drawMound(ctx, FAR_DUNE, 1300, 700, 96);
  drawMound(ctx, NEAR_DUNE, 820, 760, 72);
  drawPalm(ctx, 120, 118);
  drawPalm(ctx, 210, 88);
  drawPalm(ctx, 1500, 110);
}

const SCENERY_FOR_BEAT = {
  gabriel: drawNazareth,
  joseph: drawSleepingTown,
  journey: drawRoad,
  birth: drawManger,
  shepherds: drawFields,
  magi: drawVillage,
  egypt: drawDesert,
};

export function drawScenery(ctx, beatId) {
  SCENERY_FOR_BEAT[beatId]?.(ctx);
}
