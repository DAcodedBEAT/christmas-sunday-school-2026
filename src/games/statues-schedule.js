import { lerp } from "./blend.js";

export const DARK = "dark";
export const WARNING = "warning";
export const LIGHT = "light";

export const DARK_SECONDS = { shortest: 3.5, longest: 6.5 };
export const LIGHT_SECONDS = { shortest: 1.8, longest: 3 };
export const WARNING_SECONDS = 0.6;

function darkSeconds(progress, random) {
  const longest = lerp(DARK_SECONDS.longest, DARK_SECONDS.shortest, progress);
  return lerp(DARK_SECONDS.shortest, longest, random());
}

function lightSeconds(random) {
  return lerp(LIGHT_SECONDS.shortest, LIGHT_SECONDS.longest, random());
}

export function nightSchedule({ seconds, random }) {
  const phases = [];
  let time = 0;
  const add = (kind, length) => {
    phases.push({ kind, from: time, until: time + length });
    time += length;
  };
  while (time < seconds) {
    add(DARK, darkSeconds(Math.min(time / seconds, 1), random));
    add(WARNING, WARNING_SECONDS);
    add(LIGHT, lightSeconds(random));
  }
  return phases;
}

export function phaseIndexAt(schedule, time) {
  const index = schedule.findIndex((phase) => time < phase.until);
  return index < 0 ? schedule.length - 1 : index;
}
