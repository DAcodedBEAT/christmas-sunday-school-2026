import { canvasOf, remembered } from "./art/raster.js";
import { PALETTE } from "./art/palette.js";
import { mapPlan, starPixels, terrainPixels, MAP_SIZE } from "./story-map.js";

const DOT_SIZE = 2;
const LIT_COLOR = PALETTE.gold;
const DIM_COLOR = PALETTE.unlitPale;
const OUTLINE_COLOR = PALETTE.lead;
const PLACE_COLOR = PALETTE.light;
const OUTLINE_GROW = 1;
const PEEKING = "peeking";

function element(tag, className) {
  const made = document.createElement(tag);
  made.className = className;
  return made;
}

function placeAt(node, { x, y }) {
  node.style.setProperty("--x", x);
  node.style.setProperty("--y", y);
}

function drawRoute(ctx, { dots, places }) {
  ctx.drawImage(
    remembered("map:terrain", () => canvasOf(terrainPixels())),
    0,
    0,
  );
  const half = DOT_SIZE / 2;
  const dab =
    (color, grow) =>
    ({ x, y }) => {
      ctx.fillStyle = color;
      ctx.fillRect(x - half - grow, y - half - grow, DOT_SIZE + 2 * grow, DOT_SIZE + 2 * grow);
    };
  dots.filter(({ travelled }) => !travelled).forEach(dab(DIM_COLOR, 0));
  dots.filter(({ travelled }) => travelled).forEach(dab(LIT_COLOR, 0));
  places.forEach(dab(OUTLINE_COLOR, OUTLINE_GROW));
  places.forEach(dab(PLACE_COLOR, 0));
}

export function createStoryMapView(root, { calmMotion }) {
  const canvas = element("canvas", "map-land");
  canvas.width = MAP_SIZE.width;
  canvas.height = MAP_SIZE.height;
  const next = element("span", "map-next");
  const star = remembered("map:star", () => canvasOf(starPixels()));
  const marker = element("canvas", "map-star");
  marker.width = star.width;
  marker.height = star.height;
  marker.getContext("2d").drawImage(star, 0, 0);
  const label = element("p", "map-label");
  root.classList.toggle("calm", calmMotion);
  root.replaceChildren(canvas, next, marker, label);
  let shown = null;

  return function showMap(beats, currentBeatIndex) {
    root.hidden = beats[currentBeatIndex] === undefined;
    if (root.hidden || shown === currentBeatIndex) return;
    shown = currentBeatIndex;
    root.classList.remove(PEEKING);
    void root.offsetWidth;
    root.classList.add(PEEKING);
    const plan = mapPlan(beats, currentBeatIndex);
    drawRoute(canvas.getContext("2d"), plan);
    placeAt(marker, plan.current);
    next.hidden = plan.next === null;
    if (plan.next) placeAt(next, plan.next);
    label.textContent = plan.label;
  };
}
