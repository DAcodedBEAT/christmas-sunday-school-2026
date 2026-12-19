const PLAYER_COUNT = 2;
const BOOST_MULTIPLIER = 1.4;
const BOOST_SECONDS = 3;
const COOLDOWN_SECONDS = 5;
const FULL_ENERGY = 1;

const isKnown = (value) => Number.isFinite(value);

export function trailingPlayer(progress) {
  if (!Array.isArray(progress) || progress.length !== PLAYER_COUNT) return null;
  if (!progress.every(isKnown) || progress[0] === progress[1]) return null;
  return progress[0] < progress[1] ? 0 : 1;
}

export function totalProgress(progress) {
  return Array.isArray(progress) ? progress.filter(isKnown).reduce((a, b) => a + b, 0) : progress;
}

export function createBoost() {
  let player = null;
  let secondsLeft = 0;
  let cooldown = 0;

  function onCheer(progress) {
    const trailing = trailingPlayer(progress);
    if (trailing === null || secondsLeft > 0 || cooldown > 0) return;
    player = trailing;
    secondsLeft = BOOST_SECONDS;
  }

  function tick(dt) {
    if (secondsLeft > 0) {
      secondsLeft = Math.max(0, secondsLeft - dt);
      if (secondsLeft === 0) cooldown = COOLDOWN_SECONDS;
    } else {
      cooldown = Math.max(0, cooldown - dt);
    }
  }

  function scale(inputs) {
    if (secondsLeft <= 0) return inputs;
    return inputs.map((input, index) =>
      index === player && input
        ? { ...input, energy: Math.min(FULL_ENERGY, input.energy * BOOST_MULTIPLIER) }
        : input,
    );
  }

  function reset() {
    player = null;
    secondsLeft = 0;
    cooldown = 0;
  }

  const state = () => (secondsLeft > 0 ? { player, secondsLeft } : null);

  return { onCheer, tick, scale, reset, state };
}
