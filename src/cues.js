const SOUND_FOR_DUEL_CUE = { tick: "tick", go: "go", win: "win", miss: "miss" };

export function momentOf({ step, phase }, litCount) {
  return { kind: step.kind, phase, litCount };
}

function soundForCardChange(before, now) {
  if (now.kind === "finale") return before.kind === "finale" ? null : "finale";
  if (now.phase === "reveal") return "reveal";
  return now.litCount > before.litCount ? "chime" : null;
}

export function soundForMoment(cue, before, now) {
  return SOUND_FOR_DUEL_CUE[cue] ?? soundForCardChange(before, now);
}
