const STORY_PAGES = 2;
const HOW_TO_PAGES = 2;
const GAME_KINDS = ["duel", "bonus"];

export function pagesIn(step, phase) {
  if (phase === "telling") return STORY_PAGES + (step.beat?.alsoInTheStory ? 1 : 0);
  if (phase === "howTo" && GAME_KINDS.includes(step.kind)) return HOW_TO_PAGES;
  return 1;
}
