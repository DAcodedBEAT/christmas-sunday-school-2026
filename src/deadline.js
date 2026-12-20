const END_BY_PARAM = "endby";
const CLOCK_TIME = /^(\d{1,2}):(\d{2})$/;
const MILLISECONDS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const DEFAULT_SESSION_LIMIT_SECONDS = 47 * SECONDS_PER_MINUTE;
const SAFETY_MARGIN_SECONDS = 180;
const SHORTEST_SETTABLE_SECONDS = 2 * SECONDS_PER_MINUTE;
const SHORTEST_USABLE_SECONDS = 10 * SECONDS_PER_MINUTE;

export function deadlineAt(text, now = new Date()) {
  const match = CLOCK_TIME.exec(text ?? "");
  if (!match) return null;
  const [hours, minutes] = [Number(match[1]), Number(match[2])];
  if (hours > 23 || minutes > 59) return null;
  const deadline = new Date(now);
  deadline.setHours(hours, minutes, 0, 0);
  return deadline;
}

export function deadlineFrom(search, now = new Date()) {
  return deadlineAt(new URLSearchParams(search).get(END_BY_PARAM), now);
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

export function endByNote(asked, deadline, now = new Date()) {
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

export function settableDeadline(text, now = new Date()) {
  const next = deadlineAt(text, now);
  return next && secondsUntil(next, now) >= SHORTEST_SETTABLE_SECONDS ? next : null;
}

export function endByVerdict(text, now = new Date()) {
  if (!text) return "empty";
  return settableDeadline(text, now) ? "set" : "refused";
}

const END_BY_STORAGE_KEY = "follow-the-story-end-by";

function sessionStore() {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null;
  }
}

function remembered(storage) {
  try {
    return storage?.getItem(END_BY_STORAGE_KEY) ?? null;
  } catch {
    return null;
  }
}

function remember(storage, text) {
  try {
    storage?.setItem(END_BY_STORAGE_KEY, text ?? "");
  } catch {
    return;
  }
}

export function createEndBy(search, now = () => new Date(), storage = sessionStore()) {
  const saved = remembered(storage);
  let asked = saved === null ? new URLSearchParams(search).get(END_BY_PARAM) : saved || null;
  const first = deadlineAt(asked, now());
  let deadline = saved === null ? usableDeadline(first, now()) : settableDeadline(asked, now());
  return {
    deadline: () => deadline,
    shownTime: () => (deadline ? asked : null),
    note: () => endByNote(asked, deadline, now()),
    set(text) {
      const next = settableDeadline(text, now());
      if (!next) return;
      asked = text;
      deadline = next;
      remember(storage, text);
    },
    clear() {
      asked = null;
      deadline = null;
      remember(storage, "");
    },
  };
}
