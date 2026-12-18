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

export const DEBUG_PANEL_KEYS = ["ArrowUp", "ArrowDown", "Enter"];
const PHASES_A_CLICK_LEAVES_ALONE = ["countdown", "playing"];

export function hostActionFor(code, { debugOpen }) {
  if (debugOpen && DEBUG_PANEL_KEYS.includes(code)) return null;
  return HOST_KEYS[code] ?? null;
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
    const action = actions[hostActionFor(event.code, { debugOpen: debugOpen() })];
    if (!action || event.repeat || event.defaultPrevented) return;
    event.preventDefault();
    run(action);
  });
  frame.addEventListener("click", (event) => {
    if (event.button === 0 && clickAdvances(phase(), { overlayOpen: overlayOpen() }))
      run(actions.advance);
  });
}
