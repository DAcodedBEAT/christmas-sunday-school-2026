const END_BY_PARAM = "endby";
const CLOCK_TIME = /^(\d{1,2}):(\d{2})$/;
const MILLISECONDS_PER_SECOND = 1000;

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
