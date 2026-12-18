import assert from "node:assert/strict";
import { test } from "node:test";
import { calmMotionWanted } from "../src/motion.js";

const operatingSystem = (reduced) => () => ({ matches: reduced });

test("motion is full unless the system or the address asks for calm", () => {
  assert.equal(calmMotionWanted({ search: "", matchMedia: operatingSystem(false) }), false);
  assert.equal(
    calmMotionWanted({ search: "?sound=off", matchMedia: operatingSystem(false) }),
    false,
  );
});

test("the system's reduce-motion setting turns calm motion on", () => {
  assert.equal(calmMotionWanted({ search: "", matchMedia: operatingSystem(true) }), true);
});

test("motion=calm in the address turns calm motion on", () => {
  assert.equal(
    calmMotionWanted({ search: "?motion=calm", matchMedia: operatingSystem(false) }),
    true,
  );
});

test("outside a browser motion is full", () => {
  assert.equal(calmMotionWanted({ search: "", matchMedia: undefined }), false);
});
