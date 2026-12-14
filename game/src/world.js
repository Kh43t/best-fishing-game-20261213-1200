// CALDERA CATCH — world state: day clock, weather, spot, wallet, gear,
// logbook, the vent cycle and ambient life. game.js owns the fishing
// state machine that sits on top of this.

import {
  PHASES, PHASE_SECONDS, SPOTS, WEATHERS, QUESTS, SURFACE_Y,
  makeRng, marketMult, clamp, phaseForecast,
} from "./config.js";
import { SPECIES } from "./species.js";
import { setAudioPhase, sfx } from "./audio.js";

const SAVE_KEY = "caldera-catch-save-v1";

export function createWorld(seed = null) {
  const rng = seed === null ? Math.random : makeRng(seed);
  const world = {
    rng,
    seeded: seed !== null,
    time: 0,
    day: 1,
    phase: "noon",
    phaseClock: 20,
    weather: phaseForecast(1, "noon").weather,
    ventActivity: phaseForecast(1, "noon").ventLevel,
    spotIndex: 0,
    coins: 120,
    haul: [],
    log: {},
    upgrades: { rod: 0, reel: 0, line: 0, bait: 0, visor: 0 },
    baitStock: { prism: 0, sulfur: 0 },
    activeBait: null,
    quest: null,
    catchesToday: 0,
    totalCaught: 0,
    bestKg: 0,
    mode: "title",
    panel: null,
    paused: false,
    cinematic: false,
    prismForced: false,
    message: null,
    toastMsg: null,
    power: 0,
    powerDir: 1,
    bobber: { x: 430, y: SURFACE_Y, landX: 430, t: 0, fromX: 340, fromY: 210 },
    castInfo: null,
    waitTimer: 0,
    biteTimer: 0,
    biteWindow: 0.9,
    approach: null,
    fight: null,
    caughtCard: null,
    coverFish: null,
    vent: { x: 880, state: "calm", timer: 6 },
    ambient: { fish: [], birds: [], bubbles: [], ripples: [], particles: [], clouds: [] },
  };
  dealQuest(world);
  seedAmbient(world);
  if (!world.seeded) loadGame(world);
  // A loaded save may sit on a later day: re-read today's schedule so
  // the forecast almanac and the played weather agree from cast one.
  const today = phaseForecast(world.day, world.phase);
  world.weather = today.weather;
  world.ventActivity = today.ventLevel;
  setAudioPhase(world.phase);
  return world;
}

export const spotOf = (world) => SPOTS[world.spotIndex];

export function dealQuest(world) {
  const idx = Math.floor(world.rng() * QUESTS.length);
  world.quest = { idx, progress: 0, done: false };
}

export function toast(world, text, seconds = 3.4) {
  world.toastMsg = { text, until: world.time + seconds };
}

export function showMessage(world, text, sub = "", color = "#ffffff", seconds = 2.2) {
  world.message = { text, sub, color, until: world.time + seconds };
}

// Advance the phase clock; on a phase change, roll weather, announce
// the new Mineral Market rate and re-key the music.
export function advancePhase(world, steps = 1) {
  const idx = PHASES.indexOf(world.phase);
  world.phase = PHASES[(idx + steps) % PHASES.length];
  world.phaseClock = 0;
  if (world.phase === "morning") {
    world.day += 1;
    world.catchesToday = 0;
    dealQuest(world);
  }
  // Weather and vent temper come from the Crater Forecast schedule,
  // so the almanac the player read three phases ago comes true.
  const scheduled = phaseForecast(world.day, world.phase);
  world.weather = scheduled.weather;
  world.ventActivity = scheduled.ventLevel;
  setAudioPhase(world.phase);
  sfx.phaseChange();
  const label = { morning: "First Light", noon: "High Noon", afternoon: "Coral Afternoon", night: "Starlit Night" }[world.phase];
  toast(world, `${label} — Mineral Market x${marketMult(world).toFixed(2)}`);
}

