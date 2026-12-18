import { createMicrophone } from "./input/microphone.js";
import { createLineListener } from "./input/speech.js";

const PRETEND_ROOM_FLAG = "room=fake";

function speechRecognitionExists() {
  return Boolean(globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition);
}

function realRoomParts() {
  return {
    microphone: createMicrophone(),
    lineListener: createLineListener(),
    speechAvailable: speechRecognitionExists(),
  };
}

function pretendRoomParts(controls) {
  let started = false;
  return {
    microphone: {
      start: () => (started = true),
      level: () => controls.level,
      listening: () => started,
    },
    lineListener: { listenFor: () => {}, stop: () => {}, saidTheLine: () => controls.saidTheLine },
    speechAvailable: true,
  };
}

export function roomPartsFor(host) {
  if (!host.location.search.includes(PRETEND_ROOM_FLAG)) return realRoomParts();
  host.pretendRoom = { level: 0, saidTheLine: false };
  return pretendRoomParts(host.pretendRoom);
}

export function createRoom({ microphone, lineListener, speechAvailable }) {
  function follow({ step, phase }) {
    if (phase === "shout") lineListener.listenFor(step.beat.roomLine);
    else lineListener.stop();
  }

  function heard() {
    return {
      level: microphone.level(),
      saidTheLine: lineListener.saidTheLine(),
      microphoneOn: microphone.listening(),
      speechAvailable,
    };
  }

  return { start: microphone.start, listening: microphone.listening, follow, heard };
}
