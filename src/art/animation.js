const BEAT_SECONDS = 0.25;
const AT_REST = { dx: 0, dy: 0, hidden: false };
const STILL = [{ from: 0 }];
const HALF_A_STRIDE = 0.5;

function arriving({ strides, stride: [strideX, strideY], begins = 1, hop = 0 }) {
  const beatsPerStride = hop > 0 ? 2 : 1;
  const offset = (stridesLeft, lift = 0) => ({
    dx: Math.round(-stridesLeft * strideX),
    dy: Math.round(-stridesLeft * strideY) - lift,
  });
  const steps = Array.from({ length: strides }, (_, taken) => {
    const liftsAt = begins + taken * beatsPerStride;
    const stridesLeft = strides - taken - 1;
    const landing = { from: liftsAt + beatsPerStride - 1, ...offset(stridesLeft) };
    const lifted = { from: liftsAt, ...offset(stridesLeft + HALF_A_STRIDE, hop) };
    return hop > 0 ? [lifted, landing] : [landing];
  });
  return [{ from: 0, ...offset(strides) }, ...steps.flat()];
}

function appearing(at) {
  return [
    { from: 0, hidden: true },
    { from: at },
    { from: at + 1, hidden: true },
    { from: at + 2 },
  ];
}

function showing(from, until) {
  return [
    { from: 0, hidden: true },
    { from },
    { from: until, hidden: true },
    { from: until + 1 },
    { from: until + 2, hidden: true },
  ];
}

const walkingEast = arriving({ strides: 4, stride: [2, 0], hop: 1 });
const walkingWest = arriving({ strides: 4, stride: [-2, 0], hop: 1 });
const followingTheStar = arriving({ strides: 4, stride: [2, 0], hop: 1, begins: 4 });

const SCRIPTS = {
  annunciation: {
    angel: arriving({ strides: 4, stride: [0, 4] }),
    exclaim: showing(6, 11),
  },
  dream: {
    zzz: showing(0, 6),
    angel: appearing(3),
    exclaim: showing(8, 12),
  },
  road: { mary: walkingEast, donkey: walkingEast, joseph: walkingEast },
  nativity: {
    star: [
      { from: 0, sprite: "spark", dy: -4 },
      { from: 4 },
      { from: 8, sprite: "starBright", dy: 4 },
    ],
  },
  shepherds: {
    sheep: arriving({ strides: 3, stride: [1, 0] }),
    sheepFacingLeft: arriving({ strides: 3, stride: [-1, 0], begins: 2 }),
    angel: appearing(5),
    spark: appearing(6),
    exclaim: showing(8, 12),
  },
  temple: { elder: [{ from: 0 }, { from: 5, sprite: "elderLifting" }] },
  magi: {
    star: arriving({ strides: 7, stride: [6, 0] }),
    camel: followingTheStar,
    magus: followingTheStar,
    magusGreen: followingTheStar,
    magusBlue: followingTheStar,
  },
  egypt: { mary: walkingWest, donkeyFacingLeft: walkingWest, joseph: walkingWest },
};

function lastBeat(sceneId) {
  const tracks = Object.values(SCRIPTS[sceneId] ?? {});
  return Math.max(0, ...tracks.flat().map(({ from }) => from));
}

export function beatAt(sceneId, seconds) {
  const beat = Math.max(0, Math.floor(seconds / BEAT_SECONDS));
  return Math.min(beat, lastBeat(sceneId));
}

function posed({ id, centerX, footY }, track, beat) {
  const pose = { ...AT_REST, ...track.findLast(({ from }) => from <= beat) };
  if (pose.hidden) return [];
  return [{ id: pose.sprite ?? id, centerX: centerX + pose.dx, footY: footY + pose.dy }];
}

export function castAt(sceneId, cast, beat) {
  const script = SCRIPTS[sceneId] ?? {};
  return cast.flatMap((member) => posed(member, script[member.id] ?? STILL, beat));
}
