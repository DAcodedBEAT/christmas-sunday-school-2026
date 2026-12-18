import { NONE, clamp, winnersOf } from "./scoring.js";

const COUNTDOWN_SECONDS = 3;
const FIRST_PHASE = { duel: "howTo", quiz: "ask" };

export function createSession({
  steps,
  createGame,
  notify,
  chooseNextStep = (stepIndex) => stepIndex,
  adjustInputs = (inputs) => inputs,
}) {
  const results = new Map();
  let stepIndex = 0;
  let phase = null;
  let game = null;
  let countdown = 0;
  let secondsPlaying = 0;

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

  const ADVANCE_FROM_PHASE = {
    howTo: startCountdown,
    countdown: () => {},
    playing: () => {},
    ask: revealAnswer,
  };

  function advance() {
    const next = ADVANCE_FROM_PHASE[phase] ?? (() => goTo(chooseNextStep(stepIndex + 1)));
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

  const TICK_IN_PHASE = { countdown: tickCountdown, playing: tickGame };

  function tick(dt, inputs) {
    TICK_IN_PHASE[phase]?.(dt, inputs);
  }

  function snapshot() {
    return {
      step: step(),
      stepIndex,
      phase,
      game,
      countdownShown: Math.ceil(countdown),
      result: results.get(stepIndex),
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
