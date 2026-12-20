const SEATS = ["Gold", "Blue"];
const SEAT_WORDS = {
  none: "keyboard (no Joy-Con)",
  connected: "Joy-Con connected, NOT calibrated",
  calibrated: "Joy-Con ready",
};
const KEYS_GOOD = "Keys go to the game window. Good.";
const KEYS_BAD = "Keys go to THIS window. Players' keys do nothing. Press Cmd+` now.";

export function keysLine(gameHasKeys) {
  return { text: gameHasKeys ? KEYS_GOOD : KEYS_BAD, late: !gameHasKeys };
}

function soundLine({ soundOff, musicOn }) {
  if (soundOff) return "Sound is off in the address (sound=off): see step 3";
  return `Music ${musicOn ? "on" : "off"}`;
}

export function setupItems(status) {
  const seats = SEATS.map(
    (name, seat) => `${name}: ${SEAT_WORDS[status.controllers.joyCons[seat] ?? "none"]}`,
  );
  return [
    `Full screen ${status.fullScreen ? "on" : "off"}`,
    soundLine(status),
    status.microphone ? "Microphone on" : "Microphone OFF: see step 4",
    ...(status.webHid ? [] : ["Joy-Cons need Chrome: this browser has no WebHID"]),
    ...seats,
  ];
}
