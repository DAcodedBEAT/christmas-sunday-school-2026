import { stepsFor } from "./controls.js";
import { spriteElement } from "./art/raster.js";
import { DIFFICULTY_NAMES, explainers } from "./explainers.js";
import { BOTH, NONE } from "./scoring.js";
import { CRASHED, OVERRAN } from "./session.js";
import { PLAYER_COLORS, PLAYER_NAMES } from "./stage.js";

const PLAYER_KEYS = ["A · W · D", "J · I · L"];
const HELD_CONTROLS = {
  motion: { icons: ["joyConGold", "joyConBlue"], words: "Joy-Con" },
  buttons: { icons: ["controllerGold", "controllerBlue"], words: "Controller" },
};
const ROOM_LINE_CUE = "Everyone say";
const SHOUT_PROMPTS = { shout: "Louder!", shouted: "We heard you!" };
const HOST_HINTS = { telling: "Space: cue the room", shout: "Space: move on" };
const METER_SEGMENTS = 20;

const TITLE_KICKER = "The Christmas story, to play together";
const EARNED_STAR_SPRITES = ["goldStar", "blueStar"];
const GO_WORDS = "Go!";
const TIE_IN_LABEL = "From the story";
const HOW_TO_LABEL = "How to play";
const EASIER_WORDS = "easier games";
const HARDER_WORDS = "harder games";
const TONE_FOR_RESULT = { 0: "gold", 1: "blue", [BOTH]: "both", [NONE]: "none" };
const VERDICTS = {
  true: { sprite: "check", className: "in-the-bible", words: "In the Bible" },
  false: { sprite: "question", className: "not-in-the-bible", words: "Not in the Bible" },
};
const PROBLEM_MESSAGES = {
  [CRASHED]: "That game hit a problem. Press 0 to skip it or 9 to try again.",
  [OVERRAN]: "Press 0 to skip or 9 to try again.",
};
const ARRIVAL_DELAY_SECONDS = 0.45;
const ARRIVAL_STAGGER_SECONDS = 0.18;

const READOUT_HELP =
  "motion: - connect, [ hold level, ] tilt right     buttons: press any button on a controller";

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

function heldControl(mode, player) {
  if (mode === "keys") return [element("span", "", PLAYER_KEYS[player])];
  const { icons, words } = HELD_CONTROLS[mode];
  return [spriteElement(icons[player], "control-icon"), element("span", "", words)];
}

function playerControl(mode, player) {
  const chip = element("span", "player-control");
  chip.style.color = PLAYER_COLORS[player];
  chip.append(element("span", "", PLAYER_NAMES[player]), ...heldControl(mode, player));
  return chip;
}

function controlsHint(controlModes) {
  const hint = element("p", "controls");
  hint.append(...controlModes.map(playerControl));
  return hint;
}

function roomLine(words) {
  const line = element("p", "room-line", `“${words}”`);
  line.prepend(element("span", "cue", ROOM_LINE_CUE));
  return line;
}

function titleCard({ intro, notice }) {
  return [
    element("p", "place", TITLE_KICKER),
    element("h1", "headline", intro.title),
    element("p", "narration", intro.narration),
    element("p", "prompt call-to-action", "Press Space to begin"),
    element("p", "notice", notice),
  ];
}

function section(className, children) {
  const block = element("section", className);
  block.append(...children);
  return block;
}

function shoutMeter() {
  const meter = element("div", "shout-meter");
  meter.append(element("span", "shout-loudness"), element("span", "shout-filled"));
  return meter;
}

function shoutPanel(words, phase) {
  return section(`shout ${phase}`, [
    element("span", "cue", ROOM_LINE_CUE),
    element("p", "shout-line", `“${words}”`),
    shoutMeter(),
    element("p", "shout-prompt", SHOUT_PROMPTS[phase]),
  ]);
}

function hostHint(phase, roomListening) {
  return roomListening && phase in HOST_HINTS ? [element("p", "host-hint", HOST_HINTS[phase])] : [];
}

function storyCard({ beat, roomListening }, phase) {
  if (phase in SHOUT_PROMPTS)
    return [shoutPanel(beat.roomLine, phase), ...hostHint(phase, roomListening)];
  return [
    element("p", "place", beat.place),
    element("h2", "headline", beat.title),
    element("p", "narration", beat.narration),
    scriptureQuote(beat.scripture),
    roomLine(beat.roomLine),
    ...hostHint(phase, roomListening),
  ];
}

