import { playerControlModes } from "./controls.js";
import { PALETTE } from "./art/palette.js";
import { createBackdrop } from "./backdrop.js";
import { momentOf, soundForMoment } from "./cues.js";
import { createGame } from "./games/index.js";
import { combineInputs } from "./input/combine.js";
import { createGamepadInput } from "./input/gamepad.js";
import { createJoyConInput } from "./input/joycon.js";
import { createKeyboardInput } from "./input/keyboard.js";
import { difficultyLevel, helpedInputs, pacedGame } from "./pacing.js";
import { createParticles } from "./particles.js";
import { createPreflightCheck } from "./preflight-check.js";
import { questions } from "./quiz.js";
import { createRoom, roomPartsFor } from "./room.js";
import { BOTH, winnersOf } from "./scoring.js";
import { createSession } from "./session.js";
import { createSoundtrack } from "./soundtrack.js";
import { SOUNDS } from "./sound.js";
import { PLAYER_COLORS, STAGE, drawLanes, drawPlayerLabels } from "./stage.js";
import {
  buildSteps,
  litBeats,
  plannedSeconds,
  plannedSecondsAfterTitle,
  skippingQuizToFinishOnTime,
} from "./steps.js";
import { NIV_NOTICE, beats, finale, intro } from "./story.js";
import { createViews } from "./views.js";

const LONGEST_FRAME_SECONDS = 0.05;
const STARLIGHT = PALETTE.light;
const WIN_BURST = { x: STAGE.width / 2, y: STAGE.height / 2, count: 24, speed: 950, lifetime: 1.7 };
const FINALE_SHOWER = {
  y: -20,
  count: 12,
  speed: 520,
  lifetime: 3,
  heading: Math.PI / 2,
  spread: Math.PI,
  colors: [STARLIGHT, ...PLAYER_COLORS],
};
const FINALE_SHOWER_XS = [200, 500, 800, 1100, 1400];

const canvasContext = (selector) => document.querySelector(selector).getContext("2d");

const steps = buildSteps({ beats, questions });
const views = createViews(document);
const keyboard = createKeyboardInput(window);
const joyCons = createJoyConInput();
const gamepads = createGamepadInput();
const soundtrack = createSoundtrack();
const ctx = canvasContext("#stage");
const effectsCtx = canvasContext("#effects");
const sparkles = createParticles();
const calmMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const backdrop = createBackdrop({ canvas: document.querySelector("#sky"), calmMotion });
const room = createRoom(roomPartsFor(window));
const preflight = createPreflightCheck({
  target: window,
  doc: document,
  joyCons,
  gamepads,
  room,
  playChime: SOUNDS.chime,
});
const session = createSession({
  steps,
  createGame: (game) => createGame(pacedGame(game, difficultyLevel(secondsAheadOfPlan()))),
  adjustInputs: (inputs, { step, secondsPlaying }) =>
    helpedInputs(step.beat.game.type, inputs, secondsPlaying),
  notify: onSessionCue,
  roomIsListening: room.listening,
  chooseNextStep: (stepIndex) =>
    skippingQuizToFinishOnTime(steps, stepIndex, secondsSinceSessionBegan()),
});

let sessionStartedAt = null;
let lastFrameAt = performance.now();
let lastMoment = currentMoment();
let controlsShown = controlsInUse();

function litStops(now) {
  return litBeats(steps, beats.length, now.stepIndex, now.phase === "result");
}

function currentMoment() {
  const now = session.snapshot();
  return momentOf(now, litStops(now).filter(Boolean).length);
}

function settleInputsAtGo(cue) {
  if (cue !== "go") return;
  keyboard.settle();
  joyCons.settle();
  gamepads.settle();
}

const CELEBRATIONS = {
  win: () =>
    winnersOf(session.snapshot().result).forEach((player) => {
      sparkles.burst({ ...WIN_BURST, colors: [PLAYER_COLORS[player], STARLIGHT] });
    }),
  finale: () => FINALE_SHOWER_XS.forEach((x) => sparkles.burst({ ...FINALE_SHOWER, x })),
};

function celebrate(sound) {
  if (!calmMotion) CELEBRATIONS[sound]?.();
}

