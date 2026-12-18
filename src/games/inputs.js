const PLAYER_COUNT = 2;
const MOVEMENT_THAT_COUNTS_AS_INPUT = 0.05;

function finiteOrZero(value) {
  return Number.isFinite(value) ? value : 0;
}

function playerInput(input = {}) {
  return {
    pressed: Boolean(input.pressed),
    action: Boolean(input.action),
    swing: Boolean(input.swing),
    x: finiteOrZero(input.x),
    energy: finiteOrZero(input.energy),
  };
}

export function bothPlayers(inputs = []) {
  return Array.from({ length: PLAYER_COUNT }, (_, player) => playerInput(inputs[player] ?? {}));
}

function playerActed({ pressed, action, swing, x, energy }) {
  const moved = Math.max(Math.abs(x), Math.abs(energy)) > MOVEMENT_THAT_COUNTS_AS_INPUT;
  return pressed || action || swing || moved;
}

export function anyoneActed(inputs) {
  return bothPlayers(inputs).some(playerActed);
}
