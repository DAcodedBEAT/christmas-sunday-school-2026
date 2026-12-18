import { lineBeats, parseLine, transpose } from "./notation.js";

const OCTAVE = 12;
const FIFTH = 7;

export const GROOVES = {
  march: {
    drums: "kick:0.5 hat:0.5 snare:0.5 kick:0.5 hat:0.5 kick:0.5 snare:0.5 hat:0.5",
    bounce: [0, OCTAVE, FIFTH, OCTAVE],
    bounceBeats: 0.5,
  },
  shuffle: {
    drums: "kick:0.5 hat:0.5 snare:0.5 hat:0.5 kick:0.5 kick:0.5 snare:0.5 hat:0.5",
    bounce: [0, OCTAVE, FIFTH, OCTAVE],
    bounceBeats: 0.5,
    swing: 0.62,
  },
  twoStep: {
    drums: "kick:0.5 hat:0.25 hat:0.25 snare:0.5 hat:0.5",
    bounce: [0, OCTAVE],
    bounceBeats: 0.5,
  },
  gallop: {
    drums: "kick:1 hat:1 kick:1 snare:1 hat:1 hat:1",
    bounce: [0, OCTAVE, FIFTH],
    bounceBeats: 1,
  },
  sway: {
    drums: "kick:1 hat:1 hat:1 snare:1 hat:1 hat:1",
    bounce: [0, FIFTH, OCTAVE],
    bounceBeats: 1,
  },
  lullaby: {
    drums: "kick:1 hat:1 hat:1",
    bounce: [0, FIFTH, OCTAVE],
    bounceBeats: 1,
  },
};

const toLine = (notes) => notes.map(({ pitch, beats }) => `${pitch}:${beats}`).join(" ");

function pickupBeats(tune) {
  return parseLine(tune.bass)[0].beats % tune.beatsPerBar;
}

function bounced({ pitch, beats }, { bounce, bounceBeats }) {
  return Array.from({ length: beats / bounceBeats }, (_, step) => ({
    pitch: transpose(pitch, bounce[step % bounce.length]),
    beats: bounceBeats,
  }));
}

function bouncyBass(tune, groove) {
  return toLine(parseLine(tune.bass).flatMap((note) => bounced(note, groove)));
}

function beatsBefore(hits, index) {
  return hits.slice(0, index).reduce((total, hit) => total + hit.beats, 0);
}

function drumLine(tune, groove) {
  const pattern = parseLine(groove.drums);
  const repeats = lineBeats(tune.melody) / lineBeats(groove.drums);
  const hits = Array.from({ length: repeats }, () => pattern).flat();
  const downbeat = lineBeats(groove.drums) - pickupBeats(tune);
  const firstHit = hits.findIndex((_, index) => beatsBefore(hits, index) === downbeat);
  return toLine([...hits.slice(firstHit), ...hits.slice(0, firstHit)]);
}

function gameArrangement(tune) {
  const groove = GROOVES[tune.groove];
  return {
    ...tune,
    beatsPerMinute: tune.gameBeatsPerMinute,
    swing: groove.swing,
    bass: bouncyBass(tune, groove),
    drums: drumLine(tune, groove),
  };
}

export function arrange(tune, style) {
  return { ...(style === "game" ? gameArrangement(tune) : tune), style };
}
