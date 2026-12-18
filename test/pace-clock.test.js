import assert from "node:assert/strict";
import { test } from "node:test";
import { createPaceClock } from "../src/pace-clock.js";
import { plannedSeconds, plannedSecondsAfterTitle } from "../src/steps.js";

const steps = [{ kind: "title" }, { kind: "story" }, { kind: "duel" }, { kind: "finale" }];

function clockAt(stepIndex) {
  const state = { stepIndex, ms: 0 };
  const pace = createPaceClock({ steps, stepIndex: () => state.stepIndex, clock: () => state.ms });
  return { pace, state };
}

test("the clock starts only after the title and can be reset", () => {
  const { pace, state } = clockAt(0);
  pace.startAfterTitle();
  assert.equal(pace.started(), false);
  state.stepIndex = 1;
  state.ms = 1000;
  pace.startAfterTitle();
  state.ms = 31000;
  assert.deepEqual(pace.pace(), {
    elapsedSeconds: 30,
    plannedSeconds: plannedSecondsAfterTitle(steps, 1),
  });
  assert.equal(pace.secondsSinceSessionBegan(), plannedSeconds(steps[0]) + 30);
  pace.reset();
  assert.deepEqual([pace.started(), pace.secondsSinceSessionBegan()], [false, 0]);
});

test("running far behind the plan asks for easier games", () => {
  const { pace, state } = clockAt(1);
  pace.startAfterTitle();
  assert.equal(pace.automaticLevel(), 0);
  state.ms = 200_000;
  assert.equal(pace.automaticLevel(), -2);
});
