import { createMusicPlayer } from "./music/player.js";
import { MOMENT_TUNES } from "./music/tunes.js";

const PHASES_WITH_FULL_MUSIC = ["countdown", "playing"];
const PHASES_WITH_A_BEAT = [...PHASES_WITH_FULL_MUSIC, "stuck", "round", "roundOver"];
const KINDS_WITH_A_BEAT = ["quiz", "scoreboard"];

function momentOf(step) {
  return step.beat?.id ?? step.kind;
}

function browserAllowsSound() {
  return globalThis.navigator?.userActivation?.hasBeenActive ?? true;
}

export function arrangementFor({ step, phase }) {
  const hasBeat = KINDS_WITH_A_BEAT.includes(step.kind) || PHASES_WITH_A_BEAT.includes(phase);
  return hasBeat ? "game" : "story";
}

export function createSoundtrack({
  player = createMusicPlayer(),
  canPlay = browserAllowsSound,
} = {}) {
  function follow({ step, phase }) {
    if (!canPlay()) return;
    player.play(MOMENT_TUNES[momentOf(step)]?.tune ?? null, arrangementFor({ step, phase }));
    player.setLevel(PHASES_WITH_FULL_MUSIC.includes(phase) ? "playing" : "reading");
  }

  return { follow, toggleMuted: player.toggleMuted, muted: player.muted };
}