function onSessionCue(cue) {
  settleInputsAtGo(cue);
  const moment = currentMoment();
  const sound = soundForMoment(cue, lastMoment, moment);
  lastMoment = moment;
  SOUNDS[sound]?.();
  celebrate(sound);
  render();
}

function controlModes() {
  return playerControlModes({ joyCons: joyCons.status(), gamepads: gamepads.status() });
}

function controlsInUse() {
  return `${controlModes()}:${room.listening()}`;
}

function showCardOrPlayField(now) {
  const duelUnderWay = now.game && now.phase !== "howTo";
  if (duelUnderWay) return views.showPlay(now);
  return views.showCard(now.step, now.phase, {
    intro,
    finale,
    notice: NIV_NOTICE,
    starCount: now.starOwners.length,
    controlModes: controlModes(),
    roomListening: room.listening(),
  });
}

function startClockAfterTitle(now) {
  if (now.stepIndex > 0) sessionStartedAt ??= performance.now();
}

function render() {
  const now = session.snapshot();
  showCardOrPlayField(now);
  room.follow(now);
  backdrop.follow(now);
  views.showPath(beats, litStops(now), now.step.beatIndex);
  views.showEarnedStars(now.starOwners);
  startClockAfterTitle(now);
  soundtrack.follow(now);
}

function renderWhenControlsChange() {
  const controls = controlsInUse();
  if (controls === controlsShown) return;
  controlsShown = controls;
  render();
}

function toggleMusic() {
  soundtrack.toggleMuted();
  soundtrack.follow(session.snapshot());
}

function toggleFullScreen() {
  const browserRefused = () => {};
  if (document.fullscreenElement) document.exitFullscreen().catch(browserRefused);
  else document.documentElement.requestFullscreen().catch(browserRefused);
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
  Backslash: toggleMusic,
};

window.addEventListener("keydown", (event) => {
  const action = HOST_KEYS[event.code];
  if (!action || event.repeat) return;
  event.preventDefault();
  action();
  if (session.snapshot().stepIndex > 0) room.start();
});

function drawDuel({ game, phase }) {
  ctx.clearRect(0, 0, STAGE.width, STAGE.height);
  if (!game || phase === "howTo") return;
  drawLanes(ctx);
  game.draw(ctx, { decided: phase === "result" });
  drawPlayerLabels(ctx);
}

function drawEffects(dt) {
  if (sparkles.count() === 0) return;
  sparkles.update(dt);
  effectsCtx.clearRect(0, 0, STAGE.width, STAGE.height);
  sparkles.draw(effectsCtx);
}

function secondsSinceSessionBegan() {
  if (sessionStartedAt === null) return 0;
  const sinceTitle = (performance.now() - sessionStartedAt) / 1000;
  return plannedSeconds(steps[0]) + sinceTitle;
}

function secondsAheadOfPlan() {
  if (sessionStartedAt === null) return 0;
  const plannedStart = plannedSecondsAfterTitle(steps, session.snapshot().stepIndex - 1);
  return plannedStart - (performance.now() - sessionStartedAt) / 1000;
}

function showPace(now) {
  if (sessionStartedAt === null) return;
  const plannedEnd = plannedSecondsAfterTitle(steps, session.snapshot().stepIndex);
  const level = difficultyLevel(secondsAheadOfPlan());
  views.showClock((now - sessionStartedAt) / 1000, plannedEnd, level);
}

function frame(now) {
  const dt = Math.min((now - lastFrameAt) / 1000, LONGEST_FRAME_SECONDS);
  lastFrameAt = now;
  const inputs = combineInputs(keyboard.read(dt), joyCons.read(), gamepads.read(dt));
  const heard = room.heard();
  session.tick(dt, inputs, heard);
  renderWhenControlsChange();
  views.showRoomVolume(session.snapshot().shout);
  views.showInputReadout(inputs, { joyCons: joyCons.status(), gamepads: gamepads.status() }, heard);
  preflight.update(inputs, heard, session.snapshot().shout);
  backdrop.draw(dt);
  drawDuel(session.snapshot());
  drawEffects(dt);
  showPace(now);
  requestAnimationFrame(frame);
}

render();
requestAnimationFrame(frame);
