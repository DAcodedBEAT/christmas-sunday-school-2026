const SILENT_DECIBELS = -60;
const SAMPLE_COUNT = 1024;
const ROOM_SOUND = { echoCancellation: true, noiseSuppression: false, autoGainControl: false };

export function loudnessOf(samples) {
  const meanSquare = samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length;
  if (meanSquare === 0) return 0;
  const decibels = 10 * Math.log10(meanSquare);
  return Math.min(1, Math.max(0, 1 - decibels / SILENT_DECIBELS));
}

export function createMicrophone(mediaDevices = globalThis.navigator?.mediaDevices) {
  let analyser = null;
  let asked = false;
  const samples = new Float32Array(SAMPLE_COUNT);

  async function openMicrophone() {
    const stream = await mediaDevices.getUserMedia({ audio: ROOM_SOUND });
    const audio = new AudioContext();
    analyser = audio.createAnalyser();
    analyser.fftSize = SAMPLE_COUNT;
    audio.createMediaStreamSource(stream).connect(analyser);
  }

  function start() {
    if (asked || !mediaDevices?.getUserMedia) return;
    asked = true;
    openMicrophone().catch(() => (analyser = null));
  }

  function level() {
    if (!analyser) return 0;
    analyser.getFloatTimeDomainData(samples);
    return loudnessOf(samples);
  }

  return { start, level, listening: () => analyser !== null };
}
