import { IDLE_INPUT, createJoyConSlot } from "./joycon-slot.js";
import { createRumblePlayer } from "./rumble-player.js";

const LIBRARY_URL = "../../vendor/joy-con-webhid/joy-con-webhid.es.js";
const NINTENDO = 0x057e;
const JOY_CON_LEFT = 0x2006;
const JOY_CON_RIGHT = 0x2007;
const JOY_CON_FILTERS = [JOY_CON_LEFT, JOY_CON_RIGHT].map((productId) => ({
  vendorId: NINTENDO,
  productId,
}));
const PLAYER_COUNT = 2;
const RUMBLE_LOW_HERTZ = 160;
const RUMBLE_HIGH_HERTZ = 320;
const ignoreRefusal = () => {};
const importLibrary = () => import(LIBRARY_URL);
const isJoyCon = (device) =>
  JOY_CON_FILTERS.some(
    ({ vendorId, productId }) => device.vendorId === vendorId && device.productId === productId,
  );
const vibrationEnabled = new WeakSet();

async function enableVibrationOnce(joyCon) {
  if (vibrationEnabled.has(joyCon)) return;
  await joyCon.enableVibration();
  vibrationEnabled.add(joyCon);
}

export async function pulseJoyCon(joyCon, { durationMs, strength }, wait = setTimeout) {
  await enableVibrationOnce(joyCon);
  await joyCon.rumble(RUMBLE_LOW_HERTZ, RUMBLE_HIGH_HERTZ, strength);
  await new Promise((resolve) => wait(resolve, durationMs));
  await joyCon.rumble(RUMBLE_LOW_HERTZ, RUMBLE_HIGH_HERTZ, 0);
}

function webHidAvailable() {
  return Boolean(globalThis.navigator?.hid);
}

export function createJoyConInput({ importer = importLibrary } = {}) {
  const slots = Array.from({ length: PLAYER_COUNT }, () => null);
  const opening = new Set();
  let libraryLoad = null;

  const connectedSlots = () => slots.filter(Boolean);

  function freeSlotOf(device) {
    const player = slots.findIndex((slot) => slot?.joyCon.device === device);
    if (player >= 0) slots[player] = null;
  }

  function loadLibrary() {
    libraryLoad ??= importer().catch((error) => {
      libraryLoad = null;
      throw error;
    });
    return libraryLoad;
  }

  async function openJoyCon(device) {
    const { JoyConLeft, JoyConRight } = await loadLibrary();
    const joyCon =
      device.productId === JOY_CON_LEFT ? new JoyConLeft(device) : new JoyConRight(device);
    await joyCon.open();
    await joyCon.enableStandardFullMode();
    await joyCon.enableIMUMode();
    return joyCon;
  }

  const isSeated = (device) => slots.some((slot) => slot?.joyCon.device === device);

  function assignToFreeSlot(joyCon) {
    const player = slots.indexOf(null);
    if (player < 0) return false;
    slots[player] = createJoyConSlot(joyCon);
    return true;
  }

  async function adopt(devices) {
    for (const device of devices.filter(isJoyCon)) {
      if (!slots.includes(null) || isSeated(device) || opening.has(device)) continue;
      opening.add(device);
      try {
        assignToFreeSlot(await openJoyCon(device));
      } finally {
        opening.delete(device);
      }
    }
  }

  async function connect() {
    if (!webHidAvailable() || !slots.includes(null)) return false;
    await adopt(await navigator.hid.requestDevice({ filters: JOY_CON_FILTERS }).catch(() => []));
    return true;
  }

  const reconnectGranted = async () => webHidAvailable() && adopt(await navigator.hid.getDevices());

  if (webHidAvailable()) {
    navigator.hid.addEventListener("disconnect", ({ device }) => freeSlotOf(device));
    navigator.hid.addEventListener("connect", ({ device }) => adopt([device]).catch(ignoreRefusal));
    loadLibrary().catch(ignoreRefusal);
    reconnectGranted().catch(ignoreRefusal);
  }

  function sendPulse(player, pulse) {
    const joyCon = slots[player]?.joyCon;
    if (joyCon) pulseJoyCon(joyCon, pulse).catch(ignoreRefusal);
  }

  return {
    connect,
    reconnectGranted,
    rumble: createRumblePlayer(sendPulse),
    read: () => slots.map((slot) => slot?.read() ?? IDLE_INPUT),
    swap: () => ([slots[0], slots[1]] = [slots[1], slots[0]]),
    settle: () => connectedSlots().forEach((slot) => slot.settle()),
    captureLevel: () => connectedSlots().forEach((slot) => slot.captureLevel()),
    captureTiltedRight: () => connectedSlots().forEach((slot) => slot.captureTiltedRight()),
    status: () =>
      slots.map((slot) => (slot ? (slot.calibrated() ? "calibrated" : "connected") : "none")),
  };
}
