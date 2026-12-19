import { windowStage } from "../art/windows.js";
import { cameraAt, leanToward } from "./camera.js";
import { windowItems } from "./layers.js";

export function stageItems({
  scene,
  previous,
  seconds,
  direction,
  glides,
  calmMotion,
  light,
  moteCount,
}) {
  const camera = cameraAt(seconds, { direction, glides, calmMotion });
  const view = (sceneId, wallX, sceneSeconds) => ({
    sceneId,
    wallX,
    light,
    moteCount,
    calmMotion,
    lightSeconds: seconds,
    stage: windowStage(sceneId, sceneSeconds, { calmMotion }),
    camera: { cx: camera.sway.cx + leanToward(wallX), cy: camera.sway.cy },
  });
  const leaving = camera.gliding && previous !== null;
  return [
    ...(leaving ? windowItems(view(previous, camera.outgoingX, Infinity)) : []),
    ...(scene === null ? [] : windowItems(view(scene, camera.incomingX, camera.settledSeconds))),
  ];
}
