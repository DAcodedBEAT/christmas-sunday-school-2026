import { createCradle } from "./cradle.js";
import { createDoves } from "./doves.js";
import { createEcho } from "./echo.js";
import { createGifts } from "./gifts.js";
import { createLamp } from "./lamp.js";
import { createLeap } from "./leap.js";
import { createRoad } from "./road.js";
import { createStill } from "./still.js";
import { createTell } from "./tell.js";
import { createWatch } from "./watch.js";

const FACTORIES = {
  cradle: createCradle,
  doves: createDoves,
  echo: createEcho,
  gifts: createGifts,
  lamp: createLamp,
  leap: createLeap,
  road: createRoad,
  still: createStill,
  tell: createTell,
  watch: createWatch,
};

export function createGame({ type, settings }) {
  return FACTORIES[type](settings);
}
