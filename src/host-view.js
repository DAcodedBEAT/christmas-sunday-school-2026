import {
  endByOutlook,
  keyAction,
  paceVerdict,
  savedTally,
  shiftedClockTime,
  timeLeft,
} from "./host-clock.js";
import { endByVerdict } from "./deadline.js";
import { isOpenFor } from "./host-accordion.js";
import { splitScript } from "./host-notes.js";
import { HOST_CHANNEL, connectHostView } from "./host-link.js";
import { keysLine, setupItems } from "./host-setup.js";

const RESTART_CONFIRM_MILLISECONDS = 5000;
const DOUBLE_CLICK_MILLISECONDS = 700;
const OFFLINE_AFTER_MILLISECONDS = 2500;
const SECONDS_PER_MINUTE = 60;
const CLOCK_TICK_MILLISECONDS = 1000;
const MILLISECONDS_PER_SECOND = 1000;
const TALLY_KEY = "follow-the-story-trivia-tally";
const KEYS_LEGEND =
  "Keys: Space or \u2192 next, \u2190 back, G Gold +1, B Blue +1 (Shift removes one)";
const END_NUDGE_MINUTES = 5;
const PLAYER_NAMES = ["Gold", "Blue"];
const PAST_TIME_WARNING = "Ignored: pick a time at least 2 minutes from now";
const NOT_ALLOWED = "Not allowed: use Cmd+` then - in the game window";
const NINTENDO = 0x057e;
const JOY_CON_FILTERS = [0x2006, 0x2007].map((productId) => ({ vendorId: NINTENDO, productId }));

const byId = (id) => document.getElementById(id);
const remote = connectHostView({
  channel: new BroadcastChannel(HOST_CHANNEL),
  onStatus: show,
  onOtherGame: ({ hiddenOnly }) => {
    otherGameAt = performance.now();
    byId("other-game-text").textContent = hiddenOnly
      ? "Another game window is open but hidden. This host is following the visible one."
      : "Two game windows are showing. Close one, or choose which one this host follows.";
    byId("other-game").hidden = false;
  },
});
let heardAt = 0;
let otherGameAt = -Infinity;
let endByRefused = false;
let restartArmedAt = -Infinity;
let resetArmedAt = -Infinity;

function node(tag, text = "", className = "") {
  const made = document.createElement(tag);
  made.textContent = text;
  made.className = className;
  return made;
}

function button(text, className, command, argument) {
  const made = node("button", text, className);
  made.type = "button";
  made.addEventListener("click", () => remote.send(command, argument));
  return made;
}

function clock(seconds) {
  const whole = Math.max(0, Math.round(seconds));
  return `${Math.floor(whole / SECONDS_PER_MINUTE)}:${String(whole % SECONDS_PER_MINUTE).padStart(2, "0")}`;
}

function clockCard() {
  const { text, low } = timeLeft(
    latest?.secondsLeft ?? null,
    (performance.now() - heardAt) / MILLISECONDS_PER_SECOND,
  );
  const time = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  byId("clock").replaceChildren(node("div", time), node("div", text, low ? "late" : ""));
}

function endByLabel() {
  const label = node("label", "End by ");
  label.htmlFor = "end-by-time";
  return label;
}

function endByNudges(endBy) {
  if (!endBy) return [];
  const nudges = [-END_NUDGE_MINUTES, END_NUDGE_MINUTES].map((minutes) =>
    button(
      `${minutes > 0 ? "+" : "\u2212"}${END_NUDGE_MINUTES} min`,
      "",
      "setEndBy",
      shiftedClockTime(endBy, minutes),
    ),
  );
  return [...nudges, button("No end time", "", "setEndBy", "")];
}

