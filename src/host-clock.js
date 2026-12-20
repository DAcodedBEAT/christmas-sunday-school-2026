const SECONDS_PER_MINUTE = 60;
const LOW_TIME_SECONDS = 5 * SECONDS_PER_MINUTE;

const PACE_TOLERANCE_SECONDS = 60;

export function paceVerdict({ elapsedSeconds, plannedSeconds, plannedThroughSeconds }) {
  if (elapsedSeconds > plannedThroughSeconds + PACE_TOLERANCE_SECONDS) {
    return { state: "behind", seconds: elapsedSeconds - plannedThroughSeconds };
  }
  if (elapsedSeconds < plannedSeconds - PACE_TOLERANCE_SECONDS) {
    return { state: "ahead", seconds: plannedSeconds - elapsedSeconds };
  }
  return { state: "on pace", seconds: 0 };
}

const KEY_COMMANDS = { Space: "advance", ArrowRight: "advance", ArrowLeft: "back" };
const KEY_TEAMS = { KeyG: 0, KeyB: 1 };

function minutesAndSeconds(seconds) {
  const whole = Math.max(0, Math.round(seconds));
  return `${Math.floor(whole / SECONDS_PER_MINUTE)}:${String(whole % SECONDS_PER_MINUTE).padStart(2, "0")}`;
}

export function timeLeft(secondsLeft, secondsSinceStatus) {
  if (secondsLeft === null) return { text: "Time left: not started", low: false };
  const left = secondsLeft - secondsSinceStatus;
  const text =
    left < 0 ? `Over by ${minutesAndSeconds(-left)}` : `Time left ${minutesAndSeconds(left)}`;
  return { text, low: left < LOW_TIME_SECONDS };
}

export function savedTally(json, teamCount) {
  const empty = Array(teamCount).fill(0);
  try {
    const saved = JSON.parse(json);
    const valid = Array.isArray(saved) && saved.length === teamCount;
    return valid && saved.every((points) => Number.isInteger(points) && points >= 0)
      ? saved
      : empty;
  } catch {
    return empty;
  }
}

const isIgnored = ({ metaKey, ctrlKey, altKey, repeat, target }) =>
  metaKey || ctrlKey || altKey || repeat || Boolean(target.matches?.("input, textarea"));

export function keyAction(event) {
  if (isIgnored(event)) return null;
  const { code, shiftKey } = event;
  if (code in KEY_COMMANDS) return { command: KEY_COMMANDS[code] };
  if (code in KEY_TEAMS) return { team: KEY_TEAMS[code], change: shiftKey ? -1 : 1 };
  return null;
}

const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

export function shiftedClockTime(text, minutes) {
  const [hours, mins] = text.split(":").map(Number);
  const total = (hours * MINUTES_PER_HOUR + mins + minutes + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const pad = (value) => String(value).padStart(2, "0");
  return `${pad(Math.floor(total / MINUTES_PER_HOUR))}:${pad(total % MINUTES_PER_HOUR)}`;
}

const NO_END_TIME_WARNING =
  "No end time set: the game plans 47 minutes from the first card. Press Class ends 9:50.";

export function endByOutlook(endBy, dropping) {
  if (!endBy) return NO_END_TIME_WARNING;
  if (dropping.length === 0) return "Everything left in the plan fits.";
  return `If you move on now, the game will drop: ${dropping.join(", ")}.`;
}
