import assert from "node:assert/strict";
import { test } from "node:test";
import { createInputCheck } from "../src/demo-view.js";
import { IDLE_INPUT } from "../src/input/joycon-slot.js";

function fakeHand(player) {
  const classes = new Set();
  return {
    dataset: { player },
    classList: { toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)) },
    classes,
  };
}

test("a player's controller lights once when their input registers, then fades", () => {
  let seconds = 0;
  const hands = [fakeHand(0), fakeHand(1)];
  const check = createInputCheck({ hands: () => hands, now: () => seconds });
  const hits = [];
  check.update([{ ...IDLE_INPUT, swing: true }, IDLE_INPUT], (player) => hits.push(player));
  check.update([{ ...IDLE_INPUT, swing: true }, IDLE_INPUT], (player) => hits.push(player));
  assert.deepEqual(hits, [0]);
  assert.ok(hands[0].classes.has("live"));
  assert.ok(!hands[1].classes.has("live"));
  seconds = 2;
  check.update([IDLE_INPUT, IDLE_INPUT], () => {});
  assert.ok(!hands[0].classes.has("live"));
});