export function updateClock(world, dt) {
  world.phaseClock += dt;
  if (world.phaseClock >= PHASE_SECONDS) advancePhase(world);
}

// The vent cycle: calm -> rumbling (bubble column builds, ring glows)
// -> erupting for six seconds. Casting into the eruption is a Vent
// Rush: bite comes fast and rare fish ride the bubbles up. The vent
// relocates after every eruption so the sweet spot keeps moving.
export function updateVent(world, dt) {
  const vent = world.vent;
  // Forecast vent level sets the tempo: a Vent Rush-prone phase (2)
  // erupts sooner and longer; a calm-vent phase (0) mostly simmers.
  const level = world.ventActivity ?? 1;
  vent.timer -= dt;
  if (vent.timer > 0) return;
  if (vent.state === "calm") {
    vent.state = "rumbling";
    vent.timer = [4.2, 3.2, 2.4][level];
  } else if (vent.state === "rumbling") {
    vent.state = "erupting";
    vent.timer = [4.5, 6, 8.5][level];
    sfx.vent();
    splash(world, vent.x, SURFACE_Y, 26, 1.4);
    toast(world, "VENT RUSH! Cast into the bubbles — rare fish rising!");
  } else {
    vent.state = "calm";
    vent.timer = [11, 7, 3.5][level] + world.rng() * [6, 6, 3][level];
    vent.x = 540 + world.rng() * 640;
  }
}

export function seedAmbient(world) {
  const rng = makeRng(20261214 + SPOTS[world.spotIndex].seed);
  const a = world.ambient;
  // Three depth layers of ambient life: a far school of small fry, a
  // mid-water drift, and a few big near silhouettes. The lake should
  // look inhabited at thumbnail size, not dotted.
  a.fish = [];
  const layers = [
    { count: 13, y0: 40, y1: 126, size0: 26, size1: 44, alpha: 0.55, speed: 30 },
    { count: 10, y0: 136, y1: 236, size0: 46, size1: 72, alpha: 0.82, speed: 22 },
    { count: 6, y0: 244, y1: 322, size0: 76, size1: 112, alpha: 0.97, speed: 15 },
  ];
  // Bright species for ambient life; the dark hunters stay special.
  const bright = [0, 1, 3, 4, 5, 7, 8, 9, 13, 14];
  for (const layer of layers) {
    const schoolDir = rng() < 0.5 ? 1 : -1;
    const schoolX = 520 + rng() * 560;
    for (let i = 0; i < layer.count; i++) {
      const species = SPECIES[bright[Math.floor(rng() * bright.length)]];
      a.fish.push({
        species,
        x: Math.max(420, Math.min(1250, schoolX + (rng() - 0.5) * 640)),
        y: SURFACE_Y + layer.y0 + rng() * (layer.y1 - layer.y0),
        size: layer.size0 + rng() * (layer.size1 - layer.size0),
        dir: rng() < 0.78 ? schoolDir : -schoolDir,
        speed: layer.speed * (0.7 + rng() * 0.7),
        phase: rng() * Math.PI * 2,
        alpha: layer.alpha,
      });
    }
  }
  a.birds = [];
  for (let i = 0; i < 5; i++) {
    a.birds.push({
      x: rng() * 1280, y: 60 + rng() * 110,
      speed: 22 + rng() * 20, phase: rng() * Math.PI * 2,
    });
  }
  a.clouds = [];
  for (let i = 0; i < 6; i++) {
    a.clouds.push({
      x: rng() * 1400 - 60, y: 36 + rng() * 130,
      scale: 0.7 + rng() * 0.9, speed: 4 + rng() * 7,
    });
  }
  a.bubbles = [];
  a.ripples = [];
  a.particles = [];
}

