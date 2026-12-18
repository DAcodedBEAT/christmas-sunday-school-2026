const CONNECTED_STATES = ["connected", "calibrated"];

function modeOfPlayer(joyConState, gamepadState) {
  if (CONNECTED_STATES.includes(joyConState)) return "motion";
  return CONNECTED_STATES.includes(gamepadState) ? "buttons" : "keys";
}

export function playerControlModes({ joyCons, gamepads }) {
  return joyCons.map((joyConState, player) => modeOfPlayer(joyConState, gamepads[player]));
}

export function sharedControlMode(playerModes) {
  return playerModes.every((mode) => mode === playerModes[0]) ? playerModes[0] : "mixed";
}

export function stepsFor(explainer, playerModes) {
  const mode = sharedControlMode(playerModes);
  return explainer.steps.map((step) => (typeof step === "string" ? step : step[mode]));
}
