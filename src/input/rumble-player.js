import { RUMBLE_PATTERNS, patternLengthMs, patternStrength } from "./rumble-patterns.js";

export function createRumblePlayer(
  sendPulse,
  { now = () => performance.now(), wait = setTimeout } = {},
) {
  const underWay = new Map();

  function busyWithEqualOrStronger(player, pattern) {
    const current = underWay.get(player);
    return current && now() < current.endsAt && current.strength >= patternStrength(pattern);
  }

  function sendSafely(player, pulse) {
    try {
      sendPulse(player, pulse);
    } catch {
      return;
    }
  }

  return function rumble(player, patternName) {
    const pattern = RUMBLE_PATTERNS[patternName];
    if (!pattern || busyWithEqualOrStronger(player, pattern)) return;
    underWay.set(player, {
      endsAt: now() + patternLengthMs(pattern),
      strength: patternStrength(pattern),
    });
    pattern.forEach((pulse) => wait(() => sendSafely(player, pulse), pulse.startMs));
  };
}