function endByCard({ endBy, dropping }) {
  const row = node("div", "", "row");
  const input = document.createElement("input");
  input.type = "time";
  input.id = "end-by-time";
  input.value = endBy ? endBy.padStart(5, "0") : "";
  const send = () => {
    const verdict = endByVerdict(input.value);
    if (verdict === "set") remote.send("setEndBy", input.value);
    endByRefused = verdict === "refused";
    input.blur();
    if (endByRefused) endByCard({ endBy, dropping });
  };
  input.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.stopPropagation();
    send();
  });
  const set = node("button", "Set");
  set.type = "button";
  set.addEventListener("click", send);
  row.append(endByLabel(), input, set);
  row.append(...endByNudges(endBy));
  if (!endBy) row.append(button("Class ends 9:50", "main", "setEndBy", "09:50"));
  byId("endby").replaceChildren(
    node("h2", "When must we finish?"),
    row,
    node("p", endByRefused ? PAST_TIME_WARNING : "", "late"),
    node("p", endByOutlook(endBy, dropping)),
  );
}

function readingLine({ reading, pace }) {
  if (!reading) return null;
  const line = node(
    "p",
    `Reading: about ${clock(reading.core)} (${clock(reading.all)} with the optional parts). Card plan: ${clock(reading.plannedSeconds)}. `,
  );
  if (reading.skipGrey) {
    line.append(node("span", "Over the plan: skip the optional parts. ", "late"));
  }
  if (paceVerdict(pace).state === "behind") {
    line.append(node("span", "Behind: skip the trivia and the optional parts.", "late"));
  }
  return line;
}

function paceChip({ pace }) {
  const { state, seconds } = paceVerdict(pace);
  const words = state === "on pace" ? state : `${clock(seconds)} ${state}`;
  return node(
    "p",
    `${words} \u00b7 ${clock(pace.elapsedSeconds)} elapsed`,
    `pace ${state.replace(" ", "-")}`,
  );
}

const PHASE_WORDS = {
  telling: "Tell the story",
  shout: "Room shouts the line",
  shouted: "Room shouted",
  howTo: "How to play",
  countdown: "Countdown",
  playing: "Playing",
  stuck: "Stuck: help them",
  result: "Result",
  round: "Round",
  roundOver: "Round over",
  ask: "Ask the question",
  reveal: "Answer shown",
};

function setupCard(status) {
  const warning = byId("keys-warning");
  const { text, late } = keysLine(status.gameHasKeys);
  warning.textContent = text;
  warning.className = late ? "late" : "";
  warning.hidden = !late;
  byId("setup-status").textContent = setupItems(status).join(". ");
  document.querySelectorAll(".music-toggle").forEach((made) => {
    made.textContent = `Music: ${status.musicOn ? "on" : "off"}`;
  });
}

async function connectJoyCon() {
  const note = byId("joycon-note");
  note.textContent = "";
  try {
    await navigator.hid.requestDevice({ filters: JOY_CON_FILTERS });
    remote.send("adoptJoyCons");
  } catch {
    note.textContent = NOT_ALLOWED;
  }
}

byId("setup").addEventListener("click", (event) => {
  const command = event.target.closest?.("button")?.dataset.command;
  if (command) remote.send(command);
});
byId("connect-joycon").addEventListener("click", connectJoyCon);
byId("follow-other").addEventListener("click", () => remote.followOther());

function whereLines(status) {
  const phase = [PHASE_WORDS[status.phase] ?? "Starting", status.screen].filter(Boolean).join(", ");
  return [
    node("p", phase, "phase"),
    node("p", `Next: ${status.nextLabel || "the end"}`, "next-card"),
    ...[readingLine(status)].filter(Boolean),
    node("p", `Stars: Gold ${status.stars[0]}, Blue ${status.stars[1]}`),
  ];
}

function whereCard(status) {
  const facts = node("div", "", "facts");
  if (status.endByNote) facts.append(node("span", status.endByNote));
  const card = byId("where");
  card.replaceChildren(
    paceChip(status),
    node("h1", status.labels[status.stepIndex]),
    ...whereLines(status),
    facts,
  );
  if (status.error) card.append(node("p", `Last error: ${status.error}`, "late"));
}