function storyTieIn({ fromTheStory, reference, whyThisGame }) {
  return section("tie-in", [
    element("p", "place", TIE_IN_LABEL),
    element("p", "tie-in-story", fromTheStory),
    element("p", "reference", reference),
    element("p", "bridge", whyThisGame),
  ]);
}

function numberedSteps(steps) {
  const list = element("ol", "steps");
  list.append(...steps.map((step) => element("li", "step", step)));
  return section("how-to", [element("p", "place", HOW_TO_LABEL), list]);
}

const HARDEST_DIFFICULTY = 3;

function difficultyRating({ difficulty, bestFor }) {
  const pips = "●".repeat(difficulty) + "○".repeat(HARDEST_DIFFICULTY - difficulty);
  const rating = element("p", "difficulty");
  rating.append(
    element("span", "difficulty-name", `${DIFFICULTY_NAMES[difficulty]} ${pips}`),
    element("span", "difficulty-best-for", `Best for ${bestFor}`),
  );
  return rating;
}

function howToCard({ beat, controlModes }) {
  const explainer = explainers[beat.id];
  return [
    section("game-title", [element("h2", "headline", beat.game.name), difficultyRating(explainer)]),
    section("explainer", [storyTieIn(explainer), numberedSteps(stepsFor(explainer, controlModes))]),
    section("ready", [
      controlsHint(controlModes),
      element("p", "prompt call-to-action", "Press Space when both players are ready"),
    ]),
  ];
}

function verdict({ inTheBible }) {
  const { sprite, className, words } = VERDICTS[inTheBible];
  const badge = element("p", `verdict ${className}`);
  badge.append(spriteElement(sprite, "verdict-icon"), element("span", "", words));
  return badge;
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
    verdict(question),
    element("p", "narration", question.explanation),
    element("p", "reference", question.reference),
  ];
}

