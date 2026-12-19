import { BOTH, DOUBLE_BLUE, DOUBLE_GOLD, NONE, winnersOf } from "./scoring.js";

const SEAT_NAMES = ["Gold", "Blue"];
const TONE_FOR_RESULT = {
  0: "gold",
  1: "blue",
  [BOTH]: "both",
  [DOUBLE_GOLD]: "gold",
  [DOUBLE_BLUE]: "blue",
};

const starsWord = (count) => `${count} ${count === 1 ? "star" : "stars"}`;

export function starsPerSeat(beatResults) {
  const stars = [0, 0];
  beatResults.forEach((result) =>
    winnersOf(result).forEach((seat) => {
      stars[seat] += 1;
    }),
  );
  return stars;
}

export function medallionTone(result) {
  return TONE_FOR_RESULT[result] ?? "none";
}

export function leadingSeat([gold, blue]) {
  if (gold + blue === 0) return NONE;
  if (gold === blue) return BOTH;
  return gold > blue ? 0 : 1;
}

export function gamesToShow(games, optionalGames = [], beatResults = []) {
  return games
    .map((game, order) => ({ game, result: beatResults[order] }))
    .filter(({ game, result }) => result !== undefined || !optionalGames.includes(game));
}

const CROWNING_FOR_LEADER = {
  0: "Gold takes the night!",
  1: "Blue takes the night!",
  [BOTH]: "Gold and Blue share the night!",
  [NONE]: "The stars are waiting for next time!",
};

function togetherLine(total) {
  if (total === 0) return "Together you finished the whole story.";
  return `Together you lit ${starsWord(total)} and finished the whole story.`;
}

export function scoreboardSummary(beatResults) {
  const stars = starsPerSeat(beatResults);
  const leader = leadingSeat(stars);
  return {
    tones: beatResults.map(medallionTone),
    stars,
    leader,
    seatTotals: stars.map((count, seat) => `${SEAT_NAMES[seat]} ${starsWord(count)}`),
    crowning: CROWNING_FOR_LEADER[leader],
    together: togetherLine(stars[0] + stars[1]),
  };
}
