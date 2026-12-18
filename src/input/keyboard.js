import { createMashMeter } from "./mash.js";

const PLAYER_KEYS = [
  { left: "KeyA", right: "KeyD", action: "KeyW" },
  { left: "KeyJ", right: "KeyL", action: "KeyI" },
];

export function createKeyboardInput(target) {
  const heldKeys = new Set();
  const tappedSinceLastRead = new Set();
  const mashMeters = PLAYER_KEYS.map(createMashMeter);

  target.addEventListener("keydown", (event) => {
    if (event.repeat) return;
    if (event.metaKey) {
      heldKeys.clear();
      return;
    }
    heldKeys.add(event.code);
    tappedSinceLastRead.add(event.code);
    const player = PLAYER_KEYS.findIndex((keys) => Object.values(keys).includes(event.code));
    mashMeters[player]?.tap();
  });
  target.addEventListener("keyup", (event) => heldKeys.delete(event.code));
  target.addEventListener("blur", () => heldKeys.clear());

  const isDown = (code) => heldKeys.has(code) || tappedSinceLastRead.has(code);

  function read(dt) {
    const inputs = PLAYER_KEYS.map((keys, player) => ({
      pressed: Object.values(keys).some(isDown),
      action: isDown(keys.action),
      swing: tappedSinceLastRead.has(keys.action),
      x: Number(isDown(keys.right)) - Number(isDown(keys.left)),
      energy: mashMeters[player].read(dt),
    }));
    tappedSinceLastRead.clear();
    return inputs;
  }

  function settle() {
    mashMeters.forEach((meter) => meter.settle());
  }

  return { read, settle };
}