function finaleCard({ finale, notice, starCount }) {
  const stars = starCount === 1 ? "star" : "stars";
  return [
    element("h1", "headline", finale.title),
    element("p", "narration", finale.narration),
    scriptureQuote(finale.scripture),
    element("p", "room-line", `Together you lit ${starCount} ${stars}.`),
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

function difficultyWords(level) {
  if (level === 0) return "";
  return level < 0 ? ` · ${EASIER_WORDS}` : ` · ${HARDER_WORDS}`;
}

function resultMessage(result) {
  if (result === BOTH) return "You both win a star!";
  if (result === NONE) return "So close! Press 9 to try again.";
  return `${PLAYER_NAMES[result]} wins a star!`;
}

const BANNER_FOR_PHASE = {
  countdown: ({ countdownShown }) => ({ kind: "countdown", text: String(countdownShown) }),
  playing: () => ({ kind: "go", text: GO_WORDS }),
  result: ({ result, problem }) => ({
    kind: "result",
    text: PROBLEM_MESSAGES[problem] ?? resultMessage(result),
    tone: TONE_FOR_RESULT[result],
  }),
};

function earnedStar(player, arrivalOrder) {
  const star = spriteElement(EARNED_STAR_SPRITES[player], "earned-star");
  if (arrivalOrder >= 0) {
    star.classList.add("arriving");
    const delay = ARRIVAL_DELAY_SECONDS + arrivalOrder * ARRIVAL_STAGGER_SECONDS;
    star.style.animationDelay = `${delay}s`;
  }
  return star;
}

function pathStop(beat) {
  const stop = element("li", "stop");
  stop.append(
    spriteElement("medallionEmpty", "medallion unlit-art"),
    spriteElement("medallion", "medallion lit-art"),
    element("span", "stop-name", beat.place),
  );
  return stop;
}

export function createViews(root) {
  const frame = root.querySelector("#frame");
  const card = root.querySelector("#card");
  const banner = root.querySelector("#banner");
  const path = root.querySelector("#path");
  const earnedStars = root.querySelector("#earned-stars");
  const clock = root.querySelector("#clock");
  const readout = root.querySelector("#readout");

  let shownOwners = [];
  let shownStep = null;
  let shownPhase = null;
  let shoutMeterShown = null;

  function clearBanner() {
    banner.dataset.kind = "";
    banner.replaceChildren();
  }

  function sameCardAsShown(step, phase) {
    return step === shownStep && (phase === shownPhase || step.kind === "story");
  }

  function showCard(step, phase, extras) {
    frame.dataset.mode = "card";
    frame.dataset.card = step.kind;
    card.dataset.kind = step.kind;
    card.classList.toggle("settled", sameCardAsShown(step, phase));
    card.replaceChildren(...CARDS[step.kind]({ ...step, ...extras }, phase));
    shoutMeterShown = card.querySelector(".shout-meter");
    shownStep = step;
    shownPhase = phase;
    clearBanner();
  }

  function showRoomVolume({ filled, loudness }) {
    if (!shoutMeterShown) return;
    const segments = [filled, loudness].map((share) => Math.floor(share * METER_SEGMENTS));
    if (shoutMeterShown.dataset.segments === segments.join()) return;
    shoutMeterShown.dataset.segments = segments.join();
    shoutMeterShown.style.setProperty("--filled", segments[0] / METER_SEGMENTS);
    shoutMeterShown.style.setProperty("--loudness", segments[1] / METER_SEGMENTS);
  }

  function showShoutWait(waitedLong) {
    card.classList.toggle("waited-long", waitedLong);
  }

  function showPlay(now) {
    const { kind, text, tone = "" } = BANNER_FOR_PHASE[now.phase](now);
    frame.dataset.mode = "play";
    shownStep = null;
    if (banner.dataset.kind === kind && banner.textContent === text) return;
    banner.dataset.kind = kind;
    banner.dataset.tone = tone;
    banner.replaceChildren(element("span", "banner-text", text));
  }

  function showPath(beats, lit, currentBeatIndex) {
    if (path.children.length === 0) {
      path.replaceChildren(...beats.map(pathStop));
    }
    [...path.children].forEach((stop, beatIndex) => {
      stop.classList.toggle("lit", lit[beatIndex]);
      stop.classList.toggle("current", beatIndex === currentBeatIndex);
    });
  }

  function showEarnedStars(owners) {
    if (owners.join() === shownOwners.join()) return;
    const firstArrival = owners.length > shownOwners.length ? shownOwners.length : owners.length;
    earnedStars.replaceChildren(
      ...owners.map((player, index) => earnedStar(player, index - firstArrival)),
    );
    shownOwners = owners;
  }

  function showClock(elapsedSeconds, plannedEndSeconds, difficulty) {
    const pace = `${clockTime(elapsedSeconds)} · be here by ${clockTime(plannedEndSeconds)}`;
    const reading = `${pace}${difficultyWords(difficulty)}`;
    if (clock.textContent !== reading) clock.textContent = reading;
    clock.classList.toggle("late", elapsedSeconds > plannedEndSeconds);
  }

  function clearClock() {
    clock.textContent = "";
    clock.classList.remove("late");
  }

  function toggleInputReadout() {
    readout.hidden = !readout.hidden;
  }

  function roomReadout({ level, saidTheLine, microphoneOn, speechAvailable }) {
    const flag = (on) => (on ? "yes" : "no");
    return `Room  level ${level.toFixed(2)}  microphone ${flag(microphoneOn)}  speech ${flag(speechAvailable)}  line heard ${flag(saidTheLine)}`;
  }

  function showInputReadout(inputs, controllers, heard) {
    if (readout.hidden) return;
    const lines = inputs.map(
      ({ pressed, x, energy }, player) =>
        `${PLAYER_NAMES[player]}  motion ${controllers.joyCons[player]}  buttons ${controllers.gamepads[player]}  press ${pressed ? "■" : "□"}  steer ${x.toFixed(2)}  energy ${energy.toFixed(2)}`,
    );
    readout.textContent = [READOUT_HELP, ...lines, roomReadout(heard)].join("\n");
  }

  return {
    showCard,
    showRoomVolume,
    showShoutWait,
    showPlay,
    showPath,
    showEarnedStars,
    showClock,
    clearClock,
    toggleInputReadout,
    readoutShown: () => !readout.hidden,
    showInputReadout,
  };
}
