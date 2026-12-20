import {
  calibratedSteering,
  isSwing,
  length,
  sidewaysPart,
  nextShake,
  scaled,
  shakeEnergy,
  STILL_SHAKE,
  tiltSteering,
} from "./motion.js";

const JOY_CON_LEFT_PRODUCT_ID = 0x2006;
const PRESS_BUTTONS = [
  "a",
  "b",
  "x",
  "y",
  "up",
  "down",
  "left",
  "right",
  "l",
  "zl",
  "r",
  "zr",
  "sl",
  "sr",
];
const UNCALIBRATED_STEERING_AXIS = "x";
const UNCALIBRATED_STEERING_SIGN = { left: 1, right: -1 };
const UNCALIBRATED_GRAVITY_UNIT = 1;
const MILLISECONDS_PER_SECOND = 1000;
const STALE_REPORT_MS = 300;
const MIN_TILT_SHARE = 0.25;

export const IDLE_INPUT = { pressed: false, action: false, swing: false, x: 0, energy: 0 };

function averageAcceleration(accelerometers) {
  const averageOf = (axis) =>
    accelerometers.reduce((sum, reading) => sum + reading[axis].acc, 0) / accelerometers.length;
  return { x: averageOf("x"), y: averageOf("y"), z: averageOf("z") };
}

function anyButtonDown(buttonStatus) {
  return PRESS_BUTTONS.some((button) => buttonStatus?.[button] === true);
}

const SHORTEST_REPORT_GAP_SECONDS = 0.01;

export function createJoyConSlot(joyCon) {
  const side = joyCon.device.productId === JOY_CON_LEFT_PRODUCT_ID ? "left" : "right";
  let pressed = false;
  let pressedSinceLastRead = false;
  let shake = STILL_SHAKE;
  let lastSampleSeconds = null;
  let lastSwingSeconds = -Infinity;
  let swungSinceLastRead = false;
  let buttonWasDown = false;
  let latestSample = null;
  let level = null;
  let tiltedRight = null;
  let gravityUnit = UNCALIBRATED_GRAVITY_UNIT;
  let lastReportMs = -Infinity;

  function updateButtons(buttonStatus) {
    pressed = anyButtonDown(buttonStatus);
    pressedSinceLastRead ||= pressed;
    if (pressed && !buttonWasDown) swungSinceLastRead = true;
    buttonWasDown = pressed;
  }

  function updateMotion(accelerometers, timeStamp) {
    if (!accelerometers?.length) return;
    latestSample = averageAcceleration(accelerometers);
    const seconds = timeStamp / MILLISECONDS_PER_SECOND;
    const sampleInG = scaled(latestSample, 1 / gravityUnit);
    const elapsed = Math.max(seconds - (lastSampleSeconds ?? seconds), SHORTEST_REPORT_GAP_SECONDS);
    if (isSwing(sampleInG, shake.previous, elapsed, seconds - lastSwingSeconds, shake.peak)) {
      swungSinceLastRead = true;
      lastSwingSeconds = seconds;
    }
    shake = nextShake(shake, sampleInG, elapsed);
    lastSampleSeconds = seconds;
  }

  joyCon.addEventListener("hidinput", ({ detail, timeStamp }) => {
    lastReportMs = timeStamp;
    updateButtons(detail.buttonStatus);
    updateMotion(detail.accelerometers, timeStamp);
  });

  function steering() {
    if (!latestSample) return 0;
    if (level && tiltedRight) return calibratedSteering(latestSample, level, tiltedRight);
    return tiltSteering(latestSample, UNCALIBRATED_STEERING_AXIS, UNCALIBRATED_STEERING_SIGN[side]);
  }

  function captureLevel() {
    if (!latestSample || length(latestSample) === 0) return;
    level = latestSample;
    gravityUnit = length(latestSample);
    shake = STILL_SHAKE;
  }

  function captureTiltedRight() {
    if (!latestSample || !level) return;
    if (length(sidewaysPart(latestSample, level)) < MIN_TILT_SHARE * length(level)) return;
    tiltedRight = latestSample;
  }

  function read(nowMs = performance.now()) {
    const stale = nowMs - lastReportMs > STALE_REPORT_MS;
    if (stale) {
      pressed = false;
      buttonWasDown = false;
    }
    const pressedNow = !stale && (pressed || pressedSinceLastRead);
    pressedSinceLastRead = false;
    const swing = swungSinceLastRead;
    swungSinceLastRead = false;
    return {
      pressed: pressedNow,
      action: pressedNow,
      swing,
      x: stale ? 0 : steering(),
      energy: stale ? 0 : shakeEnergy(shake),
    };
  }

  function settle() {
    shake = STILL_SHAKE;
  }

  return {
    joyCon,
    read,
    settle,
    captureLevel,
    captureTiltedRight,
    calibrated: () => Boolean(level && tiltedRight),
  };
}
