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
    plannedSeconds: plannedSecondsAfterTitle(steps, 0),
    plannedThroughSeconds: plannedSecondsAfterTitle(steps, 1),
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

test("skipping, going back, jumping and dropped cards never change how hard the games are", () => {
  const card = (kind) => ({ kind });
  const session = ["title", "story", "duel", "duel", "duel", "story", "finale"].map(card);
  const state = { stepIndex: 1, ms: 0 };
  const pace = createPaceClock({
    steps: session,
    stepIndex: () => state.stepIndex,
    clock: () => state.ms,
  });
  const moveByHand = (toIndex) => {
    pace.movedOffPlan(state.stepIndex, toIndex);
    state.stepIndex = toIndex;
  };
  pace.startAfterTitle();
  state.ms = 90_000;
  state.stepIndex = 2;
  const levelBefore = pace.automaticLevel();
  const beHereByBefore = pace.pace().plannedSeconds;
  [3, 4, 5].forEach(moveByHand);
  assert.equal(pace.automaticLevel(), levelBefore);
  assert.equal(pace.secondsSinceSessionBegan(), plannedSeconds(session[0]) + 90);
  moveByHand(2);
  assert.equal(pace.pace().plannedSeconds, beHereByBefore);
  moveByHand(1);
  moveByHand(6);
  assert.equal(pace.automaticLevel(), levelBefore);
  pace.reset();
  pace.startAfterTitle();
  assert.equal(pace.pace().plannedSeconds, plannedSecondsAfterTitle(session, 5));
});

test("being exactly on time reads as zero behind", () => {
  const { pace, state } = clockAt(2);
  pace.startAfterTitle();
  state.ms = 70_000;
  const { elapsedSeconds, plannedSeconds: planned } = pace.pace();
  assert.equal(elapsedSeconds, planned);
});
