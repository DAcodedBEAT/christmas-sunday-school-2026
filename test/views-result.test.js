import assert from "node:assert/strict";
import { test } from "node:test";
import { resultMessage } from "../src/views.js";
import { NONE } from "../src/scoring.js";

test("the projector result text has no host instructions", () => {
  assert.equal(resultMessage(NONE, false), "So close!");
  assert.doesNotMatch(resultMessage(NONE, true), /Press/);
});
