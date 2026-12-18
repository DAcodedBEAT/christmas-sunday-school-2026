import { saysTheLine } from "../shout.js";

const LANGUAGE = "en-US";

function recognitionClass() {
  return globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition;
}

function transcriptOf(results) {
  return [...results].map((result) => result[0].transcript).join(" ");
}

export function createLineListener(Recognition = recognitionClass()) {
  let recognition = null;
  let saidTheLine = false;

  function listenFor(line) {
    if (!Recognition || recognition) return;
    saidTheLine = false;
    recognition = new Recognition();
    recognition.lang = LANGUAGE;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = ({ results }) => {
      saidTheLine ||= saysTheLine(transcriptOf(results), line);
    };
    recognition.onerror = stop;
    recognition.start();
  }

  function stop() {
    recognition?.abort();
    recognition = null;
  }

  return { listenFor, stop, saidTheLine: () => saidTheLine };
}
