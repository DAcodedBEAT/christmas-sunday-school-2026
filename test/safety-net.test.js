import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createErrorLog,
  createOptionalStepGuard,
  guardedLoop,
  listenForPageErrors,
} from "../src/safety-net.js";

function quietLog(where = { stepIndex: 2, phase: "playing" }) {
  const warned = [];
  const log = createErrorLog({ where: () => where, clock: () => "t", warn: (e) => warned.push(e) });
  return { log, warned };
}

test("the log keeps the last twenty errors with their step and phase", () => {
  const { log } = quietLog();
  for (let n = 0; n < 25; n += 1) log.record(new Error(`number ${n}`));
  const entries = log.entries();
  assert.equal(entries.length, 20);
  assert.equal(entries[0].message, "Error: number 5");
  assert.deepEqual(log.last(), {
    time: "t",
    message: "Error: number 24",
    stepIndex: 2,
    phase: "playing",
    count: 1,
  });
});

test("an error repeated every frame is counted once and warned about once", () => {
  const { log, warned } = quietLog();
  for (let frame = 0; frame < 60; frame += 1) log.note(new Error("draw failed"));
  assert.equal(log.entries().length, 1);
  assert.equal(log.last().count, 60);
  assert.equal(warned.length, 1);
});

test("the frame loop is scheduled again even when a frame throws", () => {
  const scheduled = [];
  const caught = [];
  const frame = guardedLoop(
    () => {
      throw new Error("frame broke");
    },
    (error) => caught.push(error.message),
    (next) => scheduled.push(next),
  );
  frame(16);
  assert.deepEqual(caught, ["frame broke"]);
  assert.deepEqual(scheduled, [frame]);
});

test("page errors and rejected promises land in the log", () => {
  const { log } = quietLog();
  const page = new EventTarget();
  listenForPageErrors(page, log);
  page.dispatchEvent(Object.assign(new Event("error"), { error: new TypeError("oops") }));
  page.dispatchEvent(Object.assign(new Event("unhandledrejection"), { reason: "refused" }));
  assert.deepEqual(
    log.entries().map(({ message }) => message),
    ["TypeError: oops", "refused"],
  );
});

test("an optional step that keeps failing is reported once and never stops the next step", () => {
  const reported = [];
  const attempt = createOptionalStepGuard((error) => reported.push(error.message));
  const ran = [];
  for (let frame = 0; frame < 3; frame += 1) {
    attempt(() => {
      throw new Error("backdrop broke");
    });
    attempt(() => {
      throw new Error("readout broke");
    });
    attempt(() => ran.push(frame));
  }
  assert.deepEqual(reported, ["backdrop broke", "readout broke"]);
  assert.deepEqual(ran, [0, 1, 2]);
});
