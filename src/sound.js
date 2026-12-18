import { soundIsOff } from "./silent.js";

const VOLUME = 0.16;
const BELL_VOLUME = 0.09;
const ATTACK_SECONDS = 0.015;
const SILENCE = 0.0001;
const FANFARE_HERTZ = [523, 659, 784, 1047];
const FANFARE_SPACING_SECONDS = 0.12;
const FANFARE_CHORD_HERTZ = [523, 659, 784];
const CHIME_HERTZ = [1319, 1976];
const CAROL_HERTZ = [392, 523, 659, 784, 1047];
const CAROL_SPACING_SECONDS = 0.2;
const FEEL_VOLUME = 0.07;
const FLOURISH_HERTZ = [784, 988, 1175];
const FLOURISH_SPACING_SECONDS = 0.06;

let audio;

function audioContext() {
  try {
    audio ??= new AudioContext();
  } catch {
    audio = null;
  }
  return audio;
}

function tone(hertz, seconds, { delay = 0, wave = "sine", volume = VOLUME } = {}) {
  if (soundIsOff() || !audioContext()) return;
  const startsAt = audio.currentTime + delay;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = wave;
  oscillator.frequency.value = hertz;
  gain.gain.setValueAtTime(SILENCE, startsAt);
  gain.gain.exponentialRampToValueAtTime(volume, startsAt + ATTACK_SECONDS);
  gain.gain.exponentialRampToValueAtTime(SILENCE, startsAt + seconds);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(startsAt);
  oscillator.stop(startsAt + seconds);
}

function arpeggio(notes, spacing, seconds, wave) {
  notes.forEach((hertz, note) => tone(hertz, seconds, { delay: note * spacing, wave }));
}

function chord(notes, seconds, delay) {
  notes.forEach((hertz) => tone(hertz, seconds, { delay, volume: BELL_VOLUME }));
}

function playWin() {
  arpeggio(FANFARE_HERTZ, FANFARE_SPACING_SECONDS, 0.35, "triangle");
  chord(FANFARE_CHORD_HERTZ, 0.9, FANFARE_HERTZ.length * FANFARE_SPACING_SECONDS);
}

function playMiss() {
  tone(330, 0.3, { wave: "triangle" });
  tone(262, 0.5, { delay: 0.22, wave: "triangle" });
}

function playGo() {
  tone(784, 0.2, { wave: "triangle" });
  tone(1047, 0.45, { delay: 0.1, wave: "triangle" });
}

function playChime() {
  CHIME_HERTZ.forEach((hertz, note) =>
    tone(hertz, 1.1, { delay: note * 0.09, volume: BELL_VOLUME }),
  );
}

function playReveal() {
  tone(659, 0.25);
  tone(988, 0.6, { delay: 0.14, volume: BELL_VOLUME });
}

function playFinale() {
  arpeggio(CAROL_HERTZ, CAROL_SPACING_SECONDS, 0.6, "triangle");
  chord(CAROL_HERTZ, 1, CAROL_HERTZ.length * CAROL_SPACING_SECONDS);
}

function playFlourish() {
  FLOURISH_HERTZ.forEach((hertz, note) =>
    tone(hertz, 0.18, { delay: note * FLOURISH_SPACING_SECONDS, volume: FEEL_VOLUME }),
  );
}

export const SOUNDS = {
  tick: () => tone(523, 0.16, { wave: "triangle" }),
  go: playGo,
  win: playWin,
  miss: playMiss,
  chime: playChime,
  reveal: playReveal,
  finale: playFinale,
  blip: () => tone(1047, 0.07, { volume: FEEL_VOLUME }),
  thud: () => tone(147, 0.16, { wave: "triangle", volume: FEEL_VOLUME }),
  flourish: playFlourish,
};
