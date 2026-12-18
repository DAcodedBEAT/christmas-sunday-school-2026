const PLAYER_COUNT = 2;

function finiteOrZero(value) {
  return Number.isFinite(value) ? value : 0;
}

function playerInput(input = {}) {
  return {
    pressed: Boolean(input.pressed),
    action: Boolean(input.action),
    x: finiteOrZero(input.x),
    energy: finiteOrZero(input.energy),
  };
}

export function bothPlayers(inputs = []) {
  return Array.from({ length: PLAYER_COUNT }, (_, player) => playerInput(inputs[player] ?? {}));
}
