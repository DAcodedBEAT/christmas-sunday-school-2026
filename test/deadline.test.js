import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createEndBy,
  deadlineAt,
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
  assert.equal(endByNote(null, null, nineFifteen), "");
  assert.equal(endByNote("9:50", deadline, nineFifteen), "Finishing by 9:50: about 32 minutes");
  assert.match(endByNote("9:00", null, nineFifteen), /^Ignoring endby=9:00.*45 minutes/);
  assert.match(endByNote("soon", null, nineFifteen), /^Ignoring endby=soon/);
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

test("a clock time can be read from plain text", () => {
  assert.equal(deadlineAt("9:50", nineFifteen).getMinutes(), 50);
  assert.equal(deadlineAt("09:50", nineFifteen).getHours(), 9);
  assert.equal(deadlineAt("nine", nineFifteen), null);
  assert.equal(deadlineAt(null, nineFifteen), null);
});

test("the end time can be changed during the session", () => {
  const endBy = createEndBy("?endby=9:50", () => nineFifteen);
  assert.equal(endBy.shownTime(), "9:50");
  endBy.set("9:45");
  assert.equal(endBy.shownTime(), "9:45");
  assert.equal(endBy.deadline().getMinutes(), 45);
  assert.equal(endBy.note(), "Finishing by 9:45: about 27 minutes");
});

test("a time the host types that is not a time is ignored, and clearing removes the end time", () => {
  const endBy = createEndBy("?endby=9:50", () => nineFifteen);
  endBy.set("soon");
  assert.equal(endBy.shownTime(), "9:50");
  endBy.clear();
  assert.equal(endBy.deadline(), null);
  assert.equal(endBy.shownTime(), null);
  assert.equal(endBy.note(), "");
});

test("a host can set an end time only minutes away, but not one already past or about to pass", () => {
  const endBy = createEndBy("", () => nineFifteen);
  endBy.set("9:20");
  assert.equal(sessionLimitSeconds(endBy.deadline(), 0, nineFifteen), 120);
  endBy.set("9:10");
  assert.equal(endBy.shownTime(), "9:20");
  endBy.set("9:16");
  assert.equal(endBy.shownTime(), "9:20");
});
