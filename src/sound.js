const VOLUME = 0.2;
const FANFARE_HERTZ = [523, 659, 784, 1047];
const FANFARE_SPACING_SECONDS = 0.12;

let audio;

function tone(hertz, seconds, delaySeconds = 0) {
  audio ??= new AudioContext();
  const startsAt = audio.currentTime + delaySeconds;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.frequency.value = hertz;
  gain.gain.setValueAtTime(VOLUME, startsAt);
  gain.gain.exponentialRampToValueAtTime(0.001, startsAt + seconds);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(startsAt);
  oscillator.stop(startsAt + seconds);
}

export const playTick = () => tone(440, 0.12);
export const playGo = () => tone(880, 0.35);
export const playMiss = () => tone(196, 0.5);
export const playWin = () =>
  FANFARE_HERTZ.forEach((hertz, note) => tone(hertz, 0.3, note * FANFARE_SPACING_SECONDS));
