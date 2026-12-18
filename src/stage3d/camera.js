export const SWAY = {
  reachX: 3,
  reachY: 1,
  stepSeconds: 0.35,
  secondsPerSwingX: 14,
  secondsPerSwingY: 9.8,
};
export const GLIDE = { seconds: 1.2, distance: 320 };
export const LEAN_REACH = 3;

const FULL_TURN = Math.PI * 2;
const AT_REST = { cx: 0, cy: 0 };

function wholePixels(value) {
  return Math.round(value) || 0;
}

function swing(seconds, reach, secondsPerSwing) {
  return wholePixels(reach * Math.sin((FULL_TURN * seconds) / secondsPerSwing));
}

export function swayAt(seconds, { calmMotion = false } = {}) {
  if (calmMotion || !Number.isFinite(seconds) || seconds <= 0) return AT_REST;
  const stepped = Math.floor(seconds / SWAY.stepSeconds) * SWAY.stepSeconds;
  return {
    cx: swing(stepped, SWAY.reachX, SWAY.secondsPerSwingX),
    cy: swing(stepped, SWAY.reachY, SWAY.secondsPerSwingY),
  };
}

function eased(share) {
  return share * share * (3 - 2 * share);
}

function glideLeft(seconds, direction) {
  const share = Math.min(Math.max(seconds, 0) / GLIDE.seconds, 1);
  return wholePixels(direction * GLIDE.distance * (1 - eased(share)));
}

export function leanToward(wallX) {
  return wholePixels(Math.min(Math.max(-wallX, -LEAN_REACH), LEAN_REACH));
}

export function cameraAt(secondsSinceChange, { direction = 1, glides = true, calmMotion = false }) {
  const glideSeconds = glides && !calmMotion ? GLIDE.seconds : 0;
  const incomingX = glideSeconds > 0 ? glideLeft(secondsSinceChange, direction) : 0;
  return {
    gliding: secondsSinceChange < glideSeconds,
    incomingX,
    outgoingX: incomingX - direction * GLIDE.distance,
    settledSeconds: secondsSinceChange - glideSeconds,
    sway: swayAt(secondsSinceChange - glideSeconds, { calmMotion }),
  };
}
