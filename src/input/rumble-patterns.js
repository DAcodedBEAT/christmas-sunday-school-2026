export const RUMBLE_PATTERNS = {
  good: [{ startMs: 0, durationMs: 60, strength: 0.3 }],
  bad: [{ startMs: 0, durationMs: 180, strength: 0.7 }],
  big: [
    { startMs: 0, durationMs: 90, strength: 0.6 },
    { startMs: 170, durationMs: 90, strength: 0.6 },
  ],
  tick: [{ startMs: 0, durationMs: 30, strength: 0.15 }],
  buzzTest: [{ startMs: 0, durationMs: 400, strength: 0.8 }],
};

export function patternLengthMs(pattern) {
  return Math.max(...pattern.map((pulse) => pulse.startMs + pulse.durationMs));
}

export function patternStrength(pattern) {
  return Math.max(...pattern.map((pulse) => pulse.strength));
}
