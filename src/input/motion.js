import { clamp, decayed } from "../scoring.js";

const SHAKE_HALF_LIFE_SECONDS = 0.4;
const STILLNESS_NOISE_G_PER_SECOND = 0.3;
const FULL_SHAKE_G_PER_SECOND = 4;
const FULL_TILT_GRAVITY_SHARE = 0.5;
const STEERING_DEAD_ZONE = 0.15;

export const STILL_SHAKE = { previous: null, rate: 0 };

function length({ x, y, z }) {
  return Math.hypot(x, y, z);
}

function difference(first, second) {
  return { x: first.x - second.x, y: first.y - second.y, z: first.z - second.z };
}

export function nextShake(shake, sample, secondsSincePrevious) {
  if (!shake.previous || secondsSincePrevious <= 0) return { previous: sample, rate: shake.rate };
  const rate = length(difference(sample, shake.previous)) / secondsSincePrevious;
  const keptShare = decayed(1, secondsSincePrevious, SHAKE_HALF_LIFE_SECONDS);
  return { previous: sample, rate: shake.rate * keptShare + rate * (1 - keptShare) };
}

export function shakeEnergy(shake) {
  const aboveNoise = shake.rate - STILLNESS_NOISE_G_PER_SECOND;
  return clamp(aboveNoise / (FULL_SHAKE_G_PER_SECOND - STILLNESS_NOISE_G_PER_SECOND), 0, 1);
}

function withDeadZone(value) {
  const beyondDeadZone = Math.abs(value) - STEERING_DEAD_ZONE;
  if (beyondDeadZone <= 0) return 0;
  return (Math.sign(value) * beyondDeadZone) / (1 - STEERING_DEAD_ZONE);
}

export function tiltSteering(gravity, axis, sign) {
  const magnitude = length(gravity);
  if (magnitude === 0) return 0;
  const gravityShare = (sign * gravity[axis]) / magnitude;
  return withDeadZone(clamp(gravityShare / FULL_TILT_GRAVITY_SHARE, -1, 1));
}
