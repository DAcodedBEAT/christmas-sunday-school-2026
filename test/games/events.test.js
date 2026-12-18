import assert from "node:assert/strict";
import { test } from "node:test";
import { BAD, BIG, GOOD, createEventLog } from "../../src/games/events.js";

test("take returns what happened since the last take, then clears it", () => {
  const events = createEventLog();
  events.push(GOOD, 0);
  events.push(BAD, 1);
  events.push(BIG);
  assert.deepEqual(events.take(), [
    { kind: GOOD, player: 0 },
    { kind: BAD, player: 1 },
    { kind: BIG, player: null },
  ]);
  assert.deepEqual(events.take(), []);
});
