// Lantern Tide — world state: the day clock, weather, spot, wallet,
// upgrades, logbook and records, plus ambient life (swimming fish,
// bubbles, ripples, splash particles). game.js owns the moment-to-moment
// fishing state machine and mutates this world; render.js only reads it.

import { PHASES, WEATHERS, QUESTS, makeRng, clamp } from "./config.js";
import { SPECIES } from "./species.js";

const SAVE_KEY = "lantern-tide-save-v1";

export function createWorld(seed = null) {
  const rng = seed === null ? Math.random : makeRng(seed);
  const world = {
    rng,
    time: 0,
    mode: "title",            // title | aim | charge | cast | wait | bite | fight | caught
    paused: false,
    panel: null,              // null | "log" | "shop"
    day: 3,
    phase: "dusk",
    phaseClock: 0,            // seconds spent in this phase
    weather: "clear",
    spotIndex: 0,
    coins: 120,
    upgrades: { rod: 0, reel: 0, line: 0, bait: 0, lantern: 0 },
    combo: 0,
    bestCombo: 0,
    today: [],                // catches: {speciesId, weight, lengthCm, value, zone, hook}
    records: {},              // speciesId -> heaviest kg ever
    lifetimeCaught: 0,
    quest: null,
    questDone: false,
    toast: null,              // {text, until}
    muted: false,
    ambientFish: [],
    bubbles: [],
    ripples: [],
    particles: [],
    birds: [],
    clouds: [],
    rainDrops: [],
  };
  dealQuest(world);
  seedAmbient(world);
  loadSave(world);
  return world;
}

export function spotOf(world) {
  return ["dock", "reef", "mangrove"][world.spotIndex];
}

export function dealQuest(world) {
  const quest = QUESTS[Math.floor(world.rng() * QUESTS.length)];
  world.quest = { ...quest, progress: 0 };
  world.questDone = false;
}

// The phase advances on a gentle clock and also nudges forward with
// every catch, so a good streak visibly moves the sun.
export function advancePhase(world, steps = 1) {
  const idx = PHASES.indexOf(world.phase);
  const next = idx + steps;
  if (next >= PHASES.length) {
    world.day += 1;
    world.phase = PHASES[next % PHASES.length];
    world.today = [];
    world.combo = 0;
    world.weather = WEATHERS[Math.floor(world.rng() * WEATHERS.length)];
    dealQuest(world);
    toast(world, `Day ${world.day} — ${world.weather === "rain" ? "light rain over the bay" : "a fresh tide"}`);
  } else {
    world.phase = PHASES[next];
    if (world.rng() < 0.35) {
      world.weather = WEATHERS[Math.floor(world.rng() * WEATHERS.length)];
    }
  }
  world.phaseClock = 0;
}

export function toast(world, text, seconds = 3.2) {
  world.toast = { text, until: world.time + seconds };
}

// --- ambient life ---------------------------------------------------------

export function seedAmbient(world) {
  const rng = world.rng;
  world.ambientFish = [];
  for (let i = 0; i < 9; i++) {
    const species = SPECIES[Math.floor(rng() * 8)]; // common/uncommon drifters
    world.ambientFish.push({
      species,
      x: 420 + rng() * 800,
      y: 380 + rng() * 260,
      size: 34 + rng() * 46,
      dir: rng() < 0.5 ? 1 : -1,
      speed: 14 + rng() * 26,
      phase: rng() * Math.PI * 2,
      depth: 0.55 + rng() * 0.45,
    });
  }
  world.clouds = [];
  for (let i = 0; i < 6; i++) {
    world.clouds.push({
      x: rng() * 1400 - 60, y: 36 + rng() * 130,
      scale: 0.7 + rng() * 1.1, speed: 4 + rng() * 7,
    });
  }
  world.birds = [];
  for (let i = 0; i < 5; i++) {
    world.birds.push({
      x: rng() * 1280, y: 70 + rng() * 110,
      speed: 26 + rng() * 22, phase: rng() * Math.PI * 2,
    });
  }
  world.bubbles = [];
  for (let i = 0; i < 26; i++) {
    world.bubbles.push({
      x: 400 + rng() * 840, y: 340 + rng() * 350,
      r: 1.5 + rng() * 3.5, speed: 12 + rng() * 22, wobble: rng() * 6,
    });
  }
}

