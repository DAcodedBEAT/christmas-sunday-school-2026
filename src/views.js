import { stepsFor } from "./controls.js";
import { spriteElement } from "./art/raster.js";
import { DIFFICULTY_NAMES, WHOLE_ROOM_WORDS, explainers } from "./explainers.js";
import { trailingSeat } from "./comeback.js";
import { crowningDelaySeconds, gamesToShow, scoreboardSummary } from "./scoreboard.js";
import { BOTH, NONE } from "./scoring.js";
import { CRASHED, OVERRAN } from "./session.js";
import { PLAYER_COLORS, PLAYER_NAMES } from "./stage.js";
import { calmMotionWanted } from "./motion.js";
import { createStoryMapView } from "./story-map-view.js";

const PLAYER_KEYS = [
  ["A", "W", "D"],
  ["J", "I", "L"],
];
const RAISED_HAND = "raisedHand";
const LOUDNESS_PROPERTY = "--loudness";
const MOOD_PROPERTY = "--mood";
const HELD_CONTROLS = {
  motion: { icons: ["joyConGold", "joyConBlue"], words: "Joy-Con" },
  buttons: { icons: ["controllerGold", "controllerBlue"], words: "Controller" },
};
const ROOM_LINE_CUE = "Everyone say";
const SHOUT_PROMPTS = { shout: "All together!", shouted: "We heard you!" };
const HOST_HINTS = { telling: "Space: cue the room", shout: "Space: move on" };
const MICROPHONE_OFF_NOTICE =
  "Microphone is off. Press P then M and click Allow, or press Space to move on.";
const MICROPHONE_ASK_NOTICE =
  "Chrome will ask to use the microphone for the Everyone say moments. Click Allow.";
const METER_SEGMENTS = 20;
const MOVE_CUE = "Everyone do";
const CHEER_LABEL = "Cheer!";
const BOOST_CAPTION = "Room boost!";
const CHEER_PROMPT = "Everyone else: cheer them on!";
const QUIET_GAMES = ["still", "cradle", "watch"];

