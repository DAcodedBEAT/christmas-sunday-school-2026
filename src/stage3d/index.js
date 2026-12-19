import { createBackdrop, sceneShown } from "../backdrop.js";
import { stageItems } from "./frame.js";
import { itemsKey } from "./layers.js";
import { createBackdropSwitch, showOnlyChanges, stageChoice, webglSwitchedOff } from "./switch.js";
import { moteCountFor } from "./light.js";
import { loadWorld } from "./world.js";

const MILLISECONDS_PER_SECOND = 1000;

export function createStage3d({ canvas, calmMotion, palette, load = loadWorld, light = true }) {
  let world = null;
  let gaveUp = false;
  let scene = null;
  let previous = null;
  let stepIndex = null;
  let direction = 1;
  let glides = false;
  let changedAt = null;
  let painted = null;
  let moteCount = moteCountFor(0);

  function giveUp() {
    gaveUp = true;
  }

  function keep(loaded) {
    if (gaveUp) loaded.dispose();
    else world = loaded;
  }

  load({ canvas, palette, onLost: giveUp }).then(keep, giveUp);

  function follow(snapshot) {
    moteCount = moteCountFor(snapshot.starOwners?.length);
    const next = sceneShown(snapshot);
    const cameFrom = stepIndex;
    stepIndex = snapshot.stepIndex;
    if (next === scene) return;
    previous = scene;
    scene = next;
    glides = cameFrom !== null;
    direction = Math.sign(stepIndex - cameFrom) || 1;
    changedAt = null;
  }

  function draw(now) {
    if (!available()) return;
    changedAt ??= now;
    const seconds = (now - changedAt) / MILLISECONDS_PER_SECOND;
    const items = stageItems({
      scene,
      previous,
      seconds,
      direction,
      glides,
      calmMotion,
      light,
      moteCount,
    });
    const wanted = itemsKey(items);
    if (wanted === painted) return;
    painted = wanted;
    world.render(items);
  }

  function available() {
    return world !== null && !gaveUp;
  }

  function dispose() {
    world?.dispose();
    giveUp();
  }

  return { follow, draw, available, gaveUp: () => gaveUp, dispose };
}

function refuseWebgl() {
  return Promise.reject(new Error("WebGL is switched off"));
}

export function createStoryBackdrop({ doc, search, calmMotion, palette }) {
  const sky = doc.querySelector("#sky");
  const world = doc.querySelector("#world");
  const load = webglSwitchedOff(search) ? refuseWebgl : loadWorld;
  return createBackdropSwitch({
    flat: createBackdrop({ canvas: sky, calmMotion }),
    createDeep: () => createStage3d({ canvas: world, calmMotion, palette, load }),
    choice: stageChoice(search),
    show: showOnlyChanges((deepShown) => {
      world.hidden = !deepShown;
      sky.hidden = deepShown;
    }),
  });
}
