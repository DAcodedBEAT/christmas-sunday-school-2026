import { createOptionalStepGuard } from "./safety-net.js";

const CUES = { good: "blip", bad: "thud", big: "flourish" };
const SHAKES = { bad: "shake-bad", big: "shake-big" };
const SHORTEST_CUE_GAP_MS = 120;
const SHAKE_MS = 250;
const BOTH_PLAYERS = [0, 1];
const COUNTDOWN_CUES = ["tick", "go"];

export function createFeel({
  frame,
  playSound,
  rumblers,
  calmMotion,
  onError,
  onEvent = () => {},
  now = () => performance.now(),
  wait = setTimeout,
}) {
  const attempt = createOptionalStepGuard(onError);
  const lastCueAt = new Map();
  let shaking = false;

  function cueDue(kind) {
    const due = now() - (lastCueAt.get(kind) ?? -Infinity) >= SHORTEST_CUE_GAP_MS;
    if (due) lastCueAt.set(kind, now());
    return due;
  }

  function shake(kind) {
    const shakeClass = SHAKES[kind];
    if (calmMotion || shaking || !shakeClass) return;
    shaking = true;
    frame.classList.add(shakeClass);
    wait(() => {
      frame.classList.remove(shakeClass);
      shaking = false;
    }, SHAKE_MS);
  }

  function rumble(player, pattern) {
    const players = player === null ? BOTH_PLAYERS : [player];
    players.forEach((each) =>
      rumblers.forEach((rumbler) => attempt(() => rumbler.rumble(each, pattern))),
    );
  }

  function feel(event) {
    const { kind, player } = event;
    if (!CUES[kind]) return;
    attempt(() => onEvent(event));
    rumble(player ?? null, kind);
    if (!cueDue(kind)) return;
    attempt(() => playSound(CUES[kind]));
    attempt(() => shake(kind));
  }

  function feelGame(game) {
    attempt(() => (game?.takeEvents?.() ?? []).forEach(feel));
  }

  function feelCountdown(cue) {
    if (COUNTDOWN_CUES.includes(cue)) rumble(null, "tick");
  }

  const feelHit = (player) => rumble(player, "big");

  return { feelGame, feelCountdown, feelHit };
}
