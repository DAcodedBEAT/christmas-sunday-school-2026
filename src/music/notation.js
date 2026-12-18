const REST = "rest";

const A4_HERTZ = 440;
const A4_NOTE_NUMBER = 69;
const SEMITONES_PER_OCTAVE = 12;
const SECONDS_PER_MINUTE = 60;
const LETTER_SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ACCIDENTAL_SEMITONES = { "": 0, "#": 1, b: -1 };
const PITCH_PATTERN = /^([A-G])([#b]?)(\d)$/;

export function isNoteName(name) {
  return name === REST || PITCH_PATTERN.test(name);
}

export function pitchToHertz(pitch) {
  const [, letter, accidental, octave] = PITCH_PATTERN.exec(pitch);
  const noteNumber =
    (Number(octave) + 1) * SEMITONES_PER_OCTAVE +
    LETTER_SEMITONES[letter] +
    ACCIDENTAL_SEMITONES[accidental];
  return A4_HERTZ * 2 ** ((noteNumber - A4_NOTE_NUMBER) / SEMITONES_PER_OCTAVE);
}

export function parseLine(line) {
  return line.split(" ").map((token) => {
    const [pitch, beats] = token.split(":");
    return { pitch, beats: Number(beats) };
  });
}

export function lineBeats(line) {
  return parseLine(line).reduce((total, note) => total + note.beats, 0);
}

function secondsPerBeat(tune) {
  return SECONDS_PER_MINUTE / tune.beatsPerMinute;
}

export function tuneSeconds(tune) {
  return lineBeats(tune.melody) * secondsPerBeat(tune);
}

function soundingNotes(line, tune) {
  const beatSeconds = secondsPerBeat(tune);
  let startBeat = 0;
  const notes = parseLine(line).map(({ pitch, beats }) => {
    const note = { pitch, start: startBeat * beatSeconds, duration: beats * beatSeconds };
    startBeat += beats;
    return note;
  });
  return notes.filter((note) => note.pitch !== REST);
}

function notesInLoop(notes, loopStart, fromSeconds, toSeconds) {
  return notes
    .map((note) => ({ ...note, start: loopStart + note.start }))
    .filter((note) => note.start >= fromSeconds && note.start < toSeconds)
    .map(({ pitch, start, duration }) => ({ start, duration, hertz: pitchToHertz(pitch) }));
}

export function notesStartingBetween(tune, part, fromSeconds, toSeconds) {
  const loopSeconds = tuneSeconds(tune);
  const notes = soundingNotes(tune[part], tune);
  const found = [];
  for (
    let loop = Math.floor(fromSeconds / loopSeconds);
    loop * loopSeconds < toSeconds;
    loop += 1
  ) {
    found.push(...notesInLoop(notes, loop * loopSeconds, fromSeconds, toSeconds));
  }
  return found;
}
