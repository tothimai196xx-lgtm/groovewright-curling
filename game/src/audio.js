// Tiny WebAudio synth: stone rumble, brush scrub, granite clack, house bell.
// No audio files, no network. Starts on first user gesture (browser rule).
let ctx = null, master = null, rumble = null, scrub = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
}
function noiseBuffer() {
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}
function loopNoise(freq, type, gain) {
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer(); src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = 0;
  src.connect(f); f.connect(g); g.connect(master); src.start();
  return { set(v) { g.gain.setTargetAtTime(Math.min(gain, v), ctx.currentTime, 0.08); } };
}
export function setRumble(speed) {
  if (!ctx) return;
  if (!rumble) rumble = loopNoise(160, 'lowpass', 0.35);
  rumble.set(speed > 0.05 ? 0.05 + speed * 0.05 : 0);
}
export function setScrub(active) {
  if (!ctx) return;
  if (!scrub) scrub = loopNoise(2400, 'bandpass', 0.16);
  scrub.set(active ? 0.16 : 0);
}
export function clack(strength = 1) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(); osc.type = 'triangle';
  osc.frequency.setValueAtTime(1900, t);
  osc.frequency.exponentialRampToValueAtTime(700, t + 0.07);
  const g = ctx.createGain();
  g.gain.setValueAtTime(Math.min(0.5, 0.18 * strength), t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  osc.connect(g); g.connect(master); osc.start(t); osc.stop(t + 0.14);
}
export function bell(good) {
  if (!ctx) return;
  const t = ctx.currentTime;
  [good ? 880 : 440, good ? 1320 : 554].forEach((f, i) => {
    const osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t + i * 0.14);
    g.gain.exponentialRampToValueAtTime(0.22, t + i * 0.14 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.14 + 0.7);
    osc.connect(g); g.connect(master); osc.start(t + i * 0.14); osc.stop(t + i * 0.14 + 0.75);
  });
}
