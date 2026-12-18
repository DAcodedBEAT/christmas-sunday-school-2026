import assert from "node:assert/strict";
import { test } from "node:test";
import { playerControlModes, sharedControlMode, stepsFor } from "../src/controls.js";
import { explainers } from "../src/explainers.js";

const MODES = ["motion", "buttons", "keys", "mixed"];
const wordCount = (text) => text.split(/\s+/).length;

test("a connected Joy-Con is preferred, then any controller, then the keyboard", () => {
  assert.deepEqual(
    playerControlModes({ joyCons: ["calibrated", "none"], gamepads: ["connected", "connected"] }),
    ["motion", "buttons"],
  );
  assert.deepEqual(
    playerControlModes({ joyCons: ["none", "connected"], gamepads: ["none", "none"] }),
    ["keys", "motion"],
  );
});

test("players on the same kind of control share its wording, otherwise wording covers both", () => {
  assert.equal(sharedControlMode(["motion", "motion"]), "motion");
  assert.equal(sharedControlMode(["keys", "keys"]), "keys");
  assert.equal(sharedControlMode(["motion", "keys"]), "mixed");
});

test("the walking game tells Joy-Con players to shake and keyboard players to tap", () => {
  assert.match(stepsFor(explainers.journey, ["motion", "motion"])[0], /Shake your Joy-Con/);
  assert.match(stepsFor(explainers.journey, ["keys", "keys"])[0], /Tap your left and right keys/);
  assert.match(stepsFor(explainers.journey, ["motion", "keys"])[0], /or tap left and right fast/);
});

test("every game has three short steps for every kind of control", () => {
  for (const [beatId, explainer] of Object.entries(explainers)) {
    for (const mode of MODES) {
      const steps = stepsFor(explainer, mode === "mixed" ? ["motion", "keys"] : [mode, mode]);
      assert.equal(steps.length, 3, `${beatId} ${mode}`);
      steps.forEach((step) => {
        assert.equal(typeof step, "string", `${beatId} ${mode}`);
        assert.ok(wordCount(step) <= 14, `${beatId} ${mode}: ${step}`);
      });
    }
  }
});

test("only Joy-Con wording mentions a Joy-Con, and keyboard wording never mentions a controller", () => {
  for (const explainer of Object.values(explainers)) {
    assert.doesNotMatch(
      stepsFor(explainer, ["keys", "keys"]).join(" "),
      /Joy-Con|controller|stick/,
    );
    assert.doesNotMatch(stepsFor(explainer, ["buttons", "buttons"]).join(" "), /Joy-Con|keys/);
  }
});
