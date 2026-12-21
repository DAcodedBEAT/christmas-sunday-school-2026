import { calmMotionWanted } from "./motion.js";
import { playerControlModes } from "./controls.js";
import { PALETTE } from "./art/palette.js";
import { momentOf, soundForMoment } from "./cues.js";
import { createGame } from "./games/index.js";
import { createStatues } from "./games/statues.js";
import { combineInputs } from "./input/combine.js";
import { createFeel } from "./feel.js";
import { createInputCheck } from "./demo-view.js";
import { createGamepadInput } from "./input/gamepad.js";
import { createJoyConInput } from "./input/joycon.js";
import { createKeyboardInput } from "./input/keyboard.js";
import { sparkleFor } from "./event-sparkles.js";
import { createDebugPanel } from "./debug-panel.js";
import { createHelpScreen } from "./help-view.js";
import { listenToHost } from "./host-keys.js";
import { HOST_CHANNEL, serveHostView } from "./host-link.js";
import { hostStatus } from "./host-status.js";
import { createPaceClock } from "./pace-clock.js";
import { pacedGame } from "./pacing.js";
import { createParticles } from "./particles.js";
import { createStarFlights } from "./star-flights.js";
import { createPreflightCheck } from "./preflight-check.js";
import { questions } from "./quiz.js";
import { createRoom, roomPartsFor } from "./room.js";
import { BOTH, losingSeats, winnersOf } from "./scoring.js";
import { createShootingStars, createSnowfall } from "./sky-effects.js";
import {
  createErrorLog,
  createOptionalStepGuard,
  guardedLoop,
  listenForPageErrors,
} from "./safety-net.js";
import { CRASHED, createSession } from "./session.js";
import { createSoundtrack } from "./soundtrack.js";
import { createStoryBackdrop } from "./stage3d/index.js";
import { SOUNDS } from "./sound.js";
import { soundIsOff } from "./silent.js";
import {
  PLAYER_COLORS,
  STAGE,
  drawHalo,
  drawLanes,
  drawPlayerLabels,
  drawSprite,
  laneY,
} from "./stage.js";
import { pagesIn } from "./pages.js";
import { createEndBy, sessionLimitSeconds, sessionSecondsLeft } from "./deadline.js";
import { buildSteps, litBeats, skippingOptionalStepsToFinishOnTime } from "./steps.js";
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
const GO_BURST = {
  x: 1380,
  count: 16,
  speed: 700,
  lifetime: 1,
  colors: [PALETTE.green3, STARLIGHT],
};
const WINNER_MARK = { x: 260, offsetY: -95, sprites: ["goldStar", "blueStar"] };
const DIM_LANE = { left: 30, halfHeight: 130, color: "rgba(23, 16, 31, 0.5)" };
const HALO_PULSE = { base: 38, swing: 12, hertz: 2 };
const PHASES_THAT_HEAR_THE_ROOM = ["telling", "shout", "playing"];

const canvasContext = (selector) => document.querySelector(selector).getContext("2d");

