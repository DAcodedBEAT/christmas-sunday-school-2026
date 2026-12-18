import { createDraw } from "./draw.js";
import { createGentle } from "./gentle.js";
import { createRace } from "./race.js";
import { createSteer } from "./steer.js";
import { createStill } from "./still.js";

const FACTORIES = {
  draw: createDraw,
  gentle: createGentle,
  race: createRace,
  steer: createSteer,
  still: createStill,
};

export function createGame({ type, settings }) {
  return FACTORIES[type](settings);
}
