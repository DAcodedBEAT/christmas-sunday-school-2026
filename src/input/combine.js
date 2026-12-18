function strongerSteering(first, second) {
  return Math.abs(second) > Math.abs(first) ? second : first;
}

function mergedInput(first, second) {
  return {
    pressed: first.pressed || second.pressed,
    action: first.action || second.action,
    swing: first.swing || second.swing,
    x: strongerSteering(first.x, second.x),
    energy: Math.max(first.energy, second.energy),
  };
}

function mergedPlayers(first, second) {
  return first.map((input, player) => mergedInput(input, second[player]));
}

export function combineInputs(...sources) {
  return sources.reduce(mergedPlayers);
}