const steps = buildSteps({ beats, questions });
const endBy = createEndBy(window.location.search);
const views = createViews(document);
const keyboard = createKeyboardInput(window);
const joyCons = createJoyConInput();
const gamepads = createGamepadInput(
  undefined,
  {},
  (pad) => joyCons.status().some((seat) => seat !== "none") && /057e|Joy-Con/i.test(pad.id),
);
const soundtrack = createSoundtrack();
const ctx = canvasContext("#stage");
const effectsCtx = canvasContext("#effects");
const sparkles = createParticles();
const starFlights = createStarFlights({
  canvas: effectsCtx.canvas,
  row: document.querySelector("#earned-stars"),
});
const calmMotion = calmMotionWanted();
const snowfall = createSnowfall();
const shootingStars = createShootingStars();
if (calmMotion) document.querySelector("#frame").dataset.motion = "calm";
const backdrop = createStoryBackdrop({
  doc: document,
  search: window.location.search,
  calmMotion,
  palette: PALETTE,
});
const room = createRoom(roomPartsFor(window));
const preflight = createPreflightCheck({
  target: window,
  doc: document,
  joyCons,
  gamepads,
  room,
  playChime: SOUNDS.chime,
});
const help = createHelpScreen({ target: window, doc: document });
const errorLog = createErrorLog({ where: () => session.snapshot() });
const attempt = createOptionalStepGuard(errorLog.note);
function sparkleForEvent(event) {
  const sparkle = calmMotion ? null : sparkleFor(event);
  if (sparkle) sparkles.burst(sparkle);
}
const feel = createFeel({
  frame: document.querySelector("#frame"),
  playSound: (cue) => SOUNDS[cue]?.(),
  rumblers: [joyCons, gamepads],
  calmMotion,
  onError: errorLog.note,
  onEvent: sparkleForEvent,
});
const session = createSession({
  steps,
  createGame: (game) => createGame(pacedGame(game, levelInUse())),
  createBonus: () => createStatues({ onLight: () => attempt(() => SOUNDS.chime()) }),
  reportGameError: errorLog.note,
  notify: onSessionCue,
  pagesIn,
  chooseNextStep: (stepIndex) => {
    const elapsed = paceClock.secondsSinceSessionBegan();
    const target = skippingOptionalStepsToFinishOnTime(
      steps,
      stepIndex,
      elapsed,
      sessionLimitSeconds(endBy.deadline(), elapsed),
    );
    paceClock.movedOffPlan(stepIndex, target);
    return target;
  },
});
const sessionSeconds = () => paceClock.secondsSinceSessionBegan();
const paceClock = createPaceClock({ steps, stepIndex: () => session.snapshot().stepIndex });
function restartSession() {
  session.restart();
  paceClock.reset();
  views.clearClock();
}
function skipOneCardByHand() {
  const fromIndex = session.snapshot().stepIndex;
  session.skip();
  paceClock.movedOffPlan(fromIndex, Math.min(fromIndex + 1, session.snapshot().stepIndex));
}
function movedByHand(move) {
  return (...where) => {
    const fromIndex = session.snapshot().stepIndex;
    move(...where);
    paceClock.movedOffPlan(fromIndex, session.snapshot().stepIndex);
  };
}
const debugPanel = createDebugPanel({
  target: window,
  doc: document,
  steps,
  session: { ...session, jumpTo: movedByHand(session.jumpTo) },
  errorLog,
  restartSession,
});
const levelInUse = () => debugPanel.level(paceClock.automaticLevel());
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

const showerTheRoom = () =>
  FINALE_SHOWER_XS.forEach((x) => sparkles.burst({ ...FINALE_SHOWER, x }));

function lightTheWindowStars() {
  session.snapshot().starOwners.forEach((player) => starFlights.launch(player));
}

function burstAtLaneStarts() {
  PLAYER_COLORS.forEach((color, player) =>
    sparkles.burst({ ...GO_BURST, y: laneY(player), colors: [...GO_BURST.colors, color] }),
  );
}

function burstForWinners() {
  winnersOf(session.snapshot().result).forEach((player) => {
    starFlights.launch(player);
    sparkles.burst({ ...WIN_BURST, colors: [PLAYER_COLORS[player], STARLIGHT] });
  });
}

function cheerBurst() {
  PLAYER_COLORS.forEach((color) => sparkles.burst({ ...WIN_BURST, colors: [color, STARLIGHT] }));
}

const CELEBRATIONS = {
  win: () => (session.snapshot().step.kind === "scoreboard" ? showerTheRoom() : burstForWinners()),
  finale: () => {
    showerTheRoom();
    lightTheWindowStars();
  },
  reveal: cheerBurst,
};

function celebrate(sound) {
  if (!calmMotion) CELEBRATIONS[sound]?.();
}

function onSessionCue(cue) {
  settleInputsAtGo(cue);
  const moment = currentMoment();
  const sound = soundForMoment(cue, lastMoment, moment);
  lastMoment = moment;
  render();
  attempt(() => SOUNDS[sound]?.());
  attempt(() => feel.feelCountdown(cue));
  attempt(() => celebrate(sound));
  if (cue === "go" && !calmMotion) attempt(burstAtLaneStarts);
}

const HOW_TO_PHASES = ["howTo", "stuck"];
const inputCheck = createInputCheck();
const BUZZ_GAP_MILLISECONDS = 800;

function identifyControllers() {
  [0, 1].forEach((player) =>
    setTimeout(() => {
      inputCheck.flash(player);
      feel.feelHit(player);
    }, player * BUZZ_GAP_MILLISECONDS),
  );
}

function swapPlayers() {
  joyCons.swap();
  render();
  identifyControllers();
}

function checkInputsOnHowTo(inputs) {
  if (HOW_TO_PHASES.includes(session.snapshot().phase)) inputCheck.update(inputs, feel.feelHit);
}

function controlModes() {
  return playerControlModes({ joyCons: joyCons.status(), gamepads: gamepads.status() });
}

