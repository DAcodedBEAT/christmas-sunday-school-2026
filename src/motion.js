const CALM_QUERY = "(prefers-reduced-motion: reduce)";
const SWITCH = "motion";
const CALM = "calm";

export function calmMotionWanted({
  search = globalThis.location?.search ?? "",
  matchMedia = globalThis.matchMedia?.bind(globalThis),
} = {}) {
  if (new URLSearchParams(search).get(SWITCH) === CALM) return true;
  return matchMedia?.(CALM_QUERY).matches ?? false;
}
