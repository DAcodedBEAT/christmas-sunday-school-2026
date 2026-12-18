import { createMicrophone } from "./input/microphone.js";
import { createLineListener } from "./input/speech.js";

const ROOM_PARAM = "room";
const PRETEND_ROOM = "fake";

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
      release: () => {},
    },
    lineListener: {
      listenFor: () => {},
      stop: () => {},
      hold: () => {},
      saidTheLine: () => controls.saidTheLine,
    },
    speechAvailable: true,
  };
}

export function roomPartsFor(host) {
  const pretend = new URLSearchParams(host.location.search).get(ROOM_PARAM) === PRETEND_ROOM;
  if (!pretend) return realRoomParts();
  host.pretendRoom = { level: 0, saidTheLine: false };
  return pretendRoomParts(host.pretendRoom);
}

export function createRoom({ microphone, lineListener, speechAvailable }) {
  function follow({ step, phase }) {
    if (phase === "shout") lineListener.listenFor(step.beat.roomLine);
    else lineListener.stop();
  }

  function heard({ withLevel = true } = {}) {
    return {
      level: withLevel ? microphone.level() : 0,
      saidTheLine: lineListener.saidTheLine(),
      microphoneOn: microphone.listening(),
      speechAvailable,
    };
  }

  return {
    start: microphone.start,
    listening: microphone.listening,
    release: microphone.release,
    hold: lineListener.hold,
    follow,
    heard,
  };
}
