import assert from "node:assert/strict";
import { test } from "node:test";
import { createRoom, roomPartsFor } from "../src/room.js";

const story = { kind: "story", beat: { roomLine: "Do not be afraid!" } };

function roomWithSpies({ level = 0, saidTheLine = false, listening = true } = {}) {
  const calls = [];
  const room = createRoom({
    microphone: {
      start: () => calls.push("start"),
      level: () => level,
      listening: () => listening,
    },
    lineListener: {
      listenFor: (line) => calls.push(`listenFor ${line}`),
      stop: () => calls.push("stop"),
      saidTheLine: () => saidTheLine,
    },
    speechAvailable: true,
  });
  return { room, calls };
}

test("words are only listened for while the room is shouting its line", () => {
  const { room, calls } = roomWithSpies();
  room.follow({ step: story, phase: "telling" });
  room.follow({ step: story, phase: "shout" });
  room.follow({ step: story, phase: "shouted" });
  room.follow({ step: { kind: "duel" }, phase: "howTo" });
  room.follow({ step: { kind: "title" }, phase: null });
  assert.deepEqual(calls, ["stop", "listenFor Do not be afraid!", "stop", "stop", "stop"]);
});

test("what the room heard is the loudness and whether the line was said", () => {
  const { room } = roomWithSpies({ level: 0.6, saidTheLine: true });
  assert.deepEqual(room.heard(), {
    level: 0.6,
    saidTheLine: true,
    microphoneOn: true,
    speechAvailable: true,
  });
});

test("the room is not listening until the microphone is", () => {
  assert.equal(roomWithSpies({ listening: false }).room.listening(), false);
});

test("without the flag the page gets the real microphone and no test hook", () => {
  const host = { location: { search: "?fresh=61" } };
  const room = createRoom(roomPartsFor(host));
  assert.equal("pretendRoom" in host, false);
  assert.equal(room.listening(), false);
  assert.equal(room.heard().level, 0);
});

test("with the flag a pretend room is heard at whatever level the page sets", () => {
  const host = { location: { search: "?fresh=61&room=fake" } };
  const room = createRoom(roomPartsFor(host));
  assert.equal(room.listening(), false);
  room.start();
  host.pretendRoom.level = 0.8;
  host.pretendRoom.saidTheLine = true;
  assert.equal(room.listening(), true);
  assert.deepEqual([room.heard().level, room.heard().saidTheLine], [0.8, true]);
});

test("only the address flag room=fake makes a pretend room", () => {
  for (const search of ["?room=fakeout", "?bedroom=fake", "?room=real"]) {
    const host = { location: { search } };
    roomPartsFor(host);
    assert.equal("pretendRoom" in host, false, search);
  }
});

test("the loudness is measured only when it is asked for", () => {
  let measured = 0;
  const room = createRoom({
    microphone: { level: () => (measured += 1), listening: () => true },
    lineListener: { saidTheLine: () => false },
    speechAvailable: true,
  });
  assert.equal(room.heard({ withLevel: false }).level, 0);
  assert.equal(measured, 0);
  assert.equal(room.heard().level, 1);
});
