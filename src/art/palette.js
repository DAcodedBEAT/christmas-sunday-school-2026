export const PALETTE = {
  lead: "#17101f",
  light: "#fff3c4",
  night1: "#161c56",
  night2: "#1f318f",
  night3: "#2f52c8",
  night4: "#5c7fe8",
  violet: "#7440b0",
  green1: "#154a38",
  green2: "#2c8050",
  green3: "#7ab648",
  ruby: "#cf3a3f",
  amber1: "#a8501c",
  amber2: "#e58a2a",
  sand: "#dcbc78",
  flesh: "#d99a6c",
  white: "#efe6d2",
  brown: "#6b4328",
  stone: "#847a9c",
  gold: "#ffb703",
  blue: "#8ecae6",
  wall: "#231930",
  wallLight: "#30243f",
  unlitDark: "#2b2139",
  unlitMid: "#3d3050",
  unlitPale: "#5c4f70",
};

export const LEGEND = {
  ".": null,
  "#": "lead",
  L: "light",
  1: "night1",
  2: "night2",
  3: "night3",
  4: "night4",
  V: "violet",
  G: "green1",
  g: "green2",
  k: "green3",
  R: "ruby",
  A: "amber1",
  a: "amber2",
  S: "sand",
  F: "flesh",
  W: "white",
  N: "brown",
  Y: "stone",
  O: "gold",
  U: "blue",
};

const UNLIT_PALE = ["light", "white", "sand", "gold", "blue"];
const UNLIT_MID = ["night4", "green3", "amber2", "flesh", "stone", "ruby"];

export function unlit(color) {
  if (color === null || color === "lead") return color;
  if (UNLIT_PALE.includes(color)) return "unlitPale";
  return UNLIT_MID.includes(color) ? "unlitMid" : "unlitDark";
}
