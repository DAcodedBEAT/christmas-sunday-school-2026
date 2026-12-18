import { saysTheLine } from "../shout.js";

const LANGUAGE = "en-US";
const FATAL_ERRORS = [
  "not-allowed",
  "service-not-allowed",
  "network",
  "audio-capture",
  "language-not-supported",
];
const MOST_RESTARTS_PER_LINE = 4;
const LEAST_MILLISECONDS_BETWEEN_STARTS = 300;

function recognitionClass() {
  return globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition;
}

function transcriptOf(results) {
  return [...results].map((result) => result[0].transcript).join(" ");
}

export function createLineListener(
  Recognition = recognitionClass(),
  { clock = () => Date.now(), wait = setTimeout } = {},
) {
  let recognition = null;
  let line = null;
  let card = 0;
  let saidTheLine = false;
  let failed = false;
  let held = false;
  let restarts = 0;
  let startedAt = -Infinity;

  const mayListen = () => line !== null && !failed && !held && recognition === null;

  function fail() {
    failed = true;
    end();
  }

  function begin() {
    const mine = new Recognition();
    const isCurrent = () => recognition === mine;
    recognition = mine;
    mine.lang = LANGUAGE;
    mine.continuous = true;
    mine.interimResults = true;
    mine.onresult = ({ results }) => {
      if (isCurrent()) saidTheLine ||= saysTheLine(transcriptOf(results), line);
    };
    mine.onerror = (event) => {
      if (isCurrent() && FATAL_ERRORS.includes(event?.error)) fail();
    };
    mine.onend = () => {
      if (!isCurrent()) return;
      recognition = null;
      restartSoon();
    };
    startedAt = clock();
    try {
      mine.start();
    } catch {
      fail();
    }
  }

  function restartSoon() {
    if (!mayListen() || restarts >= MOST_RESTARTS_PER_LINE) return;
    restarts += 1;
    const sameCard = card;
    const delay = Math.max(0, startedAt + LEAST_MILLISECONDS_BETWEEN_STARTS - clock());
    wait(() => {
      if (card === sameCard && mayListen()) begin();
    }, delay);
  }

  function end() {
    const ending = recognition;
    recognition = null;
    ending?.abort();
  }

  function listenFor(newLine) {
    if (!Recognition || line !== null) return;
    line = newLine;
    card += 1;
    saidTheLine = false;
    failed = false;
    restarts = 0;
    if (mayListen()) begin();
  }

  function stop() {
    line = null;
    card += 1;
    end();
  }

  function hold(away) {
    if (away === held) return;
    held = away;
    if (held) end();
    else if (mayListen()) begin();
  }

  return { listenFor, stop, hold, saidTheLine: () => saidTheLine };
}
