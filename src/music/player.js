import { soundIsOff } from "../silent.js";
import { arrange } from "./arrangement.js";
import { hitsStartingBetween, pitchToHertz } from "./notation.js";
import { tuneById } from "./tunes.js";

const LEVELS = { reading: 0.03, playing: 0.07 };
const SCHEDULE_EVERY_MILLISECONDS = 100;
const LOOKAHEAD_SECONDS = 1.5;
const LEVEL_RAMP_SECONDS = 0.5;
const CROSSFADE_SECONDS = 0.4;
const FIRST_NOTE_DELAY_SECONDS = 0.05;
const ATTACK_SECONDS = 0.01;
const RELEASE_SECONDS = 0.05;
const ACCENT_DECAY_SECONDS = 0.08;
const SILENCE = 0.0001;
const NOISE_SECONDS = 0.25;
const MILLISECONDS_PER_SECOND = 1000;
const VOICES = {
  story: {
    melody: { wave: "square", volume: 0.35, sounding: 0.85, sustain: 1 },
    bass: { wave: "triangle", volume: 0.9, sounding: 0.85, sustain: 1 },
  },
  game: {
    melody: { wave: "square", volume: 0.4, sounding: 0.7, sustain: 0.6 },
    bass: { wave: "triangle", volume: 0.9, sounding: 0.6, sustain: 0.8 },
  },
};
const KICK = { volume: 0.9, seconds: 0.18, fromHertz: 150, toHertz: 50 };
const NOISE_DRUMS = {
  snare: { volume: 0.4, seconds: 0.12, aboveHertz: 1500 },
  hat: { volume: 0.14, seconds: 0.04, aboveHertz: 7000 },
};

export const DRUM_NAMES = ["kick", ...Object.keys(NOISE_DRUMS)];

function loudestVoices(voices) {
  return Object.values(voices).reduce((total, voice) => total + voice.volume, 0);
}

export function loudestPossibleOutput() {
  const drums = [KICK, ...Object.values(NOISE_DRUMS)].reduce((sum, drum) => sum + drum.volume, 0);
  const voices = Math.max(...Object.values(VOICES).map(loudestVoices));
  return Math.max(...Object.values(LEVELS)) * (voices + drums);
}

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
  const endsAt = startsAt + note.duration * voice.sounding;
  const accentEndsAt = startsAt + ATTACK_SECONDS;
  const releaseFrom = Math.max(accentEndsAt, endsAt - RELEASE_SECONDS);
  const sustainFrom = Math.min(accentEndsAt + ACCENT_DECAY_SECONDS, releaseFrom);
  const sustained = voice.volume * voice.sustain;
  const oscillator = audio.createOscillator();
  const envelope = audio.createGain();
  oscillator.type = voice.wave;
  oscillator.frequency.value = pitchToHertz(note.pitch);
  envelope.gain.setValueAtTime(0, startsAt);
  envelope.gain.linearRampToValueAtTime(voice.volume, accentEndsAt);
  envelope.gain.linearRampToValueAtTime(sustained, sustainFrom);
  envelope.gain.setValueAtTime(sustained, releaseFrom);
  envelope.gain.linearRampToValueAtTime(0, endsAt);
  oscillator.connect(envelope).connect(output);
  oscillator.start(startsAt);
  oscillator.stop(endsAt);
}

function fadingHit(audio, startsAt, { volume, seconds }) {
  const envelope = audio.createGain();
  envelope.gain.setValueAtTime(volume, startsAt);
  envelope.gain.exponentialRampToValueAtTime(SILENCE, startsAt + seconds);
  return envelope;
}

function playKick(audio, output, startsAt) {
  const oscillator = audio.createOscillator();
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(KICK.fromHertz, startsAt);
  oscillator.frequency.exponentialRampToValueAtTime(KICK.toHertz, startsAt + KICK.seconds);
  oscillator.connect(fadingHit(audio, startsAt, KICK)).connect(output);
  oscillator.start(startsAt);
  oscillator.stop(startsAt + KICK.seconds);
}

function playNoise(audio, output, noise, startsAt, drum) {
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  source.buffer = noise;
  filter.type = "highpass";
  filter.frequency.value = drum.aboveHertz;
  source
    .connect(filter)
    .connect(fadingHit(audio, startsAt, drum))
    .connect(output);
  source.start(startsAt);
  source.stop(startsAt + drum.seconds);
}

function createNoise(audio) {
  const buffer = audio.createBuffer(1, audio.sampleRate * NOISE_SECONDS, audio.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let sample = 0; sample < samples.length; sample += 1) {
    samples[sample] = Math.random() * 2 - 1;
  }
  return buffer;
}

export function createMusicPlayer() {
  let audio;
  let master;
  let noise;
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
    noise ??= createNoise(audio);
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

  function playDrum(startsAt, name) {
    if (name === "kick") playKick(audio, playing.bus, startsAt);
    else playNoise(audio, playing.bus, noise, startsAt, NOISE_DRUMS[name]);
  }

  function schedule() {
    const { tune, bus, startedAt } = playing;
    const position = audio.currentTime - startedAt;
    const from = Math.max(playing.scheduledUntil, position);
    const until = position + LOOKAHEAD_SECONDS;
    for (const [part, voice] of Object.entries(VOICES[tune.style])) {
      for (const note of hitsStartingBetween(tune, part, from, until)) {
        playNote(audio, bus, voice, startedAt + note.start, note);
      }
    }
    for (const hit of tune.drums ? hitsStartingBetween(tune, "drums", from, until) : []) {
      playDrum(startedAt + hit.start, hit.pitch);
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

  function play(tuneId, style = "story") {
    const tune = tuneById(tuneId);
    if (!tune) return stop();
    if (isPlaying(tune, style)) return;
    if (readyAudio()) switchTo(arrange(tune, style));
  }

  function isPlaying(tune, style) {
    return playing?.tune.id === tune.id && playing.tune.style === style;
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
