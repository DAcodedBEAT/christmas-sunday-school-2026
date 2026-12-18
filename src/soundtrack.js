import { createMusicPlayer } from "./music/player.js";
import { MOMENT_TUNES } from "./music/tunes.js";

const PHASES_WITH_FULL_MUSIC = ["countdown", "playing"];

function momentOf(step) {
  return step.beat?.id ?? step.kind;
}

function browserAllowsSound() {
  return globalThis.navigator?.userActivation?.hasBeenActive ?? true;
}

export function createSoundtrack({
  player = createMusicPlayer(),
  canPlay = browserAllowsSound,
} = {}) {
  function follow({ step, phase }) {
    if (!canPlay()) return;
    player.play(MOMENT_TUNES[momentOf(step)]?.tune ?? null);
    player.setLevel(PHASES_WITH_FULL_MUSIC.includes(phase) ? "playing" : "reading");
  }

  return { follow, toggleMuted: player.toggleMuted };
}
