import {
  DIFFICULTY_CHOICES,
  RESTART_CONFIRM_SECONDS,
  debugKeyAction,
  debugReport,
  levelInUse,
  levelName,
  liveStateLines,
  movedHighlight,
  nextDifficultyChoice,
  pickerEntries,
  pressRestart,
  restartArmed,
  smoothedFps,
} from "./debug.js";
import { createDebugView } from "./debug-view.js";
import { withBrowserModifier } from "./host-keys.js";

const STATE_LINE_COUNT = 6;
const MILLISECONDS_PER_SECOND = 1000;
const RESTART_ASK = `Press R again within ${RESTART_CONFIRM_SECONDS} seconds to restart from the title; stars and clock reset`;
const RESTART_OFFER = "R: restart from the title (asks first)";
const COPY_OFFER = "C: copy a report for whoever fixes this";
const COPYING = "Copying...";
const COPIED = "Copied";
const NOT_COPIED = "Could not copy";
const COPY_TIMEOUT_MILLISECONDS = 3000;

export function createDebugPanel({ target, doc, steps, session, errorLog, restartSession }) {
  const entries = pickerEntries(steps);
  const view = createDebugView(doc, entries, STATE_LINE_COUNT);
  const seconds = () => performance.now() / MILLISECONDS_PER_SECOND;
  let highlight = 0;
  let difficultyChoice = 0;
  let restartArmedAt = null;
  let copyWords = COPY_OFFER;
  let stateLines = [];
  let fps = 0;
  let lastFrameAt = performance.now();

  function toggle() {
    if (view.toggle()) highlight = session.snapshot().stepIndex;
    restartArmedAt = null;
    copyWords = COPY_OFFER;
  }

  function jump() {
    session.jumpTo(highlight);
    view.close();
  }

  function cycleDifficulty() {
    difficultyChoice = nextDifficultyChoice(difficultyChoice);
    if (session.snapshot().phase === "howTo") session.replay();
  }

  function restart() {
    const press = pressRestart(restartArmedAt, seconds());
    restartArmedAt = press.armedAt;
    if (press.restart) restartSession();
  }

  function copyReport() {
    const report = debugReport({
      stateLines,
      browser: navigator.userAgent,
      address: location.href,
      errors: errorLog.entries(),
    });
    const settle = (words) => copyWords === COPYING && (copyWords = words);
    copyWords = COPYING;
    navigator.clipboard.writeText(report).then(
      () => settle(COPIED),
      () => settle(NOT_COPIED),
    );
    setTimeout(() => settle(NOT_COPIED), COPY_TIMEOUT_MILLISECONDS);
  }

  const actions = {
    toggle,
    up: () => (highlight = movedHighlight(highlight, -1, entries.length)),
    down: () => (highlight = movedHighlight(highlight, 1, entries.length)),
    jump,
    difficulty: cycleDifficulty,
    restart,
    copy: copyReport,
  };

  target.addEventListener("keydown", (event) => {
    const action = actions[debugKeyAction(event, view.isOpen())];
    if (!action || event.repeat || withBrowserModifier(event)) return;
    event.preventDefault();
    action();
  });

  function controlLines(level) {
    const choice = DIFFICULTY_CHOICES[difficultyChoice].name;
    const armed = restartArmed(restartArmedAt, seconds());
    return [
      `Shift+L difficulty: ${choice}, level in use ${level} (${levelName(level)})`,
      armed ? RESTART_ASK : RESTART_OFFER,
      copyWords,
    ];
  }

  function update({ now, pace, inputs, heard, autoLevel }) {
    const frameAt = performance.now();
    fps = smoothedFps(fps, frameAt - lastFrameAt);
    lastFrameAt = frameAt;
    if (!view.isOpen()) return;
    stateLines = liveStateLines({
      stepIndex: now.stepIndex,
      kind: now.step.kind,
      phase: now.phase,
      pace,
      fps,
      inputs,
      roomLevel: heard.level,
      lastError: errorLog.last(),
    });
    view.show({
      highlight,
      current: now.stepIndex,
      stateLines,
      controlLines: controlLines(levelInUse(difficultyChoice, autoLevel)),
    });
  }

  return {
    update,
    isOpen: view.isOpen,
    level: (autoLevel) => levelInUse(difficultyChoice, autoLevel),
  };
}
