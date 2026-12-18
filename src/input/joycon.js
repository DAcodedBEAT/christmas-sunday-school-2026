import { IDLE_INPUT, createJoyConSlot } from "./joycon-slot.js";

const LIBRARY_URL = "../../vendor/joy-con-webhid/joy-con-webhid.es.js";
const PLAYER_COUNT = 2;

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

  return {
    connect,
    read: () => slots.map((slot) => slot?.read() ?? IDLE_INPUT),
    settle: () => connectedSlots().forEach((slot) => slot.settle()),
    captureLevel: () => connectedSlots().forEach((slot) => slot.captureLevel()),
    captureTiltedRight: () => connectedSlots().forEach((slot) => slot.captureTiltedRight()),
    status: () =>
      slots.map((slot) => (slot ? (slot.calibrated() ? "calibrated" : "connected") : "none")),
  };
}