const TITLE_KICKER = "The Christmas story, to play together";
const EARNED_STAR_SPRITES = ["goldStar", "blueStar"];
const GO_WORDS = "Go!";
const TIE_IN_LABEL = "From the story";
const HOW_TO_LABEL = "How to play";
const EASIER_WORDS = "easier games";
const HARDER_WORDS = "harder games";
const SCOREBOARD_KICKER = "The whole story";
const START_ROUND_WORDS = "Press Space to start the round";
const MEDALLION_FOR_TONE = {
  gold: "medallionGold",
  blue: "medallionBlue",
  both: "medallionShared",
  none: "medallionEmpty",
};
const RIBBON_STARS = {
  gold: ["goldStar", "goldStar"],
  blue: ["blueStar", "blueStar"],
  both: ["goldStar", "blueStar"],
};
const SEAT_TONES = ["gold", "blue"];
const TONE_FOR_LEADER = {
  0: "gold",
  1: "blue",
  [BOTH]: "both",
  [NONE]: "none",
};
const TONE_FOR_RESULT = {
  0: "gold",
  1: "blue",
  [BOTH]: "both",
  [NONE]: "none",
};
const VERDICTS = {
  says: { sprite: "check", className: "in-the-bible", words: "In the Bible" },
  silent: {
    sprite: "question",
    className: "not-in-the-bible",
    words: "The Bible doesn't say",
  },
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

function scriptureQuote({ text, reference }) {
  const quote = element("blockquote", text.length > 260 ? "scripture long" : "scripture", text);
  quote.append(element("cite", "reference", `${reference} (NIV)`));
  return quote;
}

function keycaps(player) {
  const caps = element("span", "keycaps");
  caps.append(...PLAYER_KEYS[player].map((letter) => element("span", "keycap", letter)));
  return caps;
}

function heldControl(mode, player) {
  if (mode === "keys") return [keycaps(player)];
  const { icons, words } = HELD_CONTROLS[mode];
  return [spriteElement(icons[player], "control-icon"), element("span", "", words)];
}

function playerControl(mode, player) {
  const chip = element("span", "player-control");
  chip.style.color = PLAYER_COLORS[player];
  chip.style.setProperty("--player", PLAYER_COLORS[player]);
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

function lettersOf(title) {
  let order = 0;
  const words = title.split(" ").map((word) => {
    const nowrap = element("span", "title-word");
    nowrap.append(
      ...[...word].map((letter) => {
        const drop = element("span", "letter", letter);
        drop.style.setProperty("--i", order);
        order += 1;
        return drop;
      }),
    );
    return nowrap;
  });
  const headline = element("h1", "headline");
  headline.ariaLabel = title;
  words.forEach((word, index) => headline.append(...(index > 0 ? [" "] : []), word));
  return headline;
}

function titleCard({ intro, notice, roomListening }) {
  return [
    element("p", "place", TITLE_KICKER),
    lettersOf(intro.title),
    element("p", "narration", intro.narration),
    element("p", "prompt call-to-action", "Press Space to begin"),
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

function shoutWaves() {
  const waves = element("span", "shout-waves");
  waves.append(element("span", "wave"), element("span", "wave"), element("span", "wave"));
  return waves;
}

function microphoneNotice(roomListening) {
  return roomListening ? [] : [element("p", "microphone-notice", MICROPHONE_OFF_NOTICE)];
}

function shoutPanel({ roomLine: words, moveLine: movement }, phase, roomListening) {
  return section(`shout ${phase}`, [
    ...moveLine(movement),
    element("span", "cue", ROOM_LINE_CUE),
    section("shout-row", [element("p", "shout-line", `“${words}”`), shoutWaves()]),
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
  return [narration, reading, ...also];
}

function storyCard({ beat, roomListening, page = 0 }, phase) {
  if (phase in SHOUT_PROMPTS) return [shoutPanel(beat, phase, roomListening), ...hostHint(phase)];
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

function introWithHero({ sprite }, children) {
  return section("how-to-intro", [
    spriteElement(sprite, "hero-sprite"),
    section("how-to-intro-text", children),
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
  const intro = [introWithHero(explainer, [title, ...comebackNote(rest), storyTieIn(explainer)])];
  const play = [
    ...(stuck ? [element("p", "narration", REMINDER_WORDS)] : []),
    numberedSteps(stepsFor(explainer, controlModes)),
    section("ready", [
      controlsHint(controlModes),
      ...(stuck || QUIET_GAMES.includes(game.type)
        ? []
        : [element("p", "host-hint", CHEER_PROMPT)]),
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
    introWithHero(explainer, [
      section("game-title", [element("h2", "headline", beat.bonus.name), wholeRoomNote()]),
      storyTieIn(explainer),
    ]),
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

function handsUpPrompt() {
  const prompt = element(
    "p",
    "prompt hands-up",
    "Hands up if it's in the Bible, arms crossed if not!",
  );
  prompt.prepend(spriteElement(RAISED_HAND, "hand-icon"));
  return prompt;
}

function quizCard({ question, number, total }, phase) {
  const place = element("p", "place", `In the Bible, or not?  ${number} of ${total}`);
  const statement = (className) => element("h2", className, question.statement);
  if (phase === "ask") return [place, statement("headline"), handsUpPrompt()];
  return [
    place,
    statement("headline answered"),
    verdict(question),
    element("p", "narration", question.explanation),
    element("p", "reference", question.reference),
  ];
}

function finaleCard({ finale, notice }) {
  return [
    element("h1", "headline", finale.title),
    element("p", "narration", finale.narration),
    scriptureQuote(finale.scripture),
    element("p", "room-line", finale.roomLine),
    element("p", "notice", notice),
  ];
}

function scoreboardMedallion(tone) {
  return tone === "none"
    ? element("span", "scoreboard-ring")
    : spriteElement(MEDALLION_FOR_TONE[tone], "scoreboard-medallion");
}

function scoreboardGame(game, tone, order) {
  const entry = element("li", `scoreboard-game ${tone}`);
  entry.style.setProperty("--order", order);
  entry.append(scoreboardMedallion(tone), element("span", "scoreboard-game-name", game.name));
  return entry;
}

function seatTotalsLine(stars) {
  const line = element("p", "scoreboard-totals scoreboard-reveal");
  stars.forEach((count, seat) => {
    const total = element("span", `seat-total ${SEAT_TONES[seat]}`);
    total.append(
      element("span", "seat-name", PLAYER_NAMES[seat]),
      spriteElement(EARNED_STAR_SPRITES[seat], "seat-star"),
      element("span", "seat-count", String(count)),
    );
    line.append(total);
  });
  return line;
}

function tugBar(stars) {
  if (stars[0] + stars[1] === 0) return [];
  const bar = element("div", "scoreboard-tug scoreboard-reveal");
  bar.append(
    ...stars.map((count, seat) => {
      const side = element("span", SEAT_TONES[seat]);
      side.style.flexGrow = count;
      return side;
    }),
  );
  return [bar];
}

function scoreboardCard({ games, optionalGames, beatResults }) {
  const shown = gamesToShow(games, optionalGames, beatResults);
  const { tones, stars, leader, crowning, together } = scoreboardSummary(
    shown.map(({ result }) => result),
  );
  const medallions = element("ol", "scoreboard-games");
  medallions.style.setProperty("--games", shown.length);
  medallions.append(...shown.map(({ game }, order) => scoreboardGame(game, tones[order], order)));
  const crown = element("h1", `headline scoreboard-reveal ${TONE_FOR_LEADER[leader]}`, crowning);
  const afterTheLastMedallion = `${crowningDelaySeconds(shown.length)}s`;
  const revealed = [
    ...tugBar(stars),
    seatTotalsLine(stars),
    element("p", "room-line scoreboard-reveal", together),
  ];
  crown.style.setProperty("--crown-delay", afterTheLastMedallion);
  revealed.forEach((node) => node.style.setProperty("--crown-delay", afterTheLastMedallion));
  return [element("p", "place", SCOREBOARD_KICKER), crown, medallions, ...revealed];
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

function resultMessage(result, cooperative) {
  if (result === BOTH) return "You both win a star!";
  if (result === NONE) {
    return cooperative
      ? "God kept them safe! Want another go? Press 9."
      : "So close! Press 9 to try again.";
  }
  return `${PLAYER_NAMES[result]} wins a star!`;
}

const NO_BANNER = () => null;

const BANNER_FOR_PHASE = {
  round: NO_BANNER,
  roundOver: NO_BANNER,
  countdown: ({ countdownShown }) => ({
    kind: "countdown",
    text: String(countdownShown),
    tone: countdownShown % 2 ? "gold" : "blue",
  }),
  playing: () => ({ kind: "go", text: GO_WORDS }),
  result: ({ result, problem, step }) => ({
    kind: "result",
    text: PROBLEM_MESSAGES[problem] ?? resultMessage(result, step.game?.cooperative),
    tone: TONE_FOR_RESULT[result],
  }),
};

function bannerText(text, tone) {
  const stars = RIBBON_STARS[tone];
  const ribbon = element("span", "banner-text", stars ? "" : text);
  if (!stars) return ribbon;
  const [left, right] = stars.map((id) => spriteElement(id, "ribbon-star"));
  ribbon.append(left, element("span", "ribbon-words", text), right);
  return ribbon;
}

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
  const icon = spriteElement(beat.icon, "medallion beat-icon lit-art");
  icon.style.setProperty("--h", icon.height);
  stop.style.setProperty(MOOD_PROPERTY, beat.mood);
  stop.append(
    spriteElement("medallionEmpty", "medallion unlit-art"),
    icon,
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
  let shoutPanelShown = null;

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
    shoutPanelShown = card.querySelector(".shout");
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
    shoutMeterShown.style.setProperty(LOUDNESS_PROPERTY, segments[1] / METER_SEGMENTS);
    shoutPanelShown?.style.setProperty(LOUDNESS_PROPERTY, segments[1] / METER_SEGMENTS);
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
    banner.replaceChildren(bannerText(text, kind === "result" ? tone : ""));
  }

  function showPath(beats, lit, currentBeatIndex) {
    if (path.children.length === 0) {
      path.replaceChildren(...beats.map(pathStop));
    }
    [...path.children].forEach((stop, beatIndex) => {
      stop.classList.toggle("lit", lit[beatIndex]);
      stop.classList.toggle("current", beatIndex === currentBeatIndex);
    });
    const mood = beats[currentBeatIndex]?.mood;
    if (mood) frame.style.setProperty(MOOD_PROPERTY, mood);
    else frame.style.removeProperty(MOOD_PROPERTY);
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
