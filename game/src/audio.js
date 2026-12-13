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

// One melodic shape per phase, as scale degrees with rests (-1). Dawn
// climbs, noon dances, dusk sighs downward, night barely breathes.
const MELODIES = {
  dawn: { tempo: 540, line: [0, 2, 4, -1, 3, 4, 5, -1, 4, 2, 3, -1, 2, 1, 0, -1] },
  noon: { tempo: 430, line: [4, 3, 4, 5, 4, 2, 3, -1, 4, 5, 4, 3, 2, 3, 2, -1] },
  dusk: { tempo: 640, line: [5, 4, 3, -1, 4, 3, 2, -1, 3, 2, 1, 2, 0, -1, -1, -1] },
  night: { tempo: 820, line: [2, -1, -1, 1, -1, 0, -1, -1, 1, -1, 2, -1, -1, -1, 0, -1] },
};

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
  castWhoosh() {
    // Rod swish over a breath of air, then the line sings out.
    noise({ dur: 0.4, gain: 0.11, filterFreq: 420, sweepTo: 2100 });
    noise({ dur: 0.55, gain: 0.045, filterFreq: 2600, sweepTo: 900, delay: 0.08 });
    tone({ freq: 1180, end: 640, dur: 0.3, gain: 0.028, type: "sine", delay: 0.1 });
  },
  plop() {
    tone({ freq: 420, end: 120, dur: 0.18, gain: 0.16 });
    tone({ freq: 840, end: 300, dur: 0.12, gain: 0.05, delay: 0.03 });
    noise({ dur: 0.22, gain: 0.07, filterFreq: 700 });
    noise({ dur: 0.4, gain: 0.03, filterFreq: 1600, delay: 0.12 });
  },
  ripple() { noise({ dur: 0.35, gain: 0.03, filterFreq: 1400 }); },
  bite() {
    tone({ freq: 1320, dur: 0.14, gain: 0.14, type: "triangle" });
    tone({ freq: 1760, dur: 0.2, gain: 0.12, type: "triangle", delay: 0.09 });
    noise({ dur: 0.25, gain: 0.06, filterFreq: 900, sweepTo: 2200 });
  },
  hookPerfect() {
    tone({ freq: 880, dur: 0.12, gain: 0.14, type: "triangle" });
    tone({ freq: 1318, dur: 0.22, gain: 0.14, type: "triangle", delay: 0.08 });
    tone({ freq: 1760, dur: 0.3, gain: 0.1, type: "sine", delay: 0.16 });
  },
  splash(big = false) {
    // Body of water first, spray second, droplets settling last.
    noise({ dur: big ? 0.65 : 0.38, gain: big ? 0.17 : 0.09, filterFreq: 520, sweepTo: 1900 });
    noise({ dur: big ? 0.5 : 0.3, gain: big ? 0.09 : 0.05, filterFreq: 2400, sweepTo: 3600, delay: 0.06 });
    if (big) tone({ freq: 180, end: 70, dur: 0.4, gain: 0.1, type: "sine" });
  },
  reelClick(tension = 50) {
    // The drag clicks higher and harder as the line loads up.
    const load = Math.max(0, Math.min(1, tension / 100));
    noise({ dur: 0.03, gain: 0.035 + load * 0.05, filterFreq: 2400 + load * 2200 });
    if (load > 0.78) tone({ freq: 2100 + load * 700, dur: 0.05, gain: 0.03, type: "square" });
  },
  legendarySting() {
    const scale = SCALES[phase] || SCALES.dusk;
    [0, 4, 5].forEach((deg, i) => {
      tone({ freq: scale[deg] * 2, dur: 0.7, gain: 0.11, type: "triangle", delay: i * 0.13 });
      tone({ freq: scale[deg] * 4, dur: 0.5, gain: 0.04, type: "sine", delay: i * 0.13 + 0.04 });
    });
    tone({ freq: scale[0] / 2, dur: 1.1, gain: 0.09, type: "sine" });
  },
  goldenChime() {
    tone({ freq: 1568, dur: 0.35, gain: 0.07, type: "sine" });
    tone({ freq: 2093, dur: 0.45, gain: 0.06, type: "sine", delay: 0.1 });
    tone({ freq: 2637, dur: 0.55, gain: 0.045, type: "sine", delay: 0.2 });
  },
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
    // The arpeggio climbs one rung higher for every rarity tier, and
    // epic-plus catches get a shimmering octave halo on top.
    const scale = SCALES[phase] || SCALES.dusk;
    const notes = [0, 2, 4, 5, 4, 5];
    const count = 3 + Math.min(3, rarity + 1);
    for (let i = 0; i < count; i++) {
      tone({
        freq: scale[notes[i]] * 2, dur: 0.36, gain: 0.13,
        type: "triangle", delay: i * 0.11,
      });
      if (rarity >= 3) {
        tone({
          freq: scale[notes[i]] * 4, dur: 0.3, gain: 0.045,
          type: "sine", delay: i * 0.11 + 0.05,
        });
      }
    }
    if (rarity >= 4) sfx.legendarySting();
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
    const melody = MELODIES[phase] || MELODIES.dusk;
    musicStep++;
    if (musicStep % 16 === 1) {
      // pad: root + fifth, long and quiet, re-voiced each bar
      tone({ freq: scale[0] / 2, dur: 5.2, gain: 0.05, type: "triangle" });
      tone({ freq: scale[3] / 2, dur: 5.2, gain: 0.034, type: "sine", delay: 0.18 });
      tone({ freq: scale[4] / 2, dur: 5.2, gain: 0.02, type: "sine", delay: 0.36 });
    }
    // The phase melody, plucked like a kalimba. A fight hurries the
    // tempo and fills the rests with answering notes an octave up.
    const degree = melody.line[(musicStep - 1) % melody.line.length];
    if (degree >= 0) {
      tone({ freq: scale[degree], dur: 1.25, gain: 0.052, type: "sine" });
      tone({ freq: scale[degree] * 2, dur: 0.5, gain: 0.016, type: "triangle" });
    } else if (intensity > 0.3 && Math.random() < intensity) {
      const answer = scale[Math.floor(Math.random() * scale.length)];
      tone({ freq: answer * 2, dur: 0.6, gain: 0.03, type: "sine" });
    }
    if (intensity > 0.35 && musicStep % 2 === 0) {
      tone({ freq: scale[0] / 2, dur: 0.22, gain: 0.055 * intensity, type: "triangle" });
    }
    if (intensity > 0.7 && musicStep % 4 === 3) {
      tone({ freq: scale[3] / 2, dur: 0.18, gain: 0.04, type: "triangle" });
    }
    const base = melody.tempo * (1 - intensity * 0.42);
    musicTimer = setTimeout(tick, base + Math.random() * 90);
  };
  tick();
}
