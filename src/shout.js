import { clamp } from "./scoring.js";

const UNTUNED_LOUDER_THAN_THE_ROOM_BY = 0.2;
const UNTUNED_QUIETEST_SHOUT_THAT_COUNTS = 0.5;
const UNTUNED_ROOM_NOISE_FOLLOW_SECONDS = 3;
const UNTUNED_SECONDS_OF_SHOUTING_NEEDED = 0.7;
const UNTUNED_SECONDS_TO_EMPTY_WHEN_QUIET = 2;

const SHORTEST_KEY_WORD = 4;
const WORDS_TOO_COMMON_TO_COUNT = ["have", "your", "were", "they", "with", "that"];

function plainWords(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z\s]/g, "")
    .split(/\s+/)
    .filter(Boolean);
}

export function keyWordsOf(line) {
  return plainWords(line).filter(
    (word) => word.length >= SHORTEST_KEY_WORD && !WORDS_TOO_COMMON_TO_COUNT.includes(word),
  );
}

export function saysTheLine(transcript, line) {
  const heard = plainWords(transcript);
  const keyWords = keyWordsOf(line);
  if (keyWords.length > 0) return keyWords.some((word) => heard.includes(word));
  return heard.join(" ").includes(plainWords(line).join(" "));
}

export function createShoutMeter({
  secondsOfShoutingNeeded = UNTUNED_SECONDS_OF_SHOUTING_NEEDED,
} = {}) {
  let roomNoise = 0;
  let filled = 0;

  const loudEnough = () =>
    Math.max(UNTUNED_QUIETEST_SHOUT_THAT_COUNTS, roomNoise + UNTUNED_LOUDER_THAN_THE_ROOM_BY);

  function listenToRoom(level, dt) {
    roomNoise += (level - roomNoise) * clamp(dt / UNTUNED_ROOM_NOISE_FOLLOW_SECONDS, 0, 1);
  }

  function hear(level, dt) {
    const change =
      level >= loudEnough()
        ? dt / secondsOfShoutingNeeded
        : -dt / UNTUNED_SECONDS_TO_EMPTY_WHEN_QUIET;
    filled = clamp(filled + change, 0, 1);
  }

  return {
    listenToRoom,
    hear,
    startOver: () => (filled = 0),
    hearTheLine: () => (filled = 1),
    filled: () => filled,
    reached: () => filled >= 1,
    loudnessShare: (level) => clamp(level / loudEnough(), 0, 1),
  };
}
