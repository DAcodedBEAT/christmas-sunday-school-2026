const END_BY_PARAM = "endby";
const CLOCK_TIME = /^(\d{1,2}):(\d{2})$/;
const MILLISECONDS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const DEFAULT_SESSION_LIMIT_SECONDS = 45 * SECONDS_PER_MINUTE;
const SAFETY_MARGIN_SECONDS = 180;
const SHORTEST_USABLE_SECONDS = 10 * SECONDS_PER_MINUTE;

export function deadlineFrom(search, now = new Date()) {
  const match = CLOCK_TIME.exec(new URLSearchParams(search).get(END_BY_PARAM) ?? "");
  if (!match) return null;
  const [hours, minutes] = [Number(match[1]), Number(match[2])];
  if (hours > 23 || minutes > 59) return null;
  const deadline = new Date(now);
  deadline.setHours(hours, minutes, 0, 0);
  return deadline;
}

export function secondsUntil(deadline, now = new Date()) {
  return (deadline.getTime() - now.getTime()) / MILLISECONDS_PER_SECOND;
}

export function usableDeadline(deadline, now = new Date()) {
  return deadline && secondsUntil(deadline, now) >= SHORTEST_USABLE_SECONDS ? deadline : null;
}

export function sessionLimitSeconds(deadline, elapsedSeconds, now = new Date()) {
  if (!deadline) return DEFAULT_SESSION_LIMIT_SECONDS;
  return Math.min(
    DEFAULT_SESSION_LIMIT_SECONDS,
    elapsedSeconds + secondsUntil(deadline, now) - SAFETY_MARGIN_SECONDS,
  );
}

export function endByNote(search, deadline, now = new Date()) {
  const asked = new URLSearchParams(search).get(END_BY_PARAM);
  if (asked === null) return "";
  const minutes = Math.round(sessionLimitSeconds(deadline, 0, now) / SECONDS_PER_MINUTE);
  if (!deadline)
    return `Ignoring endby=${asked}: not a time 10 or more minutes away. Planning ${minutes} minutes.`;
  return `Finishing by ${asked}: about ${Math.max(0, minutes)} minutes`;
}

export function sessionSecondsLeft(deadline, elapsedSeconds, now = new Date()) {
  if (deadline) return secondsUntil(deadline, now);
  return elapsedSeconds > 0 ? DEFAULT_SESSION_LIMIT_SECONDS - elapsedSeconds : null;
}
