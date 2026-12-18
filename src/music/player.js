import { soundIsOff } from "../silent.js";
import { notesStartingBetween } from "./notation.js";
import { tuneById } from "./tunes.js";

const LEVELS = { reading: 0.03, playing: 0.07 };
const SCHEDULE_EVERY_MILLISECONDS = 25;
const LOOKAHEAD_SECONDS = 0.15;
const LEVEL_RAMP_SECONDS = 0.5;
const CROSSFADE_SECONDS = 0.4;
const FIRST_NOTE_DELAY_SECONDS = 0.05;
const ATTACK_SECONDS = 0.01;
const RELEASE_SECONDS = 0.05;
const SOUNDING_FRACTION = 0.85;
const MILLISECONDS_PER_SECOND = 1000;
const VOICES = {
  melody: { wave: "square", volume: 0.35 },
  bass: { wave: "triangle", volume: 0.9 },
};

function createAudioContext() {
  if (soundIsOff()) return null;
  try {
    return new AudioContext();
  } catch {
    return null;
  }
}

function rampTo(param, value, now, seconds) {
  param.cancelScheduledValues(now);
  param.setValueAtTime(param.value, now);
  param.linearRampToValueAtTime(value, now + seconds);
}

function playNote(audio, output, voice, startsAt, note) {
  const endsAt = startsAt + note.duration * SOUNDING_FRACTION;
  const releaseFrom = Math.max(startsAt + ATTACK_SECONDS, endsAt - RELEASE_SECONDS);
  const oscillator = audio.createOscillator();
  const envelope = audio.createGain();
  oscillator.type = voice.wave;
  oscillator.frequency.value = note.hertz;
  envelope.gain.setValueAtTime(0, startsAt);
  envelope.gain.linearRampToValueAtTime(voice.volume, startsAt + ATTACK_SECONDS);
  envelope.gain.setValueAtTime(voice.volume, releaseFrom);
  envelope.gain.linearRampToValueAtTime(0, endsAt);
  oscillator.connect(envelope).connect(output);
  oscillator.start(startsAt);
  oscillator.stop(endsAt);
}

export function createMusicPlayer() {
  let audio;
  let master;
  let playing = null;
  let timer = null;
  let level = LEVELS.reading;
  let isMuted = false;

  const masterGain = () => (isMuted ? 0 : level);

  function createMaster() {
    const gain = audio.createGain();
    gain.gain.value = masterGain();
    gain.connect(audio.destination);
    return gain;
  }

  function wakeAudio() {
    if (audio.state === "suspended") audio.resume().catch(() => {});
  }

  function readyAudio() {
    audio ??= createAudioContext();
    if (!audio) return false;
    master ??= createMaster();
    wakeAudio();
    return true;
  }

  function fadeOut(tune) {
    if (!tune) return;
    rampTo(tune.bus.gain, 0, audio.currentTime, CROSSFADE_SECONDS);
    const lingerSeconds = CROSSFADE_SECONDS + LOOKAHEAD_SECONDS;
    setTimeout(() => tune.bus.disconnect(), lingerSeconds * MILLISECONDS_PER_SECOND);
  }

  function startTune(tune) {
    const bus = audio.createGain();
    bus.gain.value = 0;
    rampTo(bus.gain, 1, audio.currentTime, CROSSFADE_SECONDS);
    bus.connect(master);
    const startedAt = audio.currentTime + FIRST_NOTE_DELAY_SECONDS;
    return { tune, bus, startedAt, scheduledUntil: 0 };
  }

  function schedule() {
    const position = audio.currentTime - playing.startedAt;
    const from = Math.max(playing.scheduledUntil, position);
    const until = position + LOOKAHEAD_SECONDS;
    for (const part of Object.keys(VOICES).filter((name) => playing.tune[name])) {
      for (const note of notesStartingBetween(playing.tune, part, from, until)) {
        playNote(audio, playing.bus, VOICES[part], playing.startedAt + note.start, note);
      }
    }
    playing.scheduledUntil = Math.max(from, until);
  }

  function stop() {
    fadeOut(playing);
    playing = null;
    clearInterval(timer);
    timer = null;
  }

  function switchTo(tune) {
    fadeOut(playing);
    playing = startTune(tune);
    timer ??= setInterval(schedule, SCHEDULE_EVERY_MILLISECONDS);
  }

  function play(tuneId) {
    const tune = tuneById(tuneId);
    if (!tune) return stop();
    if (isPlaying(tune)) return;
    if (readyAudio()) switchTo(tune);
  }

  function isPlaying(tune) {
    return playing?.tune === tune;
  }

  function applyLevel() {
    if (master) rampTo(master.gain, masterGain(), audio.currentTime, LEVEL_RAMP_SECONDS);
  }

  return {
    play,
    stop,
    setLevel(name) {
      level = LEVELS[name] ?? level;
      applyLevel();
    },
    toggleMuted() {
      isMuted = !isMuted;
      applyLevel();
    },
    muted: () => isMuted,
  };
}
