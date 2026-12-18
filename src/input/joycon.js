import { nextShake, shakeEnergy, STILL_SHAKE, tiltSteering } from "./motion.js";

const LIBRARY_URL = "../../vendor/joy-con-webhid/joy-con-webhid.es.js";
const PLAYER_COUNT = 2;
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
// unverified: a sideways Joy-Con tilted left/right shifts gravity along its long axis, reported as x
const STEERING_AXIS = "x";
// unverified: tilting a sideways Joy-Con (L) to the right makes its x reading positive
const LEFT_JOY_CON_STEERING_SIGN = 1;
// unverified: Joy-Con (R) held sideways faces the other way, so its x axis is reversed
const RIGHT_JOY_CON_STEERING_SIGN = -1;
// unverified: accelerometers[].{x,y,z}.acc arrive in g (library scales counts by 0.000244)
const LIBRARY_ACCELERATION_TO_G = 1;
const MILLISECONDS_PER_SECOND = 1000;

function idleInput() {
  return { pressed: false, x: 0, energy: 0 };
}

function webHidAvailable() {
  return Boolean(globalThis.navigator?.hid);
}

function steeringSignFor(joyCon) {
  const isLeft = joyCon.device.productId === JOY_CON_LEFT_PRODUCT_ID;
  return isLeft ? LEFT_JOY_CON_STEERING_SIGN : RIGHT_JOY_CON_STEERING_SIGN;
}

function averageAcceleration(accelerometers) {
  const averageOf = (axis) =>
    (accelerometers.reduce((sum, reading) => sum + reading[axis].acc, 0) / accelerometers.length) *
    LIBRARY_ACCELERATION_TO_G;
  return { x: averageOf("x"), y: averageOf("y"), z: averageOf("z") };
}

function anyButtonDown(buttonStatus) {
  return PRESS_BUTTONS.some((button) => buttonStatus?.[button] === true);
}

function updateButtons(slot, buttonStatus) {
  slot.pressed = anyButtonDown(buttonStatus);
  slot.pressedSinceLastRead ||= slot.pressed;
}

function updateMotion(slot, accelerometers, timeStamp) {
  if (!accelerometers?.length) return;
  const sample = averageAcceleration(accelerometers);
  const seconds = timeStamp / MILLISECONDS_PER_SECOND;
  slot.shake = nextShake(slot.shake, sample, seconds - (slot.lastSampleSeconds ?? seconds));
  slot.lastSampleSeconds = seconds;
  slot.x = tiltSteering(sample, STEERING_AXIS, slot.steeringSign);
}

function updateSlot(slot, { detail, timeStamp }) {
  updateButtons(slot, detail.buttonStatus);
  updateMotion(slot, detail.accelerometers, timeStamp);
}

function attachSlot(joyCon) {
  const slot = {
    joyCon,
    steeringSign: steeringSignFor(joyCon),
    shake: STILL_SHAKE,
    lastSampleSeconds: null,
    pressed: false,
    pressedSinceLastRead: false,
    x: 0,
  };
  joyCon.addEventListener("hidinput", (event) => updateSlot(slot, event));
  return slot;
}

function slotInput(slot) {
  if (!slot) return idleInput();
  const pressed = slot.pressed || slot.pressedSinceLastRead;
  slot.pressedSinceLastRead = false;
  return { pressed, x: slot.x, energy: shakeEnergy(slot.shake) };
}

export function createJoyConInput() {
  const slots = Array.from({ length: PLAYER_COUNT }, () => null);
  let libraryLoad = null;

  function freeSlotOf(device) {
    const player = slots.findIndex((slot) => slot?.joyCon.device === device);
    if (player >= 0) slots[player] = null;
  }

  function loadLibrary() {
    libraryLoad ??= import(LIBRARY_URL).then((library) => {
      navigator.hid.addEventListener("disconnect", ({ device }) => freeSlotOf(device));
      return library;
    });
    return libraryLoad;
  }

  function isUnassigned(joyCon) {
    return !slots.some((slot) => slot?.joyCon.device === joyCon.device);
  }

  async function requestUnassignedJoyCon() {
    const { connectJoyCon, connectedJoyCons } = await loadLibrary();
    await connectJoyCon();
    return [...connectedJoyCons.values()].find(isUnassigned);
  }

  function assignToFreeSlot(joyCon) {
    const player = slots.indexOf(null);
    if (!joyCon || player < 0) return false;
    slots[player] = attachSlot(joyCon);
    return true;
  }

  async function connect() {
    if (!webHidAvailable() || !slots.includes(null)) return false;
    return assignToFreeSlot(await requestUnassignedJoyCon());
  }

  function read() {
    return slots.map(slotInput);
  }

  function connectedCount() {
    return slots.filter(Boolean).length;
  }

  return { connect, read, connectedCount };
}
