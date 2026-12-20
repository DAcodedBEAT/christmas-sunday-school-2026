import { clamp, decayed } from "../scoring.js";

const SHAKE_HALF_LIFE_SECONDS = 0.4;
const STILLNESS_NOISE_G_PER_SECOND = 2;
const FULL_SHAKE_G_PER_SECOND = 40;
const FULL_TILT_GRAVITY_SHARE = 0.5;
const STEERING_DEAD_ZONE = 0.2;
const SWING_G_PER_SECOND = 60;
const SWING_TIMES_THE_SHAKE_PEAK = 1.8;
const SHAKE_PEAK_HALF_LIFE_SECONDS = 0.5;
const SECONDS_BETWEEN_SWINGS = 0.35;

export const STILL_SHAKE = { previous: null, rate: 0, peak: 0 };

export function length({ x, y, z }) {
  return Math.hypot(x, y, z);
}

function difference(first, second) {
  return { x: first.x - second.x, y: first.y - second.y, z: first.z - second.z };
}

export function scaled({ x, y, z }, factor) {
  return { x: x * factor, y: y * factor, z: z * factor };
}

function dot(first, second) {
  return first.x * second.x + first.y * second.y + first.z * second.z;
}

export function sidewaysPart(vector, level) {
  const alongLevel = dot(vector, level) / dot(level, level);
  return difference(vector, scaled(level, alongLevel));
}

export function calibratedSteering(gravity, level, tiltedRight) {
  const rightward = sidewaysPart(tiltedRight, level);
  const fullTilt = dot(rightward, rightward);
  if (fullTilt === 0) return 0;
  const tiltShare = dot(gravity, rightward) / fullTilt;
  return withDeadZone(clamp(tiltShare, -1, 1));
}

export function nextShake(shake, sample, secondsSincePrevious) {
  if (!shake.previous || secondsSincePrevious <= 0) {
    return { previous: sample, rate: shake.rate, peak: shake.peak };
  }
  const rate = length(difference(sample, shake.previous)) / secondsSincePrevious;
  const keptShare = decayed(1, secondsSincePrevious, SHAKE_HALF_LIFE_SECONDS);
  const keptPeak = decayed(shake.peak, secondsSincePrevious, SHAKE_PEAK_HALF_LIFE_SECONDS);
  return {
    previous: sample,
    rate: shake.rate * keptShare + rate * (1 - keptShare),
    peak: Math.max(rate, keptPeak),
  };
}

export function isSwing(
  sample,
  previous,
  secondsSincePrevious,
  secondsSinceLastSwing,
  shakePeak = 0,
) {
  if (!previous || secondsSincePrevious <= 0) return false;
  if (secondsSinceLastSwing < SECONDS_BETWEEN_SWINGS) return false;
  const rate = length(difference(sample, previous)) / secondsSincePrevious;
  return rate > Math.max(SWING_G_PER_SECOND, shakePeak * SWING_TIMES_THE_SHAKE_PEAK);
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
