import assert from "node:assert/strict";
import { test } from "node:test";
import { deadlineFrom, secondsUntil } from "../src/deadline.js";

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
