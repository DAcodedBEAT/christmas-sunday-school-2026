import { IDLE_INPUT, createJoyConSlot } from "./joycon-slot.js";
import { createRumblePlayer } from "./rumble-player.js";

const LIBRARY_URL = "../../vendor/joy-con-webhid/joy-con-webhid.es.js";
const PLAYER_COUNT = 2;
const RUMBLE_LOW_HERTZ = 160;
const RUMBLE_HIGH_HERTZ = 320;
const ignoreRefusal = () => {};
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

export function createJoyConInput() {
  const slots = Array.from({ length: PLAYER_COUNT }, () => null);
  let libraryLoad = null;

  const connectedSlots = () => slots.filter(Boolean);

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
    slots[player] = createJoyConSlot(joyCon);
    return true;
  }

  async function connect() {
    if (!webHidAvailable() || !slots.includes(null)) return false;
    return assignToFreeSlot(await requestUnassignedJoyCon());
  }

  function sendPulse(player, pulse) {
    const joyCon = slots[player]?.joyCon;
    if (joyCon) pulseJoyCon(joyCon, pulse).catch(ignoreRefusal);
  }

  return {
    connect,
    rumble: createRumblePlayer(sendPulse),
    read: () => slots.map((slot) => slot?.read() ?? IDLE_INPUT),
    settle: () => connectedSlots().forEach((slot) => slot.settle()),
    captureLevel: () => connectedSlots().forEach((slot) => slot.captureLevel()),
    captureTiltedRight: () => connectedSlots().forEach((slot) => slot.captureTiltedRight()),
    status: () =>
      slots.map((slot) => (slot ? (slot.calibrated() ? "calibrated" : "connected") : "none")),
  };
}
