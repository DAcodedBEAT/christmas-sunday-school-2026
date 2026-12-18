import { createCradle } from "./cradle.js";
import { createDoves } from "./doves.js";
import { createDraw } from "./draw.js";
import { createEcho } from "./echo.js";
import { createGentle } from "./gentle.js";
import { createGifts } from "./gifts.js";
import { createLamp } from "./lamp.js";
import { createRace } from "./race.js";
import { createRoad } from "./road.js";
import { createSteer } from "./steer.js";
import { createStill } from "./still.js";
import { createWatch } from "./watch.js";

const FACTORIES = {
  cradle: createCradle,
  doves: createDoves,
  draw: createDraw,
  echo: createEcho,
  gentle: createGentle,
  gifts: createGifts,
  lamp: createLamp,
  race: createRace,
  road: createRoad,
  steer: createSteer,
  still: createStill,
  watch: createWatch,
};

export function createGame({ type, settings }) {
  return FACTORIES[type](settings);
}
