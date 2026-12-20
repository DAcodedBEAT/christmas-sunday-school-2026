export const OK = "OK";
export const CHECK = "CHECK";
export const MISSING = "MISSING";
export const NOT_USED = "NOT USED";

const PLAYER_NAMES = ["Gold", "Blue"];
export const PLAYER_KEY_PANES = [
  [
    { code: "KeyA", label: "A" },
    { code: "KeyW", label: "W" },
    { code: "KeyD", label: "D" },
  ],
  [
    { code: "KeyJ", label: "J" },
    { code: "KeyI", label: "I" },
    { code: "KeyL", label: "L" },
  ],
];
const REQUIRED_IDS = ["keyboard", "microphone", "sound"];

const KEYBOARD_ADVICE = "Press A, W or D for Gold and J, I or L for Blue.";
const MICROPHONE_ADVICE =
  "Click Allow when Chrome asks (it asks as soon as the game opens), or press M now. Clap: the bar should move.";
const MICROPHONE_MISSING_ADVICE = `${MICROPHONE_ADVICE} Without it the story still moves on with Space.`;
const SPEECH_ADVICE =
  "Needs the internet. It sends audio to Google only while the 'Everyone say' meter is live.";
const SPEECH_MISSING_ADVICE =
  "This Chrome cannot listen for the line. The story still moves on with Space.";
const SOUND_OFF_ADVICE = "Sound is switched off in the address (sound=off).";
const SOUND_PRESS_ADVICE = "Press T. You should hear a chime.";
const SOUND_DONE_ADVICE =
  "You pressed T. If you heard the chime, sound works. If not, turn the volume up.";
const RUMBLE_ADVICE = "Press B. Each connected controller should buzz.";
const FULL_SCREEN_ADVICE =
  "Press = for full screen. If nothing happens, use View > Enter Full Screen in Chrome.";
const FULL_SCREEN_ON_ADVICE = "The page is full screen.";

function row(id, label, status, advice, optional = false) {
  return { id, label, status, advice, optional };
}

function playerHasPressedAKey(keysSeen, player) {
  return PLAYER_KEY_PANES[player].some(({ code }) => keysSeen.has(code));
}

function keyboardRow(keysSeen) {
  const playersHeard = PLAYER_NAMES.map((name, player) => playerHasPressedAKey(keysSeen, player));
  const status = playersHeard.every(Boolean) ? OK : CHECK;
  const silentPlayers = PLAYER_NAMES.filter((_, player) => !playersHeard[player]);
  const advice =
    status === OK
      ? "Both players' keys work."
      : `${KEYBOARD_ADVICE} Waiting for ${silentPlayers.join(" and ")}.`;
  return row("keyboard", "Keyboard", status, advice);
}

const MOTION_STATUS = { calibrated: OK, connected: CHECK, none: NOT_USED };

function joyConRow(joyConState, player) {
  const status = MOTION_STATUS[joyConState];
  const advice = {
    [OK]: "Calibrated. Shake and tilt, and the bars should move.",
    [CHECK]: "Connected. Hold it level and press [, then tilt it right and press ].",
    [NOT_USED]:
      "Press - to connect, or use the host window setup panel. The keyboard works instead.",
  }[status];
  return row(
    `joycon-${PLAYER_NAMES[player].toLowerCase()}`,
    `Joy-Con: ${PLAYER_NAMES[player]}`,
    status,
    advice,
    true,
  );
}

function gamepadRow(gamepadState, player) {
  const joined = gamepadState !== "none";
  const advice = joined
    ? "Controller joined."
    : "Press any button to join. The keyboard works instead.";
  return row(
    `gamepad-${PLAYER_NAMES[player].toLowerCase()}`,
    `Controller buttons: ${PLAYER_NAMES[player]}`,
    joined ? OK : NOT_USED,
    advice,
    true,
  );
}

function rumbleRow({ joyCons, gamepads, rumbleTested }) {
  const seated = [...joyCons, ...gamepads].some((state) => state !== "none");
  const tested = rumbleTested ? OK : CHECK;
  return row("rumble", "Rumble", seated ? tested : NOT_USED, RUMBLE_ADVICE, true);
}

function microphoneRow(listening) {
  if (listening) return row("microphone", "Microphone", OK, MICROPHONE_ADVICE);
  return row("microphone", "Microphone", MISSING, MICROPHONE_MISSING_ADVICE);
}

function speechRow(available) {
  return row(
    "speech",
    "Speech recognition",
    available ? OK : CHECK,
    available ? SPEECH_ADVICE : SPEECH_MISSING_ADVICE,
    true,
  );
}

function soundRow({ soundOff, soundTestPlayed }) {
  if (soundOff) return row("sound", "Sound", CHECK, SOUND_OFF_ADVICE, true);
  if (soundTestPlayed) return row("sound", "Sound", OK, SOUND_DONE_ADVICE);
  return row("sound", "Sound", CHECK, SOUND_PRESS_ADVICE);
}

function fullScreenRow(fullScreen) {
  return row(
    "fullscreen",
    "Full screen",
    fullScreen ? OK : CHECK,
    fullScreen ? FULL_SCREEN_ON_ADVICE : FULL_SCREEN_ADVICE,
    true,
  );
}

function verdictOf(rows) {
  const firstProblem = rows.find(
    (each) => REQUIRED_IDS.includes(each.id) && !each.optional && each.status !== OK,
  );
  if (firstProblem) return `NOT READY: ${firstProblem.label} needs attention`;
  const allWork = rows.every(
    (each) => each.status === OK || (each.optional && each.status === NOT_USED),
  );
  return allWork ? "READY: all checked inputs work" : "READY: the keyboard works";
}

export function preflightReport(facts) {
  const rows = [
    keyboardRow(facts.keysSeen),
    ...facts.joyCons.map(joyConRow),
    ...facts.gamepads.map(gamepadRow),
    rumbleRow(facts),
    microphoneRow(facts.microphoneListening),
    speechRow(facts.speechAvailable),
    soundRow(facts),
    fullScreenRow(facts.fullScreen),
  ];
  return { rows, verdict: verdictOf(rows) };
}
