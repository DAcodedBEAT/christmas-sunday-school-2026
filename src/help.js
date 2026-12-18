export const HOST_KEY_GROUPS = [
  {
    name: "Move on",
    keys: "Space, Right arrow, PageDown, Enter, click",
    codes: ["Space", "ArrowRight", "PageDown", "Enter"],
  },
  { name: "Back", keys: "Left arrow, PageUp", codes: ["ArrowLeft", "PageUp"] },
  { name: "Skip a card", keys: "0", codes: ["Digit0"] },
  {
    name: "Award a game",
    keys: "1 Gold, 2 Blue, 3 both",
    codes: ["Digit1", "Digit2", "Digit3"],
  },
  { name: "Replay a game", keys: "9", codes: ["Digit9"] },
  { name: "Full screen", keys: "=", codes: ["Equal"] },
  { name: "Music", keys: "\\", codes: ["Backslash"] },
  { name: "3D windows", keys: "Shift+V on or off", codes: ["KeyV"] },
  {
    name: "Joy-Con",
    keys: "- connect, [ ] calibrate",
    codes: ["Minus", "BracketLeft", "BracketRight"],
  },
  {
    name: "Check",
    keys: "P pre-flight, ` readout, H this help, Shift+D debug",
    codes: ["KeyP", "Backquote", "KeyH", "KeyD"],
  },
];

export const PLAYER_KEY_GROUPS = [
  { name: "Gold", keys: "A  W  D" },
  { name: "Blue", keys: "J  I  L" },
];

export const TROUBLES = [
  {
    trouble: "A game is stuck or broken",
    fix: "Press 0 to skip it, 9 to play it again, or 1, 2, 3 to award it by hand.",
  },
  { trouble: "“Everyone say” does not register", fix: "Press Space to move on." },
  {
    trouble: "No time for the bonus round",
    fix: "Press 0 to skip it. It drops out by itself when running late.",
  },
  { trouble: "A controller drops", fix: "Play on the keyboard: Gold A W D, Blue J I L." },
  { trouble: "The screen looks odd", fix: "Press Cmd+Shift+R to reload fully." },
  {
    trouble: "The windows look wrong or the screen is slow",
    fix: "Press Shift+V to switch the 3D windows off.",
  },
  { trouble: "No sound", fix: "Press P, then T for a test chime. Check the Mac's volume." },
  {
    trouble: "The microphone is blocked",
    fix: "Press P, then M, and click Allow in Chrome.",
  },
  { trouble: "Lost your place", fix: "Press Shift+D and pick a card with Up, Down and Enter." },
];

export function documentedCodes() {
  return new Set(HOST_KEY_GROUPS.flatMap(({ codes }) => codes));
}
