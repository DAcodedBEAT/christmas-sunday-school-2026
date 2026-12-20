import { NONE, clamp, winnersOf } from "./scoring.js";
import { countedResult, trailingSeat } from "./comeback.js";
import { anyoneActed } from "./games/inputs.js";
import { createShoutMeter } from "./shout.js";
import { createBoost, totalProgress } from "./boost.js";

const COUNTDOWN_SECONDS = 3;
const SECONDS_OF_CHEERING_PER_CHEER = 4;
const SECONDS_TO_ENJOY_A_GOOD_SHOUT = 1.2;
const QUIET_ROOM = { level: 0, saidTheLine: false };
const FIRST_PHASE = { story: "telling", duel: "howTo", bonus: "howTo", quiz: "ask" };
const SPARE_PLAY_SECONDS_BEFORE_GIVING_UP = 8;
const SECONDS_BEFORE_SHOUT_WAIT_IS_LONG = 20;
const SECONDS_WITHOUT_INPUT_BEFORE_REMINDER = 10;
const SECONDS_WITHOUT_PROGRESS_BEFORE_REMINDER = 15;
export const OVERRAN = "overran";
export const CRASHED = "crashed";

export function createSession({
  steps,
  createGame,
  createBonus = () => null,
  notify,
  chooseNextStep = (stepIndex) => stepIndex,
  pagesIn = () => 1,
  reportGameError = () => {},
}) {
  const results = new Map();
  const problems = new Map();
  let stepIndex = 0;
  let phase = null;
  let page = 0;
  const trail = [];
  let game = null;
  let countdown = 0;
  let secondsPlaying = 0;
  let secondsWithoutInput = 0;
  let secondsWithoutProgress = 0;
  let bestProgress = 0;
  let secondsSinceShout = 0;
  let secondsWaitingForShout = 0;
  let roomLoudness = 0;
  const shout = createShoutMeter();
  const cheer = createShoutMeter({ secondsOfShoutingNeeded: SECONDS_OF_CHEERING_PER_CHEER });
  const boost = createBoost();
  let cheers = 0;
  let cheerLoudness = 0;
  const duelStepIndexes = steps.flatMap((each, index) => (each.kind === "duel" ? [index] : []));

  const step = () => steps[stepIndex];
  const duelUndecided = () => step().kind === "duel" && phase !== "result";
  const gameUnderWay = () => phase === "countdown" || phase === "playing" || phase === "stuck";

  function bonusForStep() {
    try {
      return createBonus(step().beat.bonus);
    } catch (error) {
      reportGameError(error);
      return null;
    }
  }

  function gameForStep() {
    if (step().kind === "bonus") return bonusForStep();
    if (step().kind !== "duel") return null;
    try {
      return createGame(step().game);
    } catch (error) {
      reportGameError(error);
      problems.set(stepIndex, CRASHED);
      results.set(stepIndex, NONE);
      return null;
    }
  }

  function goTo(targetIndex, { remember = true } = {}) {
    const target = clamp(targetIndex, 0, steps.length - 1);
    if (remember && target !== stepIndex) trail.push(stepIndex);
    stepIndex = target;
    game = gameForStep();
    boost.reset();
    phase = results.has(stepIndex) ? "result" : (FIRST_PHASE[step().kind] ?? null);
    page = 0;
    notify("changed");
  }

  function startCountdown() {
    phase = "countdown";
    countdown = COUNTDOWN_SECONDS;
    notify("tick");
  }

  function startPlaying() {
    phase = "playing";
    countdown = 0;
    secondsPlaying = 0;
    secondsWithoutInput = 0;
    secondsWithoutProgress = 0;
    bestProgress = 0;
    cheer.startOver();
    boost.reset();
    notify("go");
  }

  function resumePlaying() {
    phase = "playing";
    secondsWithoutInput = 0;
    secondsWithoutProgress = 0;
    notify("go");
  }

  function remindHowToPlay() {
    phase = "stuck";
    notify("changed");
  }

  function startRound() {
    if (!game) return goToNextStep();
    phase = "round";
    notify("changed");
  }

  function finishRound() {
    phase = "roundOver";
    notify("changed");
  }

  function revealAnswer() {
    phase = "reveal";
    notify("changed");
  }

  function failGame(problem) {
    if (phase === "round") return finishRound();
    if (!gameUnderWay()) return;
    problems.set(stepIndex, problem);
    finishDuel(NONE);
  }

  function finishDuel(result) {
    phase = "result";
    results.set(stepIndex, result);
    notify(result === NONE ? "miss" : "win");
  }

  function cueTheRoom() {
    shout.startOver();
    secondsWaitingForShout = 0;
    phase = "shout";
    notify("changed");
  }

  function goToNextStep() {
    goTo(chooseNextStep(stepIndex + 1));
  }

  const PHASE_BEFORE = { shout: "telling", shouted: "telling", reveal: "ask" };

  const START_FROM_HOW_TO = { duel: startCountdown, bonus: startRound };

  const ADVANCE_FROM_PHASE = {
    telling: cueTheRoom,
    howTo: () => START_FROM_HOW_TO[step().kind](),
    countdown: startPlaying,
    playing: () => {},
    stuck: resumePlaying,
    ask: revealAnswer,
  };

  const pageCount = () => pagesIn(step(), phase);

  function turnPage(by) {
    page += by;
    notify("changed");
  }

  function advance() {
    if (page < pageCount() - 1) return turnPage(1);
    const next = ADVANCE_FROM_PHASE[phase] ?? goToNextStep;
    next();
  }

  function showLastPageOf(earlierPhase) {
    phase = earlierPhase;
    page = pageCount() - 1;
    notify("changed");
  }

  function back() {
    if (page > 0 && pageCount() > 1) return turnPage(-1);
    const earlierPhase = PHASE_BEFORE[phase];
    if (earlierPhase) return showLastPageOf(earlierPhase);
    if (gameUnderWay() || phase === "round" || phase === "roundOver") {
      goTo(stepIndex, { remember: false });
      return showLastPageOf("howTo");
    }
    if (trail.length === 0) return;
    goTo(trail.pop(), { remember: false });
    page = pageCount() - 1;
  }

  function awardByHand(player) {
    if (duelUndecided()) finishDuel(player);
  }

  function replay() {
    if (step().kind !== "duel") return;
    results.delete(stepIndex);
    problems.delete(stepIndex);
    goTo(stepIndex, { remember: false });
  }

  function restart() {
    results.clear();
    problems.clear();
    cheers = 0;
    trail.length = 0;
    goTo(0, { remember: false });
  }

  function tickCountdown(dt) {
    const secondsShown = Math.ceil(countdown);
    countdown -= dt;
    if (countdown <= 0) startPlaying();
    else if (Math.ceil(countdown) !== secondsShown) notify("tick");
  }

  const overran = () =>
    secondsPlaying > (game.longestSeconds ?? Infinity) + SPARE_PLAY_SECONDS_BEFORE_GIVING_UP;

  function updateGame(dt, inputs) {
    boost.tick(dt);
    game.update(boost.scale(inputs), dt);
    if (game.winner() !== null) finishDuel(game.winner());
    else if (overran()) failGame(OVERRAN);
  }

  function trackProgress(dt) {
    const progress = totalProgress(game.progress?.());
    if (progress === undefined) return;
    secondsWithoutProgress = progress > bestProgress ? 0 : secondsWithoutProgress + dt;
    bestProgress = Math.max(bestProgress, progress);
  }

  function watchForNoProgress(dt, inputs) {
    if (game.stillnessIsPlay || phase !== "playing") return;
    secondsWithoutInput = anyoneActed(inputs) ? 0 : secondsWithoutInput + dt;
    trackProgress(dt);
    const idle = secondsWithoutInput >= SECONDS_WITHOUT_INPUT_BEFORE_REMINDER;
    const stalled = secondsWithoutProgress >= SECONDS_WITHOUT_PROGRESS_BEFORE_REMINDER;
    if (idle || stalled) remindHowToPlay();
  }

  function cheerOn(dt, room) {
    if (phase !== "playing") return;
    cheer.listenToRoom(room.level, dt);
    cheer.hear(room.level, dt);
    if (!cheer.reached()) return;
    cheers += 1;
    boost.onCheer(game.progress?.());
    cheer.startOver();
    notify("cheer");
  }

  function tickGame(dt, inputs, room) {
    secondsPlaying += dt;
    try {
      updateGame(dt, inputs);
      cheerOn(dt, room);
      watchForNoProgress(dt, inputs);
    } catch (error) {
      reportGameError(error);
      failGame(CRASHED);
    }
  }

  function tickRound(dt, inputs) {
    try {
      game.update(inputs, dt);
      if (game.winner() !== null) finishRound();
    } catch (error) {
      reportGameError(error);
      finishRound();
    }
  }

  function tickShout(dt, inputs, room) {
    secondsWaitingForShout += dt;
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
    round: tickRound,
  };

  const finiteOrZero = (value) => (Number.isFinite(value) ? value : 0);

  function tick(dt, inputs, heard = QUIET_ROOM) {
    const seconds = Math.max(0, finiteOrZero(dt));
    const room = { ...heard, level: finiteOrZero(heard.level) };
    roomLoudness = shout.loudnessShare(room.level);
    cheerLoudness = cheer.loudnessShare(room.level);
    TICK_IN_PHASE[phase]?.(seconds, inputs, room);
  }

  function countedResultOfDuel(index) {
    const { earlierDuels } = steps[index];
    const result = results.get(index);
    if (earlierDuels === undefined) return result;
    const earlierResults = duelStepIndexes.slice(0, earlierDuels).map((each) => results.get(each));
    return countedResult(result, trailingSeat(earlierResults));
  }

  function snapshot() {
    const countedResults = duelStepIndexes.map(countedResultOfDuel);
    return {
      step: step(),
      stepIndex,
      phase,
      page,
      pages: pageCount(),
      game,
      countdownShown: Math.ceil(countdown),
      result: results.get(stepIndex),
      problem: problems.get(stepIndex) ?? null,
      shoutWaitedLong:
        phase === "shout" && secondsWaitingForShout >= SECONDS_BEFORE_SHOUT_WAIT_IS_LONG,
      shout: { filled: shout.filled(), loudness: roomLoudness },
      cheer: { filled: cheer.filled(), loudness: cheerLoudness, count: cheers },
      boost: boost.state(),
      starOwners: countedResults.flatMap(winnersOf),
      beatResults: countedResults,
    };
  }

  return {
    advance,
    back,
    skip: goToNextStep,
    jumpTo: goTo,
    restart,
    failGame: () => failGame(CRASHED),
    awardByHand,
    replay,
    tick,
    snapshot,
  };
}
