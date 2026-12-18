import {
  calibratedSteering,
  length,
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
// unverified until calibrated: a sideways Joy-Con tilted left/right shifts gravity along x
const UNCALIBRATED_STEERING_AXIS = "x";
// unverified until calibrated: Joy-Con (L) tilted right reads positive, Joy-Con (R) negative
const UNCALIBRATED_STEERING_SIGN = { left: 1, right: -1 };
// unverified until calibrated: accelerometers[].{x,y,z}.acc arrive in g
const UNCALIBRATED_GRAVITY_UNIT = 1;
const MILLISECONDS_PER_SECOND = 1000;

export const IDLE_INPUT = { pressed: false, action: false, x: 0, energy: 0 };

function averageAcceleration(accelerometers) {
  const averageOf = (axis) =>
    accelerometers.reduce((sum, reading) => sum + reading[axis].acc, 0) / accelerometers.length;
  return { x: averageOf("x"), y: averageOf("y"), z: averageOf("z") };
}

function anyButtonDown(buttonStatus) {
  return PRESS_BUTTONS.some((button) => buttonStatus?.[button] === true);
}

export function createJoyConSlot(joyCon) {
  const side = joyCon.device.productId === JOY_CON_LEFT_PRODUCT_ID ? "left" : "right";
  let pressed = false;
  let pressedSinceLastRead = false;
  let shake = STILL_SHAKE;
  let lastSampleSeconds = null;
  let latestSample = null;
  let level = null;
  let tiltedRight = null;
  let gravityUnit = UNCALIBRATED_GRAVITY_UNIT;

  function updateButtons(buttonStatus) {
    pressed = anyButtonDown(buttonStatus);
    pressedSinceLastRead ||= pressed;
  }

  function updateMotion(accelerometers, timeStamp) {
    if (!accelerometers?.length) return;
    latestSample = averageAcceleration(accelerometers);
    const seconds = timeStamp / MILLISECONDS_PER_SECOND;
    const sampleInG = scaled(latestSample, 1 / gravityUnit);
    shake = nextShake(shake, sampleInG, seconds - (lastSampleSeconds ?? seconds));
    lastSampleSeconds = seconds;
  }

  joyCon.addEventListener("hidinput", ({ detail, timeStamp }) => {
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
    if (latestSample) tiltedRight = latestSample;
  }

  function read() {
    const pressedNow = pressed || pressedSinceLastRead;
    pressedSinceLastRead = false;
    return { pressed: pressedNow, action: pressedNow, x: steering(), energy: shakeEnergy(shake) };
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
