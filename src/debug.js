import { clamp } from "./scoring.js";

export const RESTART_CONFIRM_SECONDS = 5;
const MILLISECONDS_PER_SECOND = 1000;
const FPS_SMOOTHING = 0.1;
const PLAYER_NAMES = ["Gold", "Blue"];

export const DIFFICULTY_CHOICES = [
  { name: "Auto", level: null },
  { name: "Much easier", level: -2 },
  { name: "Easier", level: -1 },
  { name: "Standard", level: 0 },
  { name: "Harder", level: 1 },
  { name: "Much harder", level: 2 },
];

const LABEL_FOR_STEP = {
  title: () => "Title",
  story: ({ beat, beatIndex }) => `Story ${beatIndex + 1}: ${beat.title}`,
  duel: ({ game, beatIndex, optional }) =>
    `${optional ? "Extra game" : "Game"} ${beatIndex + 1}: ${game.name}`,
  bonus: ({ beat }) => `Bonus: ${beat.bonus.name}`,
  quiz: ({ question, number }) => `Quiz ${number}: ${question.statement}`,
  scoreboard: () => "Scoreboard",
  finale: () => "Closing",
};

export function pickerEntries(steps) {
  return steps.map((step, index) => ({ index, label: LABEL_FOR_STEP[step.kind](step) }));
}

export function movedHighlight(index, change, count) {
  return clamp(index + change, 0, count - 1);
}

const PANEL_KEY_ACTIONS = {
  ArrowUp: "up",
  ArrowDown: "down",
  Enter: "jump",
  KeyR: "restart",
  KeyC: "copy",
};

const isDebugToggle = ({ code, shiftKey }) => code === "KeyD" && shiftKey;
const isDifficultyCycle = ({ code, shiftKey }) => code === "KeyL" && shiftKey;

function panelAction(event) {
  return isDifficultyCycle(event) ? "difficulty" : (PANEL_KEY_ACTIONS[event.code] ?? null);
}

export function debugKeyAction(event, panelOpen) {
  if (isDebugToggle(event)) return "toggle";
  return panelOpen ? panelAction(event) : null;
}

export function nextDifficultyChoice(choiceIndex) {
  return (choiceIndex + 1) % DIFFICULTY_CHOICES.length;
}

export function levelInUse(choiceIndex, automaticLevel) {
  return DIFFICULTY_CHOICES[choiceIndex].level ?? automaticLevel;
}

export function levelName(level) {
  return DIFFICULTY_CHOICES.find((choice) => choice.level === level)?.name ?? String(level);
}

export function pressRestart(armedAt, nowSeconds) {
  if (restartArmed(armedAt, nowSeconds)) return { restart: true, armedAt: null };
  return { restart: false, armedAt: nowSeconds };
}

export function restartArmed(armedAt, nowSeconds) {
  return armedAt !== null && nowSeconds - armedAt <= RESTART_CONFIRM_SECONDS;
}

export function smoothedFps(fps, frameMilliseconds) {
  if (frameMilliseconds <= 0) return fps;
  const latest = MILLISECONDS_PER_SECOND / frameMilliseconds;
  return fps === 0 ? latest : fps + (latest - fps) * FPS_SMOOTHING;
}

function clockTime(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function inputLine({ pressed, action, x, energy }, player) {
  const flag = (on) => (on ? "yes" : "no");
  return `${PLAYER_NAMES[player]}: pressed ${flag(pressed)}, action ${flag(action)}, x ${x.toFixed(2)}, energy ${energy.toFixed(2)}`;
}

function errorLine({ time, message, stepIndex, phase, count }) {
  const repeats = count > 1 ? ` (x${count})` : "";
  return `${time} step ${stepIndex} ${phase}: ${message}${repeats}`;
}

export function liveStateLines({
  stepIndex,
  kind,
  phase,
  pace,
  fps,
  inputs,
  roomLevel,
  lastError,
}) {
  return [
    `Card ${stepIndex} (${kind}), phase ${phase ?? "none"}`,
    `Clock ${clockTime(pace.elapsedSeconds)}, plan ${clockTime(pace.plannedSeconds)}`,
    `${Math.round(fps)} frames a second, room level ${roomLevel.toFixed(2)}`,
    ...inputs.map(inputLine),
    `Last error: ${lastError ? errorLine(lastError) : "none"}`,
  ];
}

export function debugReport({ stateLines, browser, address, errors }) {
  return [
    "Follow the Story: debug report",
    ...stateLines,
    `Browser: ${browser}`,
    `Address: ${address}`,
    `Errors (${errors.length}):`,
    ...errors.map(errorLine),
  ].join("\n");
}