export function updateAmbient(world, dt) {
  const rng = world.rng;
  for (const fish of world.ambientFish) {
    fish.x += fish.dir * fish.speed * dt;
    fish.phase += dt * (2.2 + fish.speed * 0.05);
    if (fish.x > 1300) { fish.x = 1300; fish.dir = -1; }
    if (fish.x < 390) { fish.x = 390; fish.dir = 1; }
    if (rng() < dt * 0.05) fish.dir *= -1;
  }
  for (const cloud of world.clouds) {
    cloud.x += cloud.speed * dt * (world.weather === "breezy" ? 2.2 : 1);
    if (cloud.x > 1420) cloud.x = -180;
  }
  for (const bird of world.birds) {
    bird.x += bird.speed * dt;
    bird.phase += dt * 7;
    if (bird.x > 1340) { bird.x = -60; bird.y = 60 + rng() * 120; }
  }
  for (const bubble of world.bubbles) {
    bubble.y -= bubble.speed * dt;
    bubble.x += Math.sin(world.time * 2 + bubble.wobble) * 6 * dt;
    if (bubble.y < 312) {
      bubble.y = 640 + rng() * 50;
      bubble.x = 400 + rng() * 840;
    }
  }
  world.ripples = world.ripples.filter((r) => world.time - r.born < r.life);
  world.particles = world.particles.filter((p) => world.time - p.born < p.life);
  for (const p of world.particles) {
    p.vy += 620 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  if (world.weather === "rain") {
    while (world.rainDrops.length < 90) {
      world.rainDrops.push({ x: rng() * 1280, y: rng() * 720, speed: 520 + rng() * 240 });
    }
    for (const drop of world.rainDrops) {
      drop.y += drop.speed * dt;
      drop.x -= 60 * dt;
      if (drop.y > 310) { drop.y = -10; drop.x = rng() * 1340; }
    }
  } else {
    world.rainDrops.length = 0;
  }
}

export function addRipple(world, x, strength = 1) {
  world.ripples.push({ x, born: world.time, life: 1.6, strength });
}

export function splash(world, x, y, count = 18, power = 1) {
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (world.rng() - 0.5) * 1.7;
    const speed = (90 + world.rng() * 190) * power;
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: 1.6 + world.rng() * 3,
      born: world.time,
      life: 0.55 + world.rng() * 0.5,
    });
  }
  addRipple(world, x, power);
}

// --- persistence ----------------------------------------------------------
// Records, coins and upgrades survive a reload. Everything is wrapped:
// a blocked or full localStorage must never break the fishing.

export function saveGame(world) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      coins: world.coins,
      upgrades: world.upgrades,
      records: world.records,
      lifetimeCaught: world.lifetimeCaught,
      bestCombo: world.bestCombo,
      day: world.day,
    }));
  } catch { /* private mode — fish on regardless */ }
}

function loadSave(world) {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (typeof data.coins === "number") world.coins = clamp(data.coins, 0, 999999);
    if (data.upgrades) {
      for (const key of Object.keys(world.upgrades)) {
        const level = data.upgrades[key];
        if (typeof level === "number") world.upgrades[key] = clamp(level, 0, 3);
      }
    }
    if (data.records && typeof data.records === "object") world.records = data.records;
    if (typeof data.lifetimeCaught === "number") world.lifetimeCaught = data.lifetimeCaught;
    if (typeof data.bestCombo === "number") world.bestCombo = data.bestCombo;
    if (typeof data.day === "number" && data.day > 0) world.day = data.day;
  } catch { /* corrupted save — start fresh */ }
}
