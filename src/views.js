import { BOTH, NONE } from "./scoring.js";
import { PLAYER_COLORS, PLAYER_NAMES } from "./stage.js";

const CONTROLS_HINT = "Gold: A · W · D     Blue: J · I · L     or one Joy-Con each";

const READOUT_HELP = "- connect   [ hold level   ] tilt right";

function element(tag, className, text = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function scriptureQuote({ text, reference }) {
  const quote = element("blockquote", "scripture", text);
  quote.append(element("cite", "reference", `${reference} (NIV)`));
  return quote;
}

function titleCard({ intro, notice }) {
  return [
    element("h1", "headline", intro.title),
    element("p", "narration", intro.narration),
    element("p", "prompt", "Press Space to begin"),
    element("p", "notice", notice),
  ];
}

function storyCard({ beat }) {
  return [
    element("p", "place", beat.place),
    element("p", "scene", beat.scene),
    element("h2", "headline", beat.title),
    element("p", "narration", beat.narration),
    scriptureQuote(beat.scripture),
    element("p", "room-line", `Everyone say: “${beat.roomLine}”`),
  ];
}

function howToCard({ beat }) {
  return [
    element("p", "place", "Game time: pick two players"),
    element("p", "scene", beat.scene),
    element("h2", "headline", beat.game.name),
    element("p", "narration", beat.game.howTo),
    element("p", "controls", CONTROLS_HINT),
    element("p", "prompt", "Press Space when both players are ready"),
  ];
}

function quizCard({ question, number, total }, phase) {
  const asking = [
    element("p", "place", `In the Bible, or not?  ${number} of ${total}`),
    element("h2", "headline", question.statement),
  ];
  if (phase === "ask")
    return [...asking, element("p", "prompt", "Hands up if it is in the Bible!")];
  return [
    ...asking,
    element("p", "verdict", question.inTheBible ? "✅ In the Bible" : "🤔 Not in the Bible"),
    element("p", "narration", question.explanation),
    element("p", "reference", question.reference),
  ];
}

function finaleCard({ finale, notice, starCount }) {
  return [
    element("h1", "headline", finale.title),
    element("p", "narration", finale.narration),
    scriptureQuote(finale.scripture),
    element("p", "room-line", `Together you lit ${starCount} stars.`),
    element("p", "notice", notice),
  ];
}

const CARDS = {
  title: titleCard,
  story: storyCard,
  duel: howToCard,
  quiz: quizCard,
  finale: finaleCard,
};

function clockTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function resultMessage(result) {
  if (result === BOTH) return "You both win a star! ⭐⭐";
  if (result === NONE) return "So close! Press 9 to try again.";
  return `${PLAYER_NAMES[result]} wins a star! ⭐`;
}

export function createViews(root) {
  const frame = root.querySelector("#frame");
  const card = root.querySelector("#card");
  const banner = root.querySelector("#banner");
  const path = root.querySelector("#path");
  const earnedStars = root.querySelector("#earned-stars");
  const clock = root.querySelector("#clock");
  const readout = root.querySelector("#readout");

  function showCard(step, phase, extras) {
    frame.dataset.mode = "card";
    card.dataset.kind = step.kind;
    card.replaceChildren(...CARDS[step.kind]({ ...step, ...extras }, phase));
  }

  function showPlay(bannerText, { coversPlayField }) {
    frame.dataset.mode = "play";
    banner.textContent = bannerText;
    banner.classList.toggle("covers-play-field", coversPlayField);
  }

  function showPath(beats, lit, currentBeatIndex) {
    path.replaceChildren(
      ...beats.map((beat, beatIndex) => {
        const stop = element("li", "stop", beat.place);
        stop.classList.toggle("lit", lit[beatIndex]);
        stop.classList.toggle("current", beatIndex === currentBeatIndex);
        return stop;
      }),
    );
  }

  function showEarnedStars(owners) {
    earnedStars.replaceChildren(
      ...owners.map((player) => {
        const star = element("span", "earned-star", "★");
        star.style.color = PLAYER_COLORS[player];
        return star;
      }),
    );
  }

  function showClock(elapsedSeconds, plannedEndSeconds) {
    clock.textContent = `${clockTime(elapsedSeconds)}  ·  be here by ${clockTime(plannedEndSeconds)}`;
    clock.classList.toggle("late", elapsedSeconds > plannedEndSeconds);
  }

  function toggleInputReadout() {
    readout.hidden = !readout.hidden;
  }

  function showInputReadout(inputs, joyConStatus) {
    if (readout.hidden) return;
    const lines = inputs.map(
      ({ pressed, x, energy }, player) =>
        `${PLAYER_NAMES[player]}  Joy-Con ${joyConStatus[player]}  press ${pressed ? "■" : "□"}  steer ${x.toFixed(2)}  energy ${energy.toFixed(2)}`,
    );
    readout.textContent = [READOUT_HELP, ...lines].join("\n");
  }

  return {
    showCard,
    showPlay,
    showPath,
    showEarnedStars,
    showClock,
    toggleInputReadout,
    showInputReadout,
  };
}
