import { sceneShown } from "../backdrop.js";

const DEEP_BY_DEFAULT = true;
export const SLOW = { framesPerSecond: 20, seconds: 3, pauseSeconds: 1 };

const STAGE_PARAM = "stage";
const DEEP_BY_STAGE = { "3d": true, "2d": false };
const WEBGL_PARAM = "webgl";
const OFF = "off";
const MILLISECONDS_PER_SECOND = 1000;

export function stageChoice(search) {
  const asked = DEEP_BY_STAGE[new URLSearchParams(search).get(STAGE_PARAM)];
  return { deep: asked ?? DEEP_BY_DEFAULT, forced: asked !== undefined };
}

export function webglSwitchedOff(search) {
  return new URLSearchParams(search).get(WEBGL_PARAM) === OFF;
}

export function createSlownessWatch() {
  let slowSeconds = 0;
  return function tooSlow(frameSeconds) {
    const slow = frameSeconds > 1 / SLOW.framesPerSecond && frameSeconds < SLOW.pauseSeconds;
    slowSeconds = slow ? slowSeconds + frameSeconds : 0;
    return slowSeconds >= SLOW.seconds;
  };
}

export function createBackdropSwitch({ flat, createDeep, choice, show }) {
  const tooSlow = createSlownessWatch();
  let wanted = choice.deep;
  let checksSpeed = !choice.forced;
  let deep = null;
  let followed = null;
  let drawnAt = null;

  function deepStage() {
    if (deep === null) {
      deep = createDeep();
      if (followed !== null) deep.follow(followed);
    }
    return deep;
  }

  function follow(snapshot) {
    followed = snapshot;
    flat.follow(snapshot);
    deep?.follow(snapshot);
  }

  function giveUpWhenSlow(now) {
    const frameSeconds = (now - (drawnAt ?? now)) / MILLISECONDS_PER_SECOND;
    drawnAt = now;
    const showsWindow = followed !== null && sceneShown(followed) !== null;
    if (checksSpeed && showsWindow && tooSlow(frameSeconds)) wanted = false;
  }

  function draw(dt, now) {
    const deepShown = wanted && deepStage().available();
    if (deepShown) {
      deep.draw(now);
      giveUpWhenSlow(now);
    } else {
      flat.draw(dt);
      drawnAt = null;
    }
    show(deepShown);
  }

  function toggle() {
    wanted = !wanted;
    checksSpeed = false;
  }

  return { follow, draw, toggle };
}
