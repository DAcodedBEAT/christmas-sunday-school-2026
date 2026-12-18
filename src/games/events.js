export const GOOD = "good";
export const BAD = "bad";
export const BIG = "big";

export function createEventLog() {
  let pending = [];

  function push(kind, player = null, x = null) {
    pending.push({ kind, player, x });
  }

  function take() {
    const taken = pending;
    pending = [];
    return taken;
  }

  return { push, take };
}
