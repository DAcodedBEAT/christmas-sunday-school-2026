import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createEndBy,
  deadlineAt,
  deadlineFrom,
  endByNote,
  endByVerdict,
  secondsUntil,
  settableDeadline,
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

test("the session plans 47 minutes, or up to the deadline less a safety margin", () => {
  const deadline = deadlineFrom("?endby=9:50", nineFifteen);
  assert.equal(sessionLimitSeconds(null, 600, nineFifteen), 47 * 60);
  assert.equal(sessionLimitSeconds(deadline, 0, nineFifteen), 32 * 60);
  assert.equal(sessionLimitSeconds(deadline, 120, nineFifteen), 34 * 60);
});

test("the title card tells the host what the end-by time does", () => {
  const deadline = usableDeadline(deadlineFrom("?endby=9:50", nineFifteen), nineFifteen);
  assert.equal(endByNote(null, null, nineFifteen), "");
  assert.equal(endByNote("9:50", deadline, nineFifteen), "Finishing by 9:50: about 32 minutes");
  assert.match(endByNote("9:00", null, nineFifteen), /^Ignoring endby=9:00.*47 minutes/);
  assert.match(endByNote("soon", null, nineFifteen), /^Ignoring endby=soon/);
});

test("with a deadline, the time left is the time until it", () => {
  const deadline = deadlineFrom("?endby=9:50", nineFifteen);
  assert.equal(sessionSecondsLeft(deadline, 600, nineFifteen), 35 * 60);
});

test("with no deadline, the time left is unknown until the session starts", () => {
  assert.equal(sessionSecondsLeft(null, 0, nineFifteen), null);
});

test("with no deadline, the time left counts down from 47 minutes", () => {
  assert.equal(sessionSecondsLeft(null, 600, nineFifteen), 47 * 60 - 600);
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

function fakeStorage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
}

test("an end time the host set survives a reload, and so does clearing it", () => {
  const storage = fakeStorage();
  const first = createEndBy("?endby=9:50", () => nineFifteen, storage);
  first.set("9:45");
  assert.equal(createEndBy("?endby=9:50", () => nineFifteen, storage).shownTime(), "9:45");
  first.clear();
  assert.equal(createEndBy("?endby=9:50", () => nineFifteen, storage).shownTime(), null);
});

test("with nothing saved the address decides, and broken storage does no harm", () => {
  assert.equal(createEndBy("?endby=9:50", () => nineFifteen, fakeStorage()).shownTime(), "9:50");
  const broken = {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("blocked");
    },
  };
  const endBy = createEndBy("?endby=9:50", () => nineFifteen, broken);
  endBy.set("9:40");
  assert.equal(endBy.shownTime(), "9:40");
});

test("only a time at least 2 minutes away can be set", () => {
  assert.equal(settableDeadline("9:10", nineFifteen), null);
  assert.equal(settableDeadline("9:16", nineFifteen), null);
  assert.equal(settableDeadline("soon", nineFifteen), null);
  assert.equal(settableDeadline("9:20", nineFifteen).getMinutes(), 20);
});

test("the host box tells a good time from an empty box and one that has passed", () => {
  assert.equal(endByVerdict("", nineFifteen), "empty");
  assert.equal(endByVerdict("9:00", nineFifteen), "refused");
  assert.equal(endByVerdict("9:16", nineFifteen), "refused");
  assert.equal(endByVerdict("9:50", nineFifteen), "set");
});

test("a saved end time uses the 2 minute minimum, not the 10 minute one", () => {
  const storage = fakeStorage();
  storage.setItem("follow-the-story-end-by", "9:20");
  assert.equal(createEndBy("", () => nineFifteen, storage).shownTime(), "9:20");
  storage.setItem("follow-the-story-end-by", "9:16");
  assert.equal(createEndBy("", () => nineFifteen, storage).shownTime(), null);
  assert.equal(createEndBy("?endby=9:20", () => nineFifteen, fakeStorage()).shownTime(), null);
});