function controlsInUse() {
  return `${controlModes()}:${room.listening()}`;
}

function showCardOrPlayField(now) {
  const duelUnderWay = (now.game || now.problem) && !HOW_TO_PHASES.includes(now.phase);
  if (duelUnderWay) return views.showPlay(now);
  return views.showCard(now.step, now.phase, {
    intro,
    finale,
    notice: NIV_NOTICE,
    starCount: now.starOwners.length,
    beatResults: now.beatResults,
    page: now.page,
    controlModes: controlModes(),
  });
}

function render() {
  const now = session.snapshot();
  showCardOrPlayField(now);
  room.follow(now);
  backdrop.follow(now);
  views.showPath(beats, litStops(now), now.step.beatIndex);
  views.showEarnedStars(now.starOwners);
  paceClock.startAfterTitle();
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

function jumpToCardByHand(index) {
  if (Number.isInteger(index) && index >= 0 && index < steps.length)
    movedByHand(session.jumpTo)(index);
}

const hostCommands = {
  advance: session.advance,
  back: movedByHand(session.back),
  awardGold: () => session.awardByHand(0),
  awardBlue: () => session.awardByHand(1),
  awardBoth: () => session.awardByHand(BOTH),
  replay: session.replay,
  skip: skipOneCardByHand,
  toggleMusic,
  jumpTo: jumpToCardByHand,
  restart: restartSession,
  setEndBy: (text) => (text ? endBy.set(text) : endBy.clear()),
  calibrateLevel: joyCons.captureLevel,
  calibrateTiltedRight: joyCons.captureTiltedRight,
  adoptJoyCons: () => joyCons.reconnectGranted?.()?.catch(errorLog.note),
  startMicrophone: room.start,
  testChime: () => attempt(() => SOUNDS.chime()),
};

listenToHost({
  target: window,
  frame: document.querySelector("#frame"),
  actions: {
    ...hostCommands,
    toggleFullScreen,
    connectJoyCon: joyCons.connect,
    toggleReadout: views.toggleInputReadout,
    toggleWindowDepth: backdrop.toggle,
    identifyControllers,
    swapPlayers,
  },
  debugOpen: debugPanel.isOpen,
  overlayOpen,
  phase: () => session.snapshot().phase,
  after: () => session.snapshot().stepIndex > 0 && room.start(),
});

if (globalThis.BroadcastChannel)
  serveHostView({
    channel: new BroadcastChannel(HOST_CHANNEL),
    commands: hostCommands,
    status: () =>
      hostStatus({
        steps,
        now: session.snapshot(),
        pace: paceClock.pace(),
        level: levelInUse(),
        endByNote: endBy.note(),
        secondsLeft: sessionSecondsLeft(endBy.deadline(), sessionSeconds()),
        endBy: endBy.shownTime(),
        sessionSeconds: sessionSeconds(),
        limitSeconds: sessionLimitSeconds(endBy.deadline(), sessionSeconds()),
        controllers: { joyCons: joyCons.status(), gamepads: gamepads.status() },
        microphone: room.listening(),
        error: errorLog.last(),
        gameHasKeys: document.hasFocus(),
        visible: document.visibilityState === "visible",
        fullScreen: Boolean(document.fullscreenElement),
        musicOn: !soundtrack.muted(),
        soundOff: soundIsOff(),
        webHid: Boolean(navigator.hid),
      }),
  });

function overlayOpen() {
  return preflight.isOpen() || help.isOpen() || debugPanel.isOpen();
}

function holdSpeechWhileAway() {
  room.hold(document.hidden || overlayOpen());
}

function roomLevelWanted() {
  const listening = PHASES_THAT_HEAR_THE_ROOM.includes(session.snapshot().phase);
  return listening || preflight.isOpen() || debugPanel.isOpen() || views.readoutShown();
}

function drawGame(game, decided) {
  try {
    game.draw(ctx, { decided });
  } catch (error) {
    errorLog.note(error);
    session.failGame();
  }
}

const nothingToDraw = ({ game, phase, problem }) =>
  !game || HOW_TO_PHASES.includes(phase) || problem === CRASHED;

function showWinnerLanes(result, now) {
  losingSeats(result).forEach((seat) => {
    ctx.fillStyle = DIM_LANE.color;
    ctx.fillRect(
      DIM_LANE.left,
      laneY(seat) - DIM_LANE.halfHeight,
      STAGE.width - 2 * DIM_LANE.left,
      2 * DIM_LANE.halfHeight,
    );
  });
  winnersOf(result).forEach((seat) => {
    const y = laneY(seat) + WINNER_MARK.offsetY;
    const pulse = calmMotion ? 0 : Math.sin((now / 1000) * HALO_PULSE.hertz * Math.PI * 2);
    drawHalo(ctx, WINNER_MARK.x, y, HALO_PULSE.base + HALO_PULSE.swing * pulse);
    drawSprite(ctx, WINNER_MARK.sprites[seat], WINNER_MARK.x, y);
  });
}

function drawTwoLaneGame(game, phase, result) {
  drawLanes(ctx);
  drawGame(game, phase === "result");
  if (phase === "result") showWinnerLanes(result, performance.now());
  drawPlayerLabels(ctx);
}

function drawDuel(now) {
  ctx.clearRect(0, 0, STAGE.width, STAGE.height);
  if (nothingToDraw(now)) return;
  if (now.step.kind === "bonus") drawGame(now.game, now.phase === "roundOver");
  else drawTwoLaneGame(now.game, now.phase, now.result);
}

let effectsDirty = false;

function moveTheSky(dt) {
  const kind = calmMotion ? null : session.snapshot().step.kind;
  const star = shootingStars.update(dt, kind === "title");
  if (star) sparkles.burst(star);
  snowfall.update(dt, kind === "finale");
}

function drawEffects(dt) {
  moveTheSky(dt);
  const live = sparkles.count() + starFlights.count() + snowfall.count();
  if (live === 0 && !effectsDirty) return;
  sparkles.update(dt);
  starFlights.update(dt);
  effectsCtx.clearRect(0, 0, STAGE.width, STAGE.height);
  sparkles.draw(effectsCtx);
  starFlights.draw(effectsCtx);
  snowfall.draw(effectsCtx);
  effectsDirty = live > 0;
}

const paceOnScreen = new URLSearchParams(window.location.search).get("clock") === "on";

function showPace() {
  if (!paceOnScreen || !paceClock.started()) return;
  const { elapsedSeconds, plannedSeconds } = paceClock.pace();
  views.showClock(elapsedSeconds, plannedSeconds, levelInUse());
}

const frame = guardedLoop(runFrame, errorLog.note, (next) => requestAnimationFrame(next));

function runFrame(now) {
  const dt = Math.min((now - lastFrameAt) / 1000, LONGEST_FRAME_SECONDS);
  lastFrameAt = now;
  const inputs = combineInputs(keyboard.read(dt), joyCons.read(), gamepads.read(dt));
  const heard = room.heard({ withLevel: roomLevelWanted() });
  session.tick(dt, inputs, heard);
  attempt(() => feel.feelGame(session.snapshot().game));
  drawDuel(session.snapshot());
  drawEffects(dt);
  attempt(holdSpeechWhileAway);
  attempt(renderWhenControlsChange);
  attempt(() => views.showRoomVolume(session.snapshot().shout));
  attempt(() => views.showShoutWait(session.snapshot().shoutWaitedLong));
  attempt(() => views.showCheer(session.snapshot()));
  attempt(() => checkInputsOnHowTo(inputs));
  attempt(() => showReadout(inputs, heard));
  attempt(() => preflight.update(inputs, heard, session.snapshot().shout));
  attempt(() => backdrop.draw(dt, now));
  attempt(showPace);
  attempt(() => showDebug(inputs, heard));
}

function showReadout(inputs, heard) {
  const controllers = { joyCons: joyCons.status(), gamepads: gamepads.status() };
  views.showInputReadout(inputs, controllers, heard);
}

function showDebug(inputs, heard) {
  const live = { now: session.snapshot(), pace: paceClock.pace(), inputs, heard };
  debugPanel.update({ ...live, autoLevel: paceClock.automaticLevel() });
}

let screenLock = null;
function keepScreenAwake() {
  if (document.hidden || screenLock || !navigator.wakeLock) return;
  navigator.wakeLock
    .request("screen")
    .then((lock) => {
      screenLock = lock;
      lock.addEventListener("release", () => {
        screenLock = null;
      });
    })
    .catch(() => {});
}

listenForPageErrors(window, errorLog);
document.addEventListener("visibilitychange", holdSpeechWhileAway);
document.addEventListener("visibilitychange", keepScreenAwake);
keepScreenAwake();
window.addEventListener("pagehide", room.release);
room.start();
render();
requestAnimationFrame(frame);
document.documentElement.dataset.ready = "true";
