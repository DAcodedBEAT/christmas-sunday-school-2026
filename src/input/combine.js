function strongerSteering(first, second) {
  return Math.abs(second) > Math.abs(first) ? second : first;
}

function mergedInput(first, second) {
  return {
    pressed: first.pressed || second.pressed,
    x: strongerSteering(first.x, second.x),
    energy: Math.max(first.energy, second.energy),
  };
}

export function combineInputs(first, second) {
  return first.map((input, player) => mergedInput(input, second[player]));
}
