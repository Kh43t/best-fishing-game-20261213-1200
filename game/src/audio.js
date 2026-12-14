// CALDERA CATCH — every sound is synthesized with WebAudio: no audio
// files, no network. A bright marimba-ish pad drifts over the lake and
// changes key with the phase; one-shots cover cast, plop, bite, the
// reel fight, the vent eruption and the till.

let ctx = null;
let master = null;
let muted = false;
let phase = "noon";
let intensity = 0;
let padTimer = 0;
let padStep = 0;

// Pentatonic roots per phase: noon is the brightest, night the lowest.
const ROOTS = { morning: 261.63, noon: 293.66, afternoon: 246.94, night: 196.0 };
const SCALE = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2];

export function initAudio() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}
export const isMuted = () => muted;
export function setAudioPhase(next) { phase = next; }
export function setIntensity(value) {
  intensity = Math.max(0, Math.min(1, value));
}

function tone(freq, dur, { type = "sine", gain = 0.16, slideTo = null, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, { gain = 0.12, freq = 900, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  const env = ctx.createGain();
  env.gain.value = gain;
  src.connect(filter).connect(env).connect(master);
  src.start(t0);
}

// Called once per frame from the game loop; schedules the ambient pad
// and, during a fight, a heartbeat-ish pulse that tracks tension.
export function updateAudio(dt) {
  if (!ctx || muted) return;
  padTimer -= dt;
  if (padTimer <= 0) {
    padTimer = intensity > 0.05 ? 0.42 : 1.7;
    const root = ROOTS[phase] ?? ROOTS.noon;
    const note = SCALE[padStep % SCALE.length] * root;
    padStep += intensity > 0.05 ? 2 : 1;
    tone(note, intensity > 0.05 ? 0.5 : 2.4, {
      type: "triangle",
      gain: intensity > 0.05 ? 0.05 + intensity * 0.05 : 0.045,
    });
    if (intensity <= 0.05 && padStep % 4 === 0) {
      tone(root / 2, 3.2, { type: "sine", gain: 0.05 });
    }
  }
}

export const sfx = {
  cast() {
    noiseBurst(0.28, { gain: 0.07, freq: 1600 });
    tone(520, 0.3, { type: "sine", gain: 0.05, slideTo: 980 });
  },
  plop() {
    tone(340, 0.16, { type: "sine", gain: 0.14, slideTo: 120 });
    noiseBurst(0.12, { gain: 0.06, freq: 700 });
  },
  perfectCast() {
    tone(880, 0.18, { type: "triangle", gain: 0.1 });
    tone(1318, 0.26, { type: "triangle", gain: 0.1, delay: 0.09 });
  },
  bite() {
    tone(1174, 0.12, { type: "square", gain: 0.06 });
    tone(1568, 0.16, { type: "square", gain: 0.06, delay: 0.1 });
  },
  hook() {
    noiseBurst(0.15, { gain: 0.1, freq: 2200 });
    tone(660, 0.2, { type: "triangle", gain: 0.12, slideTo: 990 });
  },
  surge() {
    tone(196, 0.35, { type: "sawtooth", gain: 0.07, slideTo: 392 });
  },
  counter() {
    tone(784, 0.14, { type: "triangle", gain: 0.12 });
    tone(1046, 0.2, { type: "triangle", gain: 0.12, delay: 0.08 });
  },
  snap() {
    noiseBurst(0.2, { gain: 0.16, freq: 3000 });
    tone(1400, 0.3, { type: "sine", gain: 0.08, slideTo: 300 });
  },
  escape() {
    tone(587, 0.3, { type: "sine", gain: 0.09, slideTo: 349 });
  },
  caught(rarity = 0) {
    const root = ROOTS[phase] ?? ROOTS.noon;
    const steps = rarity >= 4 ? [0, 2, 4, 5, 4, 5] : [0, 2, 4, 5];
    steps.forEach((s, i) => {
      tone(SCALE[s] * root * 2, 0.34, { type: "triangle", gain: 0.13, delay: i * 0.11 });
    });
    noiseBurst(0.4, { gain: 0.05, freq: 1200, delay: 0.05 });
  },
  coin() {
    tone(1568, 0.1, { type: "square", gain: 0.05 });
    tone(2093, 0.22, { type: "square", gain: 0.05, delay: 0.07 });
  },
  buy() {
    tone(659, 0.12, { type: "triangle", gain: 0.1 });
    tone(988, 0.2, { type: "triangle", gain: 0.1, delay: 0.08 });
  },
  denied() {
    tone(220, 0.2, { type: "square", gain: 0.06 });
    tone(185, 0.26, { type: "square", gain: 0.06, delay: 0.12 });
  },
  quest() {
    [523, 659, 784, 1046].forEach((f, i) => {
      tone(f, 0.3, { type: "triangle", gain: 0.11, delay: i * 0.1 });
    });
  },
  vent() {
    noiseBurst(0.9, { gain: 0.1, freq: 500 });
    tone(98, 0.9, { type: "sine", gain: 0.12, slideTo: 196 });
    tone(1174, 0.3, { type: "triangle", gain: 0.07, delay: 0.25 });
  },
  phaseChange() {
    const root = ROOTS[phase] ?? ROOTS.noon;
    tone(root, 1.4, { type: "triangle", gain: 0.07 });
    tone(root * 1.5, 1.4, { type: "triangle", gain: 0.05, delay: 0.15 });
  },
};
