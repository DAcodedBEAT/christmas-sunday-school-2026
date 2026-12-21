export const HOST_KEY_GROUPS = [
  {
    name: "Move on",
    keys: "Space, Right arrow, PageDown, Enter, click",
    codes: ["Space", "ArrowRight", "PageDown", "Enter"],
  },
  { name: "Back", keys: "Left arrow, PageUp", codes: ["ArrowLeft", "PageUp"] },
  { name: "Skip a card", keys: "0 (Shift+0 during a game)", codes: ["Digit0"] },
  {
    name: "Award a game",
    keys: "1 Gold, 2 Blue, 3 both (Shift+ during a game)",
    codes: ["Digit1", "Digit2", "Digit3"],
  },
  { name: "Replay a game", keys: "9 (Shift+9 during a game)", codes: ["Digit9"] },
  { name: "Full screen", keys: "=", codes: ["Equal"] },
  { name: "Music", keys: "\\", codes: ["Backslash"] },
  { name: "3D windows", keys: "Shift+V on or off", codes: ["KeyV"] },
  {
    name: "Joy-Con",
    keys: "- connect, [ ] calibrate, Shift+B buzz each, Shift+S swap Gold and Blue",
    codes: ["Minus", "BracketLeft", "BracketRight", "KeyB", "KeyS"],
  },
  {
    name: "Check",
    keys: "P pre-flight, ` readout, H this help, Shift+D debug",
    codes: ["KeyP", "Backquote", "KeyH", "KeyD"],
  },
];

export const PLAYER_KEY_GROUPS = [
  { name: "Gold", keys: "A left, W middle, D right" },
  { name: "Blue", keys: "J left, I middle, L right" },
];

export const TROUBLES = [
  {
    trouble: "A game is stuck or broken",
    fix: "Click Skip card, Replay round or an award button in the host window. In the game window hold Shift and press 0, 9 or 1, 2, 3.",
  },
  {
    trouble: "“Everyone say” does not register",
    fix: "Shout again, all together. Press Space to move on if it stays quiet.",
  },
  {
    trouble: "No time for the bonus round",
    fix: "Click Skip card in the host window. It drops out by itself when running late.",
  },
  {
    trouble: "A controller drops",
    fix: "Play on the keyboard: Gold A W D, Blue J I L.",
  },
  {
    trouble: "The screen looks odd",
    fix: "Press Shift+V first (3D windows off). A full reload with Cmd+Shift+R sends the game back to the title and loses the stars.",
  },
  {
    trouble: "The windows look wrong or the screen is slow",
    fix: "Press Shift+V to switch the 3D windows off.",
  },
  {
    trouble: "No sound",
    fix: "Press P, then T for a test chime. Check the Mac's volume.",
  },
  {
    trouble: "The microphone is blocked",
    fix: "Press P, then M, and click Allow in Chrome. If Chrome never asked, click the lock icon in the address bar.",
  },
  {
    trouble: "Skip a quiz statement",
    fix: "Press 0.",
  },
  {
    trouble: "Lost your place",
    fix: "Use Jump to a card in the host window. Last resort: Shift+D, then Up, Down and Enter.",
  },
];

export function documentedCodes() {
  return new Set(HOST_KEY_GROUPS.flatMap(({ codes }) => codes));
}
