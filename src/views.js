import { stepsFor } from "./controls.js";
import { spriteElement } from "./art/raster.js";
import { DIFFICULTY_NAMES, WHOLE_ROOM_WORDS, explainers } from "./explainers.js";
import { trailingSeat } from "./comeback.js";
import { gamesToShow, scoreboardSummary } from "./scoreboard.js";
import { BOTH, NONE } from "./scoring.js";
import { CRASHED, OVERRAN } from "./session.js";
import { PLAYER_COLORS, PLAYER_NAMES } from "./stage.js";
import { calmMotionWanted } from "./motion.js";
import { createStoryMapView } from "./story-map-view.js";

const PLAYER_KEYS = ["A · W · D", "J · I · L"];
const HELD_CONTROLS = {
  motion: { icons: ["joyConGold", "joyConBlue"], words: "Joy-Con" },
  buttons: { icons: ["controllerGold", "controllerBlue"], words: "Controller" },
};
const ROOM_LINE_CUE = "Everyone say";
const SHOUT_PROMPTS = { shout: "Louder!", shouted: "We heard you!" };
const HOST_HINTS = { telling: "Space: cue the room", shout: "Space: move on" };
const MICROPHONE_OFF_NOTICE =
  "Microphone is off. Press P then M and click Allow, or press Space to move on.";
const MICROPHONE_ASK_NOTICE =
  "Chrome will ask to use the microphone for the Everyone say moments. Click Allow.";
const METER_SEGMENTS = 20;
const MOVE_CUE = "Everyone do";
const CHEER_LABEL = "Cheer!";
const BOOST_CAPTION = "Room boost!";
const CHEER_PROMPT = "Everyone else: cheer for your color!";

const TITLE_KICKER = "The Christmas story, to play together";
const EARNED_STAR_SPRITES = ["goldStar", "blueStar"];
const GO_WORDS = "Go!";
const TIE_IN_LABEL = "From the story";
const HOW_TO_LABEL = "How to play";
const EASIER_WORDS = "easier games";
const HARDER_WORDS = "harder games";
const SCOREBOARD_KICKER = "The whole night";
const START_ROUND_WORDS = "Press Space to start the round";
const MEDALLION_FOR_TONE = {
  gold: "medallionGold",
  blue: "medallionBlue",
  both: "medallionShared",
  none: "medallionEmpty",
};
const SEAT_TONES = ["gold", "blue"];
const TONE_FOR_LEADER = { 0: "gold", 1: "blue", [BOTH]: "both", [NONE]: "none" };
const TONE_FOR_RESULT = { 0: "gold", 1: "blue", [BOTH]: "both", [NONE]: "none" };
const VERDICTS = {
  says: { sprite: "check", className: "in-the-bible", words: "In the Bible" },
  silent: { sprite: "question", className: "not-in-the-bible", words: "The Bible doesn't say" },
  differs: {
    sprite: "question",
    className: "not-in-the-bible",
    words: "The Bible says something different",
  },
};
const PROBLEM_MESSAGES = {
  [CRASHED]: "That game hit a problem. Press 0 to skip it or 9 to try again.",
  [OVERRAN]: "Press 0 to skip or 9 to try again.",
};
const ARRIVAL_DELAY_SECONDS = 0.45;
const READ_FROM_BIBLE = "Read this part aloud from the Bible.";
const ALSO_IN_THE_STORY_LABEL = "Also in the story: ";
const ARRIVAL_STAGGER_SECONDS = 0.18;

const READOUT_HELP =
  "motion: - connect, [ hold level, ] tilt right     buttons: press any button on a controller";

