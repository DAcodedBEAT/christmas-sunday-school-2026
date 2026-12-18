const KEPT_ERRORS = 20;

function messageOf(error) {
  if (error instanceof Error) return `${error.name}: ${error.message}`;
  return String(error);
}

const timeOfDay = () => new Date().toISOString().slice(11, 19);

export function createErrorLog({ where, clock = timeOfDay, warn = console.error }) {
  const entries = [];

  function isRepeatOfLast(entry) {
    const last = entries.at(-1);
    return (
      last?.message === entry.message &&
      last.stepIndex === entry.stepIndex &&
      last.phase === entry.phase
    );
  }

  function record(error) {
    const { stepIndex, phase } = where();
    const entry = { time: clock(), message: messageOf(error), stepIndex, phase, count: 1 };
    if (isRepeatOfLast(entry)) {
      entries.at(-1).count += 1;
      return false;
    }
    entries.push(entry);
    if (entries.length > KEPT_ERRORS) entries.shift();
    return true;
  }

  function note(error) {
    if (record(error)) warn(error);
  }

  return { record, note, entries: () => [...entries], last: () => entries.at(-1) ?? null };
}

export function listenForPageErrors(target, errorLog) {
  target.addEventListener("error", (event) => errorLog.record(event.error ?? event.message));
  target.addEventListener("unhandledrejection", (event) => errorLog.record(event.reason));
}

export function guardedLoop(work, onError, schedule) {
  const frame = (now) => {
    try {
      work(now);
    } catch (error) {
      onError(error);
    } finally {
      schedule(frame);
    }
  };
  return frame;
}

export function createOptionalStepGuard(onError) {
  const reported = new Set();
  return function attempt(work) {
    try {
      work();
    } catch (error) {
      const message = messageOf(error);
      if (reported.has(message)) return;
      reported.add(message);
      onError(error);
    }
  };
}
