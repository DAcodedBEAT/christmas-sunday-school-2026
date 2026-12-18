import { createGame } from "./games/index.js";
import { combineInputs } from "./input/combine.js";
import { createJoyConInput } from "./input/joycon.js";
import { createKeyboardInput } from "./input/keyboard.js";
import { questions } from "./quiz.js";
import { createSession } from "./session.js";
import { playGo, playMiss, playTick, playWin } from "./sound.js";
import { BOTH } from "./scoring.js";
import { STAGE, drawBackdrop, drawPlayerLabels } from "./stage.js";
import { buildSteps, litBeats, plannedSecondsAfterTitle } from "./steps.js";
import { NIV_NOTICE, beats, finale, intro } from "./story.js";
import { createViews, resultMessage } from "./views.js";

const LONGEST_FRAME_SECONDS = 0.05;
const SOUND_FOR_CUE = { tick: playTick, go: playGo, win: playWin, miss: playMiss };

const steps = buildSteps({ beats, questions });
const views = createViews(document);
const keyboard = createKeyboardInput(window);
const joyCons = createJoyConInput();
const ctx = document.querySelector("#stage").getContext("2d");
const session = createSession({ steps, createGame, notify: onSessionCue });

let sessionStartedAt = null;
let lastFrameAt = performance.now();

function settleInputsAtGo(cue) {
  if (cue !== "go") return;
  keyboard.settle();
  joyCons.settle();
}

function onSessionCue(cue) {
  settleInputsAtGo(cue);
  SOUND_FOR_CUE[cue]?.();
  render();
}

function bannerText({ phase, countdownShown, result }) {
  if (phase === "countdown") return String(countdownShown);
  return phase === "result" ? resultMessage(result) : "";
}

function showCardOrPlayField(now) {
  const duelUnderWay = now.game && now.phase !== "howTo";
  if (duelUnderWay) {
    return views.showPlay(bannerText(now), { coversPlayField: now.phase === "result" });
  }
  return views.showCard(now.step, now.phase, {
    intro,
    finale,
    notice: NIV_NOTICE,
    starCount: now.starOwners.length,
  });
}

function startClockAfterTitle(now) {
  if (now.stepIndex > 0) sessionStartedAt ??= performance.now();
}

function render() {
  const now = session.snapshot();
  showCardOrPlayField(now);
  const lit = litBeats(steps, beats.length, now.stepIndex, now.phase === "result");
  views.showPath(beats, lit, now.step.beatIndex);
  views.showEarnedStars(now.starOwners);
  startClockAfterTitle(now);
}

function toggleFullScreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen();
}

const HOST_KEYS = {
  Space: session.advance,
  ArrowRight: session.advance,
  ArrowLeft: session.back,
  Digit1: () => session.awardByHand(0),
  Digit2: () => session.awardByHand(1),
  Digit3: () => session.awardByHand(BOTH),
  Digit9: session.replay,
  Digit0: session.skip,
  Equal: toggleFullScreen,
  Minus: joyCons.connect,
  BracketLeft: joyCons.captureLevel,
  BracketRight: joyCons.captureTiltedRight,
  Backquote: views.toggleInputReadout,
};

window.addEventListener("keydown", (event) => {
  const action = HOST_KEYS[event.code];
  if (!action || event.repeat) return;
  event.preventDefault();
  action();
});

function drawDuel(game) {
  if (!game) return;
  drawBackdrop(ctx);
  game.draw(ctx);
  drawPlayerLabels(ctx);
}

function showPace(now) {
  if (sessionStartedAt === null) return;
  const plannedEnd = plannedSecondsAfterTitle(steps, session.snapshot().stepIndex);
  views.showClock((now - sessionStartedAt) / 1000, plannedEnd);
}

function frame(now) {
  const dt = Math.min((now - lastFrameAt) / 1000, LONGEST_FRAME_SECONDS);
  lastFrameAt = now;
  const inputs = combineInputs(keyboard.read(dt), joyCons.read());
  session.tick(dt, inputs);
  views.showInputReadout(inputs, joyCons.status());
  ctx.clearRect(0, 0, STAGE.width, STAGE.height);
  drawDuel(session.snapshot().game);
  showPace(now);
  requestAnimationFrame(frame);
}

render();
requestAnimationFrame(frame);
