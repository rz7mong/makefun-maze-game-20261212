// Synthetic WebAudio only: leaf steps, wall bumps, flare whoosh, key and
// gate clunks, and a three-note dawn fanfare. No audio files, no network.
let audioCtx = null;
let windNodes = null;

export function ensureAudio() {
  if (audioCtx) {
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  audioCtx = new Ctor();
  startWindAmbience(audioCtx);
  return audioCtx;
}

function tone(freq, seconds, type, gainValue, slideTo) {
  const ctx = audioCtx;
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || "sine";
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
  gain.gain.setValueAtTime(gainValue || 0.08, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + seconds + 0.02);
}

function noiseBurst(seconds, filterFreq, gainValue) {
  const ctx = audioCtx;
  if (!ctx) return;
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = gainValue;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

// Soft filtered wind under everything, started on the first user gesture.
export function startWindAmbience(ctx) {
  if (windNodes || !ctx) return;
  const length = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
    data[i] = last * 3;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
  windNodes = { source, gain };
}

export function playLeafSteps() {
  noiseBurst(0.09, 1800, 0.05);
}

export function playWallBump() {
  noiseBurst(0.16, 500, 0.12);
  tone(90, 0.14, "sine", 0.08, 55);
}

export function playFlareWhoosh() {
  noiseBurst(0.5, 900, 0.14);
  tone(320, 0.45, "sine", 0.05, 760);
}

export function playChalkScratch() {
  noiseBurst(0.12, 3200, 0.06);
}

export function playCompassPulse() {
  tone(660, 0.35, "sine", 0.07, 990);
  tone(1320, 0.25, "sine", 0.03, 1560);
}

export function playKeyPickup() {
  tone(1180, 0.12, "triangle", 0.09);
  setTimeout(() => tone(1560, 0.18, "triangle", 0.09), 90);
}

export function playOilPickup() {
  tone(520, 0.16, "sine", 0.08, 780);
}

export function playGateRumble() {
  noiseBurst(0.7, 180, 0.18);
  tone(64, 0.7, "sawtooth", 0.05, 42);
  setTimeout(() => tone(880, 0.2, "triangle", 0.06), 420);
}

export function playLockedGate() {
  tone(140, 0.18, "square", 0.05, 110);
  noiseBurst(0.1, 700, 0.08);
}

export function playDawnFanfare() {
  const notes = [523, 659, 784, 1046];
  notes.forEach((freq, i) => {
    setTimeout(() => tone(freq, 0.55, "triangle", 0.1), i * 170);
  });
}