function element(tag, className, text = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function readFromBible(reference) {
  const quote = element("blockquote", "scripture", READ_FROM_BIBLE);
  quote.append(element("cite", "reference", `${reference} (NIV)`));
  return quote;
}

function scriptureQuote({ text, reference }) {
  if (!text) return readFromBible(reference);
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

function alsoInTheStory({ text, reference }) {
  const words = element("span", "also-text", text);
  words.append(element("cite", "reference", reference));
  const note = element("p", "also-in-the-story");
  note.append(element("span", "cue", ALSO_IN_THE_STORY_LABEL), words);
  return note;
}

function moveLine(words) {
  if (!words) return [];
  const line = element("p", "room-line", words);
  line.prepend(element("span", "cue", MOVE_CUE));
  return [line];
}

function roomLine(words) {
  const line = element("p", "room-line", `“${words}”`);
  line.prepend(element("span", "cue", ROOM_LINE_CUE));
  return line;
}

function titleCard({ intro, notice, roomListening, endByNote }) {
  return [
    element("p", "place", TITLE_KICKER),
    element("h1", "headline", intro.title),
    element("p", "narration", intro.narration),
    element("p", "prompt call-to-action", "Press Space to begin"),
    ...(endByNote ? [element("p", "host-hint", endByNote)] : []),
    ...(roomListening ? [] : [element("p", "microphone-notice", MICROPHONE_ASK_NOTICE)]),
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

function microphoneNotice(roomListening) {
  return roomListening ? [] : [element("p", "microphone-notice", MICROPHONE_OFF_NOTICE)];
}

function shoutPanel(words, phase, roomListening) {
  return section(`shout ${phase}`, [
    element("span", "cue", ROOM_LINE_CUE),
    element("p", "shout-line", `“${words}”`),
    shoutMeter(),
    element("p", "shout-prompt", SHOUT_PROMPTS[phase]),
    ...microphoneNotice(roomListening),
  ]);
}

function hostHint(phase) {
  return phase in HOST_HINTS ? [element("p", "host-hint", HOST_HINTS[phase])] : [];
}

function storyPages(beat) {
  const narration = [
    element("p", "place", beat.place),
    element("h2", "headline", beat.title),
    element("p", "narration", beat.narration),
  ];
  const reading = [element("p", "place", beat.title), scriptureQuote(beat.scripture)];
  const also = beat.alsoInTheStory
    ? [[element("p", "place", beat.title), alsoInTheStory(beat.alsoInTheStory)]]
    : [];
  const say = [
    element("p", "place", beat.title),
    ...moveLine(beat.moveLine),
    roomLine(beat.roomLine),
  ];
  return [narration, reading, ...also, say];
}

function storyCard({ beat, roomListening, page = 0 }, phase) {
  if (phase in SHOUT_PROMPTS)
    return [shoutPanel(beat.roomLine, phase, roomListening), ...hostHint(phase)];
  const pages = storyPages(beat);
  const last = page >= pages.length - 1;
  return [...pages[Math.min(page, pages.length - 1)], ...(last ? hostHint(phase) : [])];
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

const REMINDER_WORDS = "Let's try again! Here is how to play.";
const RESUME_WORDS = "Press Space to carry on";

const doubleStarWords = (player) => `Double stars for ${PLAYER_NAMES[player]}!`;

function comebackNote({ earlierDuels, beatResults = [] }) {
  if (earlierDuels === undefined) return [];
  const trailing = trailingSeat(beatResults.slice(0, earlierDuels));
  return trailing === NONE ? [] : [element("p", "narration", doubleStarWords(trailing))];
}

function howToPages({ game, explainerId, controlModes, ...rest }, phase) {
  const explainer = explainers[explainerId];
  const stuck = phase === "stuck";
  const title = section("game-title", [
    element("h2", "headline", game.name),
    difficultyRating(explainer),
  ]);
  const intro = [title, ...comebackNote(rest), storyTieIn(explainer)];
  const play = [
    ...(stuck ? [element("p", "narration", REMINDER_WORDS)] : []),
    numberedSteps(stepsFor(explainer, controlModes)),
    section("ready", [
      controlsHint(controlModes),
      ...(stuck ? [] : [element("p", "host-hint", CHEER_PROMPT)]),
      element(
        "p",
        "prompt call-to-action",
        stuck ? RESUME_WORDS : "Press Space when both players are ready",
      ),
    ]),
  ];
  return stuck ? [play] : [intro, play];
}

function howToCard(step, phase) {
  const pages = howToPages(step, phase);
  return pages[Math.min(step.page ?? 0, pages.length - 1)];
}

function wholeRoomNote() {
  const note = element("p", "difficulty");
  note.append(element("span", "difficulty-name", WHOLE_ROOM_WORDS));
  return note;
}

function bonusCard({ beat, page = 0 }) {
  const explainer = explainers[beat.bonus.id];
  const intro = [
    section("game-title", [element("h2", "headline", beat.bonus.name), wholeRoomNote()]),
    storyTieIn(explainer),
  ];
  const play = [
    numberedSteps(explainer.steps),
    section("ready", [element("p", "prompt call-to-action", START_ROUND_WORDS)]),
  ];
  return page > 0 ? play : intro;
}

function verdictKind({ inTheBible, differs }) {
  if (inTheBible) return "says";
  return differs ? "differs" : "silent";
}

function verdict(question) {
  const { sprite, className, words } = VERDICTS[verdictKind(question)];
  const badge = element("p", `verdict ${className}`);
  badge.append(spriteElement(sprite, "verdict-icon"), element("span", "", words));
  return badge;
}

function quizCard({ question, number, total }, phase) {
  const place = element("p", "place", `In the Bible, or not?  ${number} of ${total}`);
  const statement = (className) => element("h2", className, question.statement);
  if (phase === "ask")
    return [
      place,
      statement("headline"),
      element("p", "prompt", "Hands up if it is in the Bible!"),
    ];
  return [
    place,
    statement("headline answered"),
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

function scoreboardGame(game, tone, order) {
  const entry = element("li", `scoreboard-game ${tone}`);
  entry.style.setProperty("--order", order);
  entry.append(
    spriteElement(MEDALLION_FOR_TONE[tone], "scoreboard-medallion"),
    element("span", "scoreboard-game-name", game.name),
  );
  return entry;
}

function seatTotalsLine(seatTotals) {
  const line = element("p", "scoreboard-totals");
  seatTotals.forEach((words, seat) => {
    if (seat > 0) line.append(", ");
    line.append(element("span", SEAT_TONES[seat], words));
  });
  return line;
}

function scoreboardCard({ games, optionalGames, beatResults }) {
  const shown = gamesToShow(games, optionalGames, beatResults);
  const { tones, seatTotals, leader, crowning, together } = scoreboardSummary(
    shown.map(({ result }) => result),
  );
  const medallions = element("ol", "scoreboard-games");
  medallions.style.setProperty("--games", shown.length);
  medallions.append(...shown.map(({ game }, order) => scoreboardGame(game, tones[order], order)));
  return [
    element("p", "place", SCOREBOARD_KICKER),
    element("h1", `headline ${TONE_FOR_LEADER[leader]}`, crowning),
    medallions,
    seatTotalsLine(seatTotals),
    element("p", "room-line", together),
  ];
}

const CARDS = {
  title: titleCard,
  story: storyCard,
  duel: howToCard,
  bonus: bonusCard,
  quiz: quizCard,
  scoreboard: scoreboardCard,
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

const NO_BANNER = () => null;

const BANNER_FOR_PHASE = {
  round: NO_BANNER,
  roundOver: NO_BANNER,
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
  const cheerBar = root.querySelector("#cheer");
  const path = root.querySelector("#path");
  const showMap = createStoryMapView(root.querySelector("#story-map"), {
    calmMotion: calmMotionWanted(),
  });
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

  function cheerParts() {
    if (cheerBar.children.length === 0) {
      cheerBar.append(
        element("span", "cheer-label", CHEER_LABEL),
        shoutMeter(),
        element("span", "cheer-count"),
        element("span", "cheer-boost"),
      );
    }
    return cheerBar.children;
  }

  function showCheer({ phase, step, cheer, boost }) {
    const wanted = phase === "playing" && step.kind === "duel";
    cheerBar.hidden = !wanted;
    if (!wanted) return;
    const [, meter, count, boostCaption] = cheerParts();
    const segments = [cheer.filled, cheer.loudness].map((share) =>
      Math.floor(share * METER_SEGMENTS),
    );
    meter.style.setProperty("--filled", segments[0] / METER_SEGMENTS);
    meter.style.setProperty("--loudness", segments[1] / METER_SEGMENTS);
    count.textContent = cheer.count > 0 ? `x${cheer.count}` : "";
    boostCaption.textContent = boost ? BOOST_CAPTION : "";
  }

  function showShoutWait(waitedLong) {
    card.classList.toggle("waited-long", waitedLong);
  }

  function showPlay(now) {
    frame.dataset.mode = "play";
    shownStep = null;
    const shown = BANNER_FOR_PHASE[now.phase](now);
    if (!shown) return clearBanner();
    const { kind, text, tone = "" } = shown;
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
    showMap(beats, currentBeatIndex);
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
    showCheer,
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
