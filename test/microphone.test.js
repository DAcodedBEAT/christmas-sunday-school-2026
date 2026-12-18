import assert from "node:assert/strict";
import { test } from "node:test";
import { createMicrophone } from "../src/input/microphone.js";

const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

function fakeAudio(log) {
  return class FakeAudioContext {
    createAnalyser() {
      return { fftSize: 0, getFloatTimeDomainData: (samples) => samples.fill(0.5) };
    }
    createMediaStreamSource() {
      return { connect: () => {} };
    }
    close() {
      log.push("audio closed");
      return Promise.resolve();
    }
  };
}

function fakeDevices(answers, log) {
  const track = { stop: () => log.push("track stopped") };
  return {
    getUserMedia: async () => {
      log.push("asked");
      if (!answers.shift()) throw new Error("NotAllowedError");
      return { getTracks: () => [track] };
    },
  };
}

test("a dismissed microphone prompt can be asked again", async () => {
  const log = [];
  globalThis.AudioContext = fakeAudio(log);
  const microphone = createMicrophone(fakeDevices([false, true], log));
  microphone.start();
  await settled();
  assert.equal(microphone.listening(), false);
  microphone.start();
  await settled();
  assert.equal(microphone.listening(), true);
  assert.ok(microphone.level() > 0);
  assert.deepEqual(log, ["asked", "asked"]);
});

test("releasing the microphone stops its tracks and closes its audio", async () => {
  const log = [];
  globalThis.AudioContext = fakeAudio(log);
  const microphone = createMicrophone(fakeDevices([true], log));
  microphone.start();
  await settled();
  microphone.release();
  assert.deepEqual(log, ["asked", "track stopped", "audio closed"]);
  assert.deepEqual([microphone.listening(), microphone.level()], [false, 0]);
});
