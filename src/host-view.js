import { HOST_CHANNEL, connectHostView } from "./host-link.js";

const RESTART_CONFIRM_MILLISECONDS = 5000;
const OFFLINE_AFTER_MILLISECONDS = 2500;
const SECONDS_PER_MINUTE = 60;
const LATE_BY_SECONDS = 60;
const PLAYER_NAMES = ["Gold", "Blue"];
const ROOM_WORDS = { true: "Microphone on", false: "Microphone off" };

const byId = (id) => document.getElementById(id);
const remote = connectHostView({
  channel: new BroadcastChannel(HOST_CHANNEL),
  onStatus: show,
});
let heardAt = 0;
let restartArmedAt = 0;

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

function paceFacts({ pace, level, endByNote }) {
  const behind = pace.elapsedSeconds - pace.plannedSeconds;
  const words =
    Math.abs(behind) < LATE_BY_SECONDS
      ? "on pace"
      : `${clock(Math.abs(behind))} ${behind > 0 ? "behind" : "ahead"}`;
  const facts = [`Time ${clock(pace.elapsedSeconds)}`, words, `Difficulty level ${level}`];
  return endByNote ? [...facts, endByNote] : facts;
}

function inputFacts({ controllers, microphone }) {
  const pad = (state, index) => `${PLAYER_NAMES[index]} ${state}`;
  return [
    `Joy-Con: ${controllers.joyCons.map(pad).join(", ")}`,
    `Buttons: ${controllers.gamepads.map(pad).join(", ")}`,
    ROOM_WORDS[microphone],
  ];
}

function whereCard(status) {
  const card = byId("where");
  const heading = node("h1", status.labels[status.stepIndex]);
  const phase = node(
    "p",
    `Now: ${status.phase ?? "starting"}. Next: ${status.nextLabel || "the end"}`,
  );
  const stars = node("p", `Stars: Gold ${status.stars[0]}, Blue ${status.stars[1]}`);
  const facts = node("div", "", "facts");
  [...paceFacts(status), ...inputFacts(status)].forEach((fact) => facts.append(node("span", fact)));
  card.replaceChildren(heading, phase, stars, facts);
  if (status.error) card.append(node("p", `Last error: ${status.error}`, "late"));
}

function restartButton() {
  const armed = performance.now() - restartArmedAt < RESTART_CONFIRM_MILLISECONDS;
  const made = node("button", armed ? "Really restart? Press again" : "Restart from the title");
  made.type = "button";
  made.className = armed ? "danger armed" : "danger";
  made.addEventListener("click", () => {
    if (armed) remote.send("restart");
    restartArmedAt = armed ? 0 : performance.now();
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
  const award = node("div", "", "row");
  award.append(
    button("Gold wins", "gold", "awardGold"),
    button("Blue wins", "blue", "awardBlue"),
    button("Both win", "", "awardBoth"),
    button("Replay round", "", "replay"),
  );
  const other = node("div", "", "row");
  other.append(button("Music on/off", "", "toggleMusic"), restartButton());
  controls.replaceChildren(move, award, other);
}

function readingNode({ reference, text, optional }) {
  const made = node("blockquote", "", optional ? "reading optional" : "reading");
  made.append(
    node("p", text),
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
  return [
    node("h2", heading),
    ...lines.map((line) => node("p", line)),
    ...readings.map(readingNode),
    ...questions.map(questionNode),
  ];
}

function notesCard({ notes, script }) {
  const onScreen = notes.length
    ? [node("h2", "On the screen"), ...notes.map((line) => node("p", line))]
    : [];
  byId("notes").replaceChildren(...onScreen, ...script.flatMap(sectionNodes));
}

function jumpCard({ labels, stepIndex }) {
  const rows = node("div", "", "row");
  labels.forEach((label, index) => {
    rows.append(button(label, index === stepIndex ? "here" : "", "jumpTo", index));
  });
  byId("jump").replaceChildren(node("h2", "Jump to a card"), rows);
  byId("jump").classList.add("jump");
}

const tally = [0, 0];

function tallyCard() {
  const row = node("div", "", "row");
  PLAYER_NAMES.forEach((name, team) => {
    const bump = (by) => () => {
      tally[team] = Math.max(0, tally[team] + by);
      tallyCard();
    };
    const minus = node("button", "−1");
    minus.type = "button";
    minus.addEventListener("click", bump(-1));
    const plus = node("button", `${name} +1`, name === "Gold" ? "gold" : "blue");
    plus.type = "button";
    plus.addEventListener("click", bump(1));
    row.append(node("strong", `${name}: ${tally[team]}`, "points"), minus, plus);
  });
  byId("tally").replaceChildren(node("h2", "Optional trivia points"), row);
}

let latest = null;
let cardShown = -1;

function showControls() {
  controlsCard();
  if (restartArmedAt) setTimeout(controlsCard, RESTART_CONFIRM_MILLISECONDS);
}

function renderLast() {
  if (!latest) return;
  whereCard(latest);
  if (latest.stepIndex === cardShown) return;
  cardShown = latest.stepIndex;
  notesCard(latest);
  jumpCard(latest);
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
  if (performance.now() - heardAt > OFFLINE_AFTER_MILLISECONDS) byId("offline").hidden = false;
}, 1000);
