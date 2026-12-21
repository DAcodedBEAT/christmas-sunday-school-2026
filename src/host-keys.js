export const HOST_KEYS = {
  Space: "advance",
  ArrowRight: "advance",
  PageDown: "advance",
  Enter: "advance",
  ArrowLeft: "back",
  PageUp: "back",
  Digit1: "awardGold",
  Digit2: "awardBlue",
  Digit3: "awardBoth",
  Digit9: "replay",
  Digit0: "skip",
  Equal: "toggleFullScreen",
  Minus: "connectJoyCon",
  BracketLeft: "calibrateLevel",
  BracketRight: "calibrateTiltedRight",
  Backquote: "toggleReadout",
  Backslash: "toggleMusic",
};

export const SHIFTED_HOST_KEYS = {
  KeyV: "toggleWindowDepth",
  KeyB: "identifyControllers",
  KeyS: "swapPlayers",
};

export const DEBUG_PANEL_KEYS = ["ArrowUp", "ArrowDown", "Enter"];
const PHASES_A_CLICK_LEAVES_ALONE = ["countdown", "playing", "round"];
const PHASES_THE_NUMBER_ROW_LEAVES_ALONE = [...PHASES_A_CLICK_LEAVES_ALONE, "howTo", "stuck"];

const CLICK_AFTER_FOCUS_MILLISECONDS = 400;
const NUMBER_ROW_KEYS = ["Digit1", "Digit2", "Digit3", "Digit9", "Digit0"];

export function hostActionFor(code, { debugOpen, shiftKey = false, phase = null }) {
  if (debugOpen && DEBUG_PANEL_KEYS.includes(code)) return null;
  if (
    !shiftKey &&
    NUMBER_ROW_KEYS.includes(code) &&
    PHASES_THE_NUMBER_ROW_LEAVES_ALONE.includes(phase)
  )
    return null;
  const shifted = shiftKey ? SHIFTED_HOST_KEYS[code] : null;
  return shifted ?? HOST_KEYS[code] ?? null;
}

export function withBrowserModifier({ metaKey, ctrlKey, altKey }) {
  return Boolean(metaKey || ctrlKey || altKey);
}

export function clickAdvances(phase, { overlayOpen }) {
  return !overlayOpen && !PHASES_A_CLICK_LEAVES_ALONE.includes(phase);
}

export function listenToHost({ target, frame, actions, debugOpen, overlayOpen, phase, after }) {
  function run(action) {
    action();
    after();
  }
  target.addEventListener("keydown", (event) => {
    if (withBrowserModifier(event)) return;
    const { code, shiftKey } = event;
    const action =
      actions[hostActionFor(code, { debugOpen: debugOpen(), shiftKey, phase: phase() })];
    if (!action || event.repeat || event.defaultPrevented) return;
    event.preventDefault();
    run(action);
  });
  let focusedAt = -Infinity;
  target.addEventListener("focus", () => {
    focusedAt = performance.now();
  });
  frame.addEventListener("click", (event) => {
    if (performance.now() - focusedAt < CLICK_AFTER_FOCUS_MILLISECONDS) return;
    if (event.button === 0 && clickAdvances(phase(), { overlayOpen: overlayOpen() }))
      run(actions.advance);
  });
}
