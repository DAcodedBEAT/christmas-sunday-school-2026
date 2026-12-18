const SOUND_FOR_CUE = { tick: "tick", go: "go", win: "win", miss: "miss", cheer: "reveal" };

export function momentOf({ step, phase }, litCount) {
  return { kind: step.kind, phase, litCount };
}

function soundForCardChange(before, now) {
  if (now.kind === "finale") return before.kind === "finale" ? null : "finale";
  if (now.kind === "scoreboard") return before.kind === "scoreboard" ? null : "win";
  if (now.phase === "reveal") return "reveal";
  return now.litCount > before.litCount ? "chime" : null;
}

export function soundForMoment(cue, before, now) {
  return SOUND_FOR_CUE[cue] ?? soundForCardChange(before, now);
}
