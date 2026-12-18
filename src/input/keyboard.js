import { clamp, decayed } from "../scoring.js";

const PLAYER_KEYS = [
  { left: "KeyA", right: "KeyD", action: "KeyW" },
  { left: "KeyJ", right: "KeyL", action: "KeyI" },
];
const MASH_IMPULSE = 0.18;
const MASH_HALF_LIFE_SECONDS = 0.35;

export function createKeyboardInput(target) {
  const heldKeys = new Set();
  const tappedSinceLastRead = new Set();
  const mashEnergy = [0, 0];

  target.addEventListener("keydown", (event) => {
    if (event.repeat) return;
    heldKeys.add(event.code);
    tappedSinceLastRead.add(event.code);
    const player = PLAYER_KEYS.findIndex((keys) => Object.values(keys).includes(event.code));
    if (player >= 0) mashEnergy[player] = clamp(mashEnergy[player] + MASH_IMPULSE, 0, 1);
  });
  target.addEventListener("keyup", (event) => heldKeys.delete(event.code));
  target.addEventListener("blur", () => heldKeys.clear());

  const isDown = (code) => heldKeys.has(code) || tappedSinceLastRead.has(code);

  function read(dt) {
    const inputs = PLAYER_KEYS.map((keys, player) => {
      mashEnergy[player] = decayed(mashEnergy[player], dt, MASH_HALF_LIFE_SECONDS);
      return {
        pressed: isDown(keys.action),
        x: Number(isDown(keys.right)) - Number(isDown(keys.left)),
        energy: mashEnergy[player],
      };
    });
    tappedSinceLastRead.clear();
    return inputs;
  }

  function settle() {
    mashEnergy.fill(0);
  }

  return { read, settle };
}
