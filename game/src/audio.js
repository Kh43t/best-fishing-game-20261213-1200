// Lantern Tide — all sound is synthesized with WebAudio: no audio files,
// no network. A soft pentatonic pad drifts under the bay and changes key
// with the phase of day; one-shots cover cast, plop, bite, reel and the
// catch fanfare. Audio only starts after the first user gesture.

let ctx = null;
let master = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;
let intensity = 0; // 0 calm .. 1 full fight

const SCALES = {
  dawn: [261.6, 293.7, 329.6, 392.0, 440.0, 523.3],
  noon: [293.7, 329.6, 370.0, 440.0, 493.9, 587.3],
  dusk: [220.0, 261.6, 293.7, 329.6, 392.0, 440.0],
  night: [196.0, 220.0, 261.6, 293.7, 329.6, 392.0],
};
let phase = "dusk";

export function initAudio() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);
  scheduleMusic();
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.9;
}
export const isMuted = () => muted;
export function setAudioPhase(next) { phase = next; }
export function setIntensity(value) { intensity = Math.max(0, Math.min(1, value)); }

function tone({ freq, end, type = "sine", dur = 0.3, gain = 0.15, delay = 0 }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (end) osc.frequency.exponentialRampToValueAtTime(Math.max(30, end), t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise({ dur = 0.3, gain = 0.12, filterFreq = 900, delay = 0, sweepTo }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(filterFreq, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  filter.Q.value = 0.9;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(master);
  src.start(t0);
}

// --- one-shots -----------------------------------------------------------

export const sfx = {
  castWhoosh() { noise({ dur: 0.45, gain: 0.1, filterFreq: 500, sweepTo: 1800 }); },
  plop() {
    tone({ freq: 420, end: 120, dur: 0.18, gain: 0.16 });
    noise({ dur: 0.22, gain: 0.07, filterFreq: 700 });
  },
  ripple() { noise({ dur: 0.35, gain: 0.03, filterFreq: 1400 }); },
  bite() {
    tone({ freq: 1320, dur: 0.14, gain: 0.14, type: "triangle" });
    tone({ freq: 1760, dur: 0.2, gain: 0.12, type: "triangle", delay: 0.09 });
  },
  hookPerfect() {
    tone({ freq: 880, dur: 0.12, gain: 0.14, type: "triangle" });
    tone({ freq: 1318, dur: 0.22, gain: 0.14, type: "triangle", delay: 0.08 });
  },
  splash(big = false) {
    noise({ dur: big ? 0.6 : 0.35, gain: big ? 0.16 : 0.09, filterFreq: 600, sweepTo: 2400 });
  },
  reelClick() { noise({ dur: 0.03, gain: 0.05, filterFreq: 3200 }); },
  lineSnap() {
    tone({ freq: 900, end: 90, dur: 0.35, gain: 0.16, type: "sawtooth" });
    noise({ dur: 0.2, gain: 0.08, filterFreq: 2000 });
  },
  escape() { tone({ freq: 520, end: 240, dur: 0.4, gain: 0.1, type: "triangle" }); },
  coin() {
    tone({ freq: 1568, dur: 0.1, gain: 0.1, type: "square" });
    tone({ freq: 2093, dur: 0.22, gain: 0.09, type: "square", delay: 0.07 });
  },
  buy() { sfx.coin(); tone({ freq: 1046, dur: 0.25, gain: 0.1, type: "triangle", delay: 0.14 }); },
  denied() { tone({ freq: 196, dur: 0.22, gain: 0.1, type: "square" }); },
  fanfare(rarity = 0) {
    const scale = SCALES[phase] || SCALES.dusk;
    const notes = [0, 2, 4, 5, 4, 5];
    const count = 3 + Math.min(3, rarity + 1);
    for (let i = 0; i < count; i++) {
      tone({
        freq: scale[notes[i]] * 2, dur: 0.34, gain: 0.13,
        type: "triangle", delay: i * 0.11,
      });
    }
    noise({ dur: 0.5, gain: 0.05, filterFreq: 900, sweepTo: 2600 });
  },
};

// --- ambient music -------------------------------------------------------
// A slow pad chord plus sparse pentatonic plucks. During a fight the
// plucks come faster and a low pulse joins, driven by setIntensity().

function scheduleMusic() {
  if (!ctx || musicTimer) return;
  const tick = () => {
    if (!ctx) return;
    const scale = SCALES[phase] || SCALES.dusk;
    musicStep++;
    if (musicStep % 8 === 1) {
      // pad: root + fifth, long and quiet
      tone({ freq: scale[0] / 2, dur: 4.4, gain: 0.05, type: "triangle" });
      tone({ freq: scale[3] / 2, dur: 4.4, gain: 0.035, type: "sine", delay: 0.15 });
    }
    const pluckChance = 0.42 + intensity * 0.4;
    if (Math.random() < pluckChance) {
      const note = scale[Math.floor(Math.random() * scale.length)];
      tone({ freq: note * (Math.random() < 0.3 ? 2 : 1), dur: 1.1, gain: 0.045, type: "sine" });
    }
    if (intensity > 0.35 && musicStep % 2 === 0) {
      tone({ freq: scale[0] / 2, dur: 0.22, gain: 0.05 * intensity, type: "triangle" });
    }
    const base = 620 - intensity * 300;
    musicTimer = setTimeout(tick, base + Math.random() * 240);
  };
  tick();
}
