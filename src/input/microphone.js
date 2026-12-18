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
  let stream = null;
  let audio = null;
  const samples = new Float32Array(SAMPLE_COUNT);

  async function openMicrophone() {
    stream = await mediaDevices.getUserMedia({ audio: ROOM_SOUND });
    audio = new AudioContext();
    analyser = audio.createAnalyser();
    analyser.fftSize = SAMPLE_COUNT;
    audio.createMediaStreamSource(stream).connect(analyser);
  }

  function wake() {
    if (audio?.state === "suspended") audio.resume().catch(() => {});
  }

  function start() {
    if (!mediaDevices?.getUserMedia) return;
    if (asked) return wake();
    asked = true;
    openMicrophone().catch(release);
  }

  function release() {
    stream?.getTracks().forEach((track) => track.stop());
    audio?.close().catch(() => {});
    stream = null;
    audio = null;
    analyser = null;
    asked = false;
  }

  function level() {
    if (!analyser) return 0;
    analyser.getFloatTimeDomainData(samples);
    return loudnessOf(samples);
  }

  return { start, level, release, listening: () => analyser !== null };
}
