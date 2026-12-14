// CALDERA CATCH — staged screenshot scenes (?shot=cover|fight|log|shop).
// Each scene freezes a deterministic, hand-composed moment of real
// gameplay: same renderer, same HUD, same state shapes the game itself
// produces, so the screenshots are honest renders of the shipped game.

import { SURFACE_Y } from "./config.js";
import { speciesById, SPECIES } from "./species.js";
import { seedAmbient } from "./world.js";

export const SHOT_NAMES = ["cover", "fight", "log", "shop"];

function baseStage(world) {
  world.mode = "aim";
  world.panel = null;
  world.paused = false;
  world.cinematic = false;
  world.prismForced = false;
  world.message = null;
  world.toastMsg = null;
  world.time = 42.5;
  world.day = 3;
  seedAmbient(world);
}

function fillLog(world, count) {
  world.log = {};
  SPECIES.slice(0, count).forEach((species, i) => {
    world.log[species.id] = {
      count: 2 + ((i * 7) % 11),
      bestKg: Math.round((species.weightKg[0] + (species.weightKg[1] - species.weightKg[0]) * 0.72) * 10) / 10,
      bestCm: Math.round(16 * Math.cbrt(species.weightKg[1] * 0.72) * species.shape.length * 2.05),
    };
  });
  // The Crownfish is already in the book, top of the second column.
  const crown = speciesById("crownfish");
  world.log.crownfish = { count: 1, bestKg: 9.8, bestCm: 96 };
  world.totalCaught = 64;
  world.bestKg = 9.8;
  world.catchesToday = 13;
  world.haul = Array.from({ length: 13 }, (_, i) => ({
    speciesId: SPECIES[i % 9].id,
    weight: 1.9,
    lengthCm: 44,
    value: 173,
  }));
  void crown;
}

export function stageShot(world, name) {
  baseStage(world);

  if (name === "cover") {
    // Noon, Prism Hour rainbow, vent erupting under a giant breaching
    // legendary Crownfish, big angler hauling back, market terraces
    // alive, catch counter + forecast chip in the nameplate row.
    world.day = 1;
    world.phase = "noon";
    world.phaseClock = 12;
    world.weather = "clear";
    world.spotIndex = 1;
    seedAmbient(world);
    fillLog(world, 13);
    world.coins = 1840;
    world.prismForced = true;
    world.cinematic = true;
    world.activeBait = "prism";
    world.baitStock.prism = 2;
    world.ventActivity = 2;
    world.vent = { x: 888, state: "erupting", timer: 5 };
    world.castInfo = { landX: 888, zone: "slope", sweet: true, ventRush: true, baitUsed: "prism", prism: true };
    const crown = speciesById("crownfish");
    world.coverFish = crown;
    // Frozen bubble column so the erupting vent reads in a still frame.
    world.ambient.bubbles = Array.from({ length: 64 }, (_, i) => ({
      x: 888 + Math.sin(i * 2.7) * 42,
      y: SURFACE_Y + 12 + i * 5.8,
      r: 2.4 + (i % 5) * 1.6,
      speed: 90,
      wobble: i,
    }));
    // Breach splash: two droplet arcs + foam ring at the surface.
    world.ambient.particles = Array.from({ length: 130 }, (_, i) => {
      const side = i % 2 ? 1 : -1;
      const k = (i >> 1) / 65;
      return {
        x: 888 + side * (26 + k * 240) + Math.sin(i * 3.1) * 16,
        y: SURFACE_Y - 2 - Math.sin(k * Math.PI) * 150 - (i % 5) * 9,
        vx: 0, vy: 0, r: 2.6 + (i % 4) * 1.5, life: 0.9,
      };
    });
    world.ambient.ripples = [
      { x: 888, r: 96, alpha: 0.85, strength: 1.6 },
      { x: 888, r: 150, alpha: 0.55, strength: 1.6 },
      { x: 888, r: 205, alpha: 0.35, strength: 1.6 },
    ];
    world.mode = "fight";
    world.fight = {
      species: crown,
      specimen: { weight: 9.8, lengthCm: 96, value: 2940 },
      hook: "PERFECT",
      size: 332,
      stamina: 46,
      tension: 86,
      tensionCap: 100,
      distance: 0.72,
      surgeDir: 0,
      surgeTimer: 9,
      counterTimer: 0,
      pos: { x: 888, y: SURFACE_Y - 46, angle: -0.34, size: 332 },
    };
    return;
  }

  if (name === "fight") {
    world.day = 5;
    world.phase = "afternoon";
    world.phaseClock = 60;
    world.weather = "clear";
    world.spotIndex = 1;
    seedAmbient(world);
    world.coins = 1240;
    world.upgrades = { rod: 2, reel: 1, line: 1, bait: 2, visor: 1 };
    fillLog(world, 13);
    world.ventActivity = 2;
    world.vent = { x: 1096, state: "erupting", timer: 4 };
    world.ambient.bubbles = Array.from({ length: 48 }, (_, i) => ({
      x: 1096 + Math.sin(i * 2.9) * 36,
      y: SURFACE_Y + 12 + i * 7.6,
      r: 2.2 + (i % 5) * 1.4,
      speed: 90,
      wobble: i,
    }));
    world.ambient.particles = Array.from({ length: 34 }, (_, i) => ({
      x: 1020 + (i * 41) % 170,
      y: SURFACE_Y - 4 - (i * 29) % 72,
      vx: 0, vy: 0, r: 2 + (i % 4), life: 0.8,
    }));
    world.castInfo = { landX: 1010, zone: "abyss", sweet: true, ventRush: false, baitUsed: null, prism: false };
    const pike = speciesById("pike");
    world.mode = "fight";
    world.fight = {
      species: pike,
      specimen: { weight: 7.4, lengthCm: 88, value: 518 },
      hook: "GOOD",
      size: 304,
      stamina: 38,
      tension: 92,
      tensionCap: 109,
      distance: 0.66,
      surgeDir: -1,
      surgeTimer: 9,
      counterTimer: 0.8,
      pos: { x: 806, y: SURFACE_Y + 132, angle: 0.15, size: 304 },
    };
    return;
  }

  if (name === "log") {
    world.phase = "noon";
    world.phaseClock = 30;
    world.weather = "clear";
    world.spotIndex = 0;
    seedAmbient(world);
    world.coins = 1840;
    world.vent = { x: 760, state: "calm", timer: 8 };
    fillLog(world, 13);
    world.panel = "log";
    return;
  }

  if (name === "shop") {
    world.day = 5;
    world.phase = "afternoon";
    world.phaseClock = 62;
    world.weather = "clear";
    world.spotIndex = 0;
    seedAmbient(world);
    world.prismForced = false;
    world.coins = 1840;
    world.upgrades = { rod: 2, reel: 2, line: 1, bait: 2, visor: 1 };
    world.baitStock = { prism: 2, sulfur: 0 };
    world.activeBait = "prism";
    world.vent = { x: 820, state: "erupting", timer: 4 };
    fillLog(world, 13);
    world.panel = "shop";
  }
}