export function updateAmbient(world, dt) {
  const a = world.ambient;
  for (const fish of a.fish) {
    fish.x += fish.dir * fish.speed * dt;
    fish.phase += dt * 6;
    if (fish.x > 1300) { fish.x = 1300; fish.dir = -1; }
    if (fish.x < 400) { fish.x = 400; fish.dir = 1; }
  }
  for (const bird of a.birds) {
    bird.x += bird.speed * dt;
    bird.phase += dt * 9;
    if (bird.x > 1340) bird.x = -60;
  }
  const wind = world.weather === "breeze" ? 26 : world.weather === "squall" ? 44 : 8;
  for (const cloud of a.clouds) {
    cloud.x += (cloud.speed + wind) * dt;
    if (cloud.x > 1420) cloud.x = -160;
  }
  // Vent bubbles: a lazy trickle while calm, a column while erupting.
  const vent = world.vent;
  const rate = vent.state === "erupting" ? 46 : vent.state === "rumbling" ? 16 : 3;
  if (world.rng() < rate * dt) {
    a.bubbles.push({
      x: vent.x + (world.rng() - 0.5) * 56,
      y: 706,
      r: 2 + world.rng() * (vent.state === "erupting" ? 7 : 4),
      speed: 60 + world.rng() * 90,
      wobble: world.rng() * Math.PI * 2,
    });
  }
  if (world.rng() < 2.2 * dt) {
    a.bubbles.push({
      x: 440 + world.rng() * 800, y: 700,
      r: 1.5 + world.rng() * 3, speed: 34 + world.rng() * 40,
      wobble: world.rng() * Math.PI * 2,
    });
  }
  a.bubbles = a.bubbles.filter((b) => {
    b.y -= b.speed * dt;
    b.wobble += dt * 5;
    b.x += Math.sin(b.wobble) * 14 * dt;
    return b.y > SURFACE_Y + 4;
  });
  a.ripples = a.ripples.filter((r) => {
    r.r += dt * 46 * r.strength;
    r.alpha -= dt * 0.55;
    return r.alpha > 0;
  });
  a.particles = a.particles.filter((p) => {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 620 * dt;
    p.life -= dt;
    return p.life > 0;
  });
  if ((world.mode === "wait" || world.mode === "bite") && world.rng() < 3 * dt) {
    addRipple(world, world.bobber.x, 0.7);
  }
}

export function addRipple(world, x, strength = 1) {
  world.ambient.ripples.push({ x, r: 6, alpha: 0.75, strength });
}

export function splash(world, x, y, count = 18, power = 1) {
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (world.rng() - 0.5) * 1.7;
    const speed = (90 + world.rng() * 190) * power;
    world.ambient.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: 1.6 + world.rng() * 3.2,
      life: 0.45 + world.rng() * 0.5,
    });
  }
  addRipple(world, x, power);
}

export function haulValue(world) {
  return world.haul.reduce((sum, c) => sum + c.value, 0);
}
export function haulWeight(world) {
  return world.haul.reduce((sum, c) => sum + c.weight, 0);
}

export function saveGame(world) {
  if (world.seeded) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      coins: world.coins,
      upgrades: world.upgrades,
      baitStock: world.baitStock,
      log: world.log,
      totalCaught: world.totalCaught,
      bestKg: world.bestKg,
      day: world.day,
    }));
  } catch {
    // Storage may be unavailable; the game plays fine without it.
  }
}

function loadGame(world) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (typeof data.coins === "number") world.coins = data.coins;
    if (data.upgrades) Object.assign(world.upgrades, data.upgrades);
    if (data.baitStock) Object.assign(world.baitStock, data.baitStock);
    if (data.log) world.log = data.log;
    if (typeof data.totalCaught === "number") world.totalCaught = data.totalCaught;
    if (typeof data.bestKg === "number") world.bestKg = data.bestKg;
    if (typeof data.day === "number") world.day = clamp(data.day, 1, 9999);
  } catch {
    // A corrupt save should never block the first cast.
  }
}

export { WEATHERS };
