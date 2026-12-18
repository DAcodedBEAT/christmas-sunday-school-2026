import { clamp, decayed } from "../scoring.js";

const MASH_IMPULSE = 0.18;
const MASH_HALF_LIFE_SECONDS = 0.35;

export function createMashMeter() {
  let energy = 0;

  return {
    tap: () => (energy = clamp(energy + MASH_IMPULSE, 0, 1)),
    settle: () => (energy = 0),
    read(dt) {
      energy = decayed(energy, dt, MASH_HALF_LIFE_SECONDS);
      return energy;
    },
  };
}
