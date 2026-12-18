import { NONE, clamp, winnersOf } from "./scoring.js";
import { createShoutMeter } from "./shout.js";

const COUNTDOWN_SECONDS = 3;
const SECONDS_TO_ENJOY_A_GOOD_SHOUT = 1.2;
const QUIET_ROOM = { level: 0, saidTheLine: false };
const FIRST_PHASE = { story: "telling", duel: "howTo", quiz: "ask" };

export function createSession({
  steps,
  createGame,
  notify,
  chooseNextStep = (stepIndex) => stepIndex,
  adjustInputs = (inputs) => inputs,
  roomIsListening = () => false,
}) {
  const results = new Map();
  let stepIndex = 0;
  let phase = null;
  let game = null;
  let countdown = 0;
  let secondsPlaying = 0;
  let secondsSinceShout = 0;
  let roomLoudness = 0;
  const shout = createShoutMeter();

  const step = () => steps[stepIndex];
  const duelUndecided = () => step().kind === "duel" && phase !== "result";

  function goTo(targetIndex) {
    stepIndex = clamp(targetIndex, 0, steps.length - 1);
    phase = results.has(stepIndex) ? "result" : (FIRST_PHASE[step().kind] ?? null);
    game = step().kind === "duel" ? createGame(step().beat.game) : null;
    notify("changed");
  }

  function startCountdown() {
    phase = "countdown";
    countdown = COUNTDOWN_SECONDS;
    notify("tick");
  }

  function revealAnswer() {
    phase = "reveal";
    notify("changed");
  }

  function finishDuel(result) {
    phase = "result";
    results.set(stepIndex, result);
    notify(result === NONE ? "miss" : "win");
  }

  function cueTheRoom() {
    if (!roomIsListening()) return goToNextStep();
    shout.startOver();
    phase = "shout";
    notify("changed");
  }

  function goToNextStep() {
    goTo(chooseNextStep(stepIndex + 1));
  }

  const ADVANCE_FROM_PHASE = {
    telling: cueTheRoom,
    howTo: startCountdown,
    countdown: () => {},
    playing: () => {},
    ask: revealAnswer,
  };

  function advance() {
    const next = ADVANCE_FROM_PHASE[phase] ?? goToNextStep;
    next();
  }

  function awardByHand(player) {
    if (duelUndecided()) finishDuel(player);
  }

  function replay() {
    if (step().kind !== "duel") return;
    results.delete(stepIndex);
    goTo(stepIndex);
  }

  function tickCountdown(dt) {
    const secondsShown = Math.ceil(countdown);
    countdown -= dt;
    if (countdown <= 0) {
      phase = "playing";
      secondsPlaying = 0;
      notify("go");
    } else if (Math.ceil(countdown) !== secondsShown) notify("tick");
  }

  function tickGame(dt, inputs) {
    secondsPlaying += dt;
    game.update(adjustInputs(inputs, { step: step(), secondsPlaying }), dt);
    if (game.winner() !== null) finishDuel(game.winner());
  }

  function tickShout(dt, inputs, room) {
    shout.hear(room.level, dt);
    if (room.saidTheLine) shout.hearTheLine();
    if (!shout.reached()) return;
    phase = "shouted";
    secondsSinceShout = 0;
    notify("cheer");
  }

  function tickAfterShout(dt) {
    secondsSinceShout += dt;
    if (secondsSinceShout >= SECONDS_TO_ENJOY_A_GOOD_SHOUT) goToNextStep();
  }

  const TICK_IN_PHASE = {
    telling: (dt, inputs, room) => shout.listenToRoom(room.level, dt),
    shout: tickShout,
    shouted: tickAfterShout,
    countdown: tickCountdown,
    playing: tickGame,
  };

  function tick(dt, inputs, room = QUIET_ROOM) {
    roomLoudness = shout.loudnessShare(room.level);
    TICK_IN_PHASE[phase]?.(dt, inputs, room);
  }

  function snapshot() {
    return {
      step: step(),
      stepIndex,
      phase,
      game,
      countdownShown: Math.ceil(countdown),
      result: results.get(stepIndex),
      shout: { filled: shout.filled(), loudness: roomLoudness },
      starOwners: [...results.values()].flatMap(winnersOf),
    };
  }

  return {
    advance,
    back: () => goTo(stepIndex - 1),
    skip: () => goTo(stepIndex + 1),
    awardByHand,
    replay,
    tick,
    snapshot,
  };
}
