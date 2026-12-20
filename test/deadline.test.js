import assert from "node:assert/strict";
import { test } from "node:test";
import {
  deadlineFrom,
  endByNote,
  secondsUntil,
  sessionLimitSeconds,
  sessionSecondsLeft,
  usableDeadline,
} from "../src/deadline.js";

const nineFifteen = new Date(2026, 11, 20, 9, 15, 0);

test("an endby time in the address becomes a deadline today", () => {
  const deadline = deadlineFrom("?endby=9:50", nineFifteen);
  assert.equal(secondsUntil(deadline, nineFifteen), 35 * 60);
});

test("no endby, or nonsense, means no deadline", () => {
  assert.equal(deadlineFrom("", nineFifteen), null);
  assert.equal(deadlineFrom("?endby=soon", nineFifteen), null);
  assert.equal(deadlineFrom("?endby=25:00", nineFifteen), null);
});

test("a deadline already past or under 10 minutes away is ignored", () => {
  const ninePast = deadlineFrom("?endby=9:00", nineFifteen);
  const soon = deadlineFrom("?endby=9:20", nineFifteen);
  assert.equal(usableDeadline(ninePast, nineFifteen), null);
  assert.equal(usableDeadline(soon, nineFifteen), null);
  assert.equal(usableDeadline(null, nineFifteen), null);
  const later = deadlineFrom("?endby=9:50", nineFifteen);
  assert.equal(usableDeadline(later, nineFifteen), later);
});

test("the session plans 45 minutes, or up to the deadline less a safety margin", () => {
  const deadline = deadlineFrom("?endby=9:50", nineFifteen);
  assert.equal(sessionLimitSeconds(null, 600, nineFifteen), 45 * 60);
  assert.equal(sessionLimitSeconds(deadline, 0, nineFifteen), 32 * 60);
  assert.equal(sessionLimitSeconds(deadline, 120, nineFifteen), 34 * 60);
});

test("the title card tells the host what the end-by time does", () => {
  const deadline = usableDeadline(deadlineFrom("?endby=9:50", nineFifteen), nineFifteen);
  assert.equal(endByNote("", null, nineFifteen), "");
  assert.equal(
    endByNote("?endby=9:50", deadline, nineFifteen),
    "Finishing by 9:50: about 32 minutes",
  );
  assert.match(endByNote("?endby=9:00", null, nineFifteen), /^Ignoring endby=9:00.*45 minutes/);
  assert.match(endByNote("?endby=soon", null, nineFifteen), /^Ignoring endby=soon/);
});

test("with a deadline, the time left is the time until it", () => {
  const deadline = deadlineFrom("?endby=9:50", nineFifteen);
  assert.equal(sessionSecondsLeft(deadline, 600, nineFifteen), 35 * 60);
});

test("with no deadline, the time left is unknown until the session starts", () => {
  assert.equal(sessionSecondsLeft(null, 0, nineFifteen), null);
});

test("with no deadline, the time left counts down from 45 minutes", () => {
  assert.equal(sessionSecondsLeft(null, 600, nineFifteen), 45 * 60 - 600);
});
