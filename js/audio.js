/* Generative ambient pad — no audio files, starts only on a user gesture. */
let ctx = null;
let master = null;
let on = false;

function build() {
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  filter.Q.value = 0.6;
  filter.connect(master);

  const freqs = [55, 82.41, 110, 164.81, 220];
  freqs.forEach((f, i) => {
    const osc = ctx.createOscillator();
    osc.type = i % 2 ? 'sine' : 'triangle';
    osc.frequency.value = f;
    osc.detune.value = (i - 2) * 4;
    const g = ctx.createGain();
    g.gain.value = 0.12 / (i + 1);
    osc.connect(g).connect(filter);

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.03 + i * 0.011;
    const lg = ctx.createGain();
    lg.gain.value = 0.05 / (i + 1);
    lfo.connect(lg).connect(g.gain);
    lfo.start();
    osc.start();
  });

  // filtered noise for air
  const len = ctx.sampleRate * 4;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.35;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;
  const ng = ctx.createGain();
  ng.gain.value = 0.035;
  const nf = ctx.createBiquadFilter();
  nf.type = 'bandpass';
  nf.frequency.value = 480;
  nf.Q.value = 0.4;
  noise.connect(nf).connect(ng).connect(filter);
  noise.start();
}

export function toggleAudio() {
  if (!ctx) build();
  if (ctx.state === 'suspended') ctx.resume();
  on = !on;
  const t = ctx.currentTime;
  master.gain.cancelScheduledValues(t);
  master.gain.setValueAtTime(master.gain.value, t);
  master.gain.linearRampToValueAtTime(on ? 0.16 : 0, t + 1.2);
  return on;
}

export function isAudioOn() {
  return on;
}
