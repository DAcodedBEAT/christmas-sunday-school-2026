import { clamp } from "./scoring.js";

// unverified: tuned by reasoning, not in a real room; check with the readout before the session
const LOUDER_THAN_THE_ROOM_BY = 0.2;
const QUIETEST_SHOUT_THAT_COUNTS = 0.5;
const ROOM_NOISE_FOLLOW_SECONDS = 3;
const SECONDS_OF_SHOUTING_NEEDED = 0.7;
const SECONDS_TO_EMPTY_WHEN_QUIET = 2;

export function createShoutMeter() {
  let roomNoise = 0;
  let filled = 0;

  const loudEnough = () =>
    Math.max(QUIETEST_SHOUT_THAT_COUNTS, roomNoise + LOUDER_THAN_THE_ROOM_BY);

  function listenToRoom(level, dt) {
    roomNoise += (level - roomNoise) * clamp(dt / ROOM_NOISE_FOLLOW_SECONDS, 0, 1);
  }

  function hear(level, dt) {
    const change =
      level >= loudEnough() ? dt / SECONDS_OF_SHOUTING_NEEDED : -dt / SECONDS_TO_EMPTY_WHEN_QUIET;
    filled = clamp(filled + change, 0, 1);
  }

  return {
    listenToRoom,
    hear,
    startOver: () => (filled = 0),
    filled: () => filled,
    reached: () => filled >= 1,
    loudnessShare: (level) => clamp(level / loudEnough(), 0, 1),
  };
}