function restartButton() {
  const sinceArmed = performance.now() - restartArmedAt;
  const armed = sinceArmed < RESTART_CONFIRM_MILLISECONDS;
  const made = node("button", armed ? "Really restart? Press again" : "Restart from the title");
  made.type = "button";
  made.className = armed ? "danger armed" : "danger";
  made.addEventListener("click", () => {
    if (performance.now() - restartArmedAt < DOUBLE_CLICK_MILLISECONDS) return;
    if (armed) remote.send("restart");
    restartArmedAt = armed ? -Infinity : performance.now();
    showControls();
  });
  return made;
}

function controlsCard() {
  const controls = byId("controls");
  const move = node("div", "", "row");
  move.append(
    button("Back", "", "back"),
    button("Next (Space)", "main", "advance"),
    button("Skip card", "", "skip"),
  );
  const award = node("div", "", "row award");
  award.append(
    button("Gold wins", "gold", "awardGold"),
    button("Blue wins", "blue", "awardBlue"),
    button("Both win", "", "awardBoth"),
    button("Replay round", "", "replay"),
  );
  const other = node("div", "", "row");
  other.append(button("Music", "music-toggle", "toggleMusic"), restartButton());
  controls.replaceChildren(move, award, other, node("p", KEYS_LEGEND, "keys"));
}

function readingNode({ reference, text, optional }) {
  const made = node("blockquote", "", optional ? "reading optional" : "reading");
  made.append(
    ...(text ? [node("p", text)] : []),
    node("cite", optional ? `${reference} (skip if short on time)` : reference),
  );
  return made;
}

function questionNode({ forWho, question, answer, reference }) {
  const made = document.createElement("details");
  made.className = "trivia";
  made.append(node("summary", `${forWho}: ${question}`), node("p", `${answer} (${reference})`));
  return made;
}

function sectionNodes({ heading, lines = [], readings = [], questions = [] }) {
  const made = document.createElement("details");
  made.className = "section";
  made.dataset.heading = heading;
  made.append(
    node("summary", heading),
    ...lines.map((line) => node("p", line)),
    ...readings.map(readingNode),
    ...questions.map(questionNode),
  );
  return [made];
}

function openSections(phase) {
  const sections = [...byId("notes").querySelectorAll(":scope > details.section")];
  const headings = sections.map((each) => each.dataset.heading);
  sections.forEach((each) => {
    each.open = isOpenFor(each.dataset.heading, phase, headings);
  });
}

function moreToRead(sections) {
  const made = document.createElement("details");
  made.className = "more";
  made.append(node("summary", "More to read if you have time"), ...sections.flatMap(sectionNodes));
  return made;
}

function onScreenNodes({ notes, onScreenReading }) {
  const reading = onScreenReading ? [readingNode(onScreenReading)] : [];
  if (!notes.length && !reading.length) return [];
  return [
    node("h2", "READ THIS (on the screen)", "read-this"),
    ...notes.map((line) => node("p", line, "read-this")),
    ...reading,
  ];
}

function notesCard(status) {
  const { visible, more } = splitScript(status.script, status.onScreenReading);
  const [first, ...rest] = visible;
  byId("notes").replaceChildren(
    ...(first ? sectionNodes(first) : []),
    ...onScreenNodes(status),
    ...rest.flatMap(sectionNodes),
    ...(more.length ? [moreToRead(more)] : []),
  );
}

function jumpCard({ labels, stepIndex }) {
  const rows = node("div", "", "row");
  labels.forEach((label, index) => {
    rows.append(button(label, index === stepIndex ? "here" : "", "jumpTo", index));
  });
  const made = document.createElement("details");
  made.append(node("summary", `Jump to a card (now: ${labels[stepIndex]})`), rows);
  made.addEventListener("click", (event) => {
    if (event.target.closest?.("button")) made.open = false;
  });
  byId("jump").replaceChildren(made);
  byId("jump").classList.add("jump");
}

function loadTally() {
  try {
    return savedTally(localStorage.getItem(TALLY_KEY), PLAYER_NAMES.length);
  } catch {
    return savedTally(null, PLAYER_NAMES.length);
  }
}

