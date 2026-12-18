import assert from "node:assert/strict";
import { test } from "node:test";
import { SOUNDS } from "../src/sound.js";

test("without a working audio device every sound is silent and never throws", () => {
  globalThis.AudioContext = class {
    constructor() {
      throw new Error("NotSupportedError: too many audio contexts");
    }
  };
  Object.values(SOUNDS).forEach((play) => assert.doesNotThrow(play));
});