function saveTally() {
  try {
    localStorage.setItem(TALLY_KEY, JSON.stringify(tally));
  } catch {
    return;
  }
}

const tally = loadTally();

function changeTally(team, by) {
  tally[team] = Math.max(0, tally[team] + by);
  saveTally();
  tallyCard();
}

function resetButton() {
  const armed = performance.now() - resetArmedAt < RESTART_CONFIRM_MILLISECONDS;
  const made = node(
    "button",
    armed ? "Really reset? Press again" : "Reset points",
    armed ? "danger armed" : "danger",
  );
  made.type = "button";
  made.addEventListener("click", () => {
    if (armed) {
      tally.fill(0);
      saveTally();
    }
    resetArmedAt = armed ? -Infinity : performance.now();
    tallyCard();
    if (Number.isFinite(resetArmedAt)) setTimeout(tallyCard, RESTART_CONFIRM_MILLISECONDS);
  });
  return made;
}

function tallyCard() {
  const teams = node("div", "", "teams");
  PLAYER_NAMES.forEach((name, team) => {
    const group = node("div", "", "team");
    const minus = node("button", "\u22121");
    minus.type = "button";
    minus.addEventListener("click", () => changeTally(team, -1));
    const plus = node("button", `${name} +1`, name === "Gold" ? "gold" : "blue");
    plus.type = "button";
    plus.addEventListener("click", () => changeTally(team, 1));
    const buttons = node("div", "", "row");
    buttons.append(minus, plus);
    group.append(node("strong", `${name}: ${tally[team]}`, "points"), buttons);
    teams.append(group);
  });
  byId("tally").replaceChildren(node("h2", "Optional trivia points"), teams, resetButton());
}

let latest = null;
let cardShown = -1;
let phaseShown;
let endByShown = "";

function showControls() {
  controlsCard();
  if (Number.isFinite(restartArmedAt)) setTimeout(controlsCard, RESTART_CONFIRM_MILLISECONDS);
}

function showEndBy(status) {
  const key = JSON.stringify([status.endBy, status.dropping]);
  if (key === endByShown || byId("endby").contains(document.activeElement)) return;
  endByShown = key;
  endByCard(status);
}

const STORY_PHASES = [null, "telling", "shout", "shouted", "ask", "reveal"];

function showAwardRow(phase) {
  const award = document.querySelector("#controls .award");
  if (award) award.hidden = STORY_PHASES.includes(phase ?? null);
}

function renderLast() {
  if (!latest) return;
  showAwardRow(latest.phase);
  setupCard(latest);
  whereCard(latest);
  showEndBy(latest);
  if (latest.stepIndex !== cardShown) {
    cardShown = latest.stepIndex;
    notesCard(latest);
    jumpCard(latest);
    phaseShown = undefined;
    window.scrollTo(0, 0);
  }
  if (latest.phase === phaseShown) return;
  phaseShown = latest.phase;
  openSections(latest.phase);
}

function show(status) {
  heardAt = performance.now();
  latest = status;
  byId("offline").hidden = true;
  if (cardShown === -1) {
    controlsCard();
    tallyCard();
  }
  renderLast();
}

setInterval(() => {
  const now = performance.now();
  if (now - heardAt > OFFLINE_AFTER_MILLISECONDS) {
    byId("offline").hidden = false;
    remote.unlock();
  }
  byId("other-game").hidden = now - otherGameAt > OFFLINE_AFTER_MILLISECONDS;
}, 1000);

setInterval(clockCard, CLOCK_TICK_MILLISECONDS);
clockCard();

document.addEventListener("click", (event) => event.target.closest?.("button")?.blur());

function runKeyAction({ command, team, change }) {
  if (command) remote.send(command);
  else changeTally(team, change);
}

document.addEventListener("keydown", (event) => {
  const action = keyAction(event);
  if (!action) return;
  event.preventDefault();
  runKeyAction(action);
});
