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
    // Noon, Prism Hour rainbow, vent erupting under a breaching
    // legendary Crownfish at the end of a bent rod. Minimal HUD.
    world.phase = "noon";
    world.phaseClock = 12;
    world.weather = "breeze";
    world.spotIndex = 1;
    seedAmbient(world);
    world.prismForced = true;
    world.cinematic = true;
    world.activeBait = "prism";
    world.baitStock.prism = 2;
    world.vent = { x: 862, state: "erupting", timer: 5 };
    world.castInfo = { landX: 862, zone: "slope", sweet: true, ventRush: true, baitUsed: "prism", prism: true };
    const crown = speciesById("crownfish");
    world.coverFish = crown;
    // Frozen bubble column so the erupting vent reads in a still frame.
    world.ambient.bubbles = Array.from({ length: 42 }, (_, i) => ({
      x: 862 + Math.sin(i * 2.7) * 34,
      y: SURFACE_Y + 14 + i * 8.6,
      r: 2.4 + (i % 5) * 1.5,
      speed: 90,
      wobble: i,
    }));
    world.ambient.particles = Array.from({ length: 26 }, (_, i) => ({
      x: 790 + (i * 37) % 170,
      y: SURFACE_Y - 6 - (i * 23) % 64,
      vx: 0, vy: 0, r: 2 + (i % 4), life: 0.8,
    }));
    world.mode = "fight";
    world.fight = {
      species: crown,
      specimen: { weight: 9.8, lengthCm: 96, value: 2940 },
      hook: "PERFECT",
      size: 250,
      stamina: 46,
      tension: 82,
      tensionCap: 100,
      distance: 0.72,
      surgeDir: 0,
      surgeTimer: 9,
      counterTimer: 0,
      pos: { x: 836, y: SURFACE_Y - 50, angle: -0.3, size: 250 },
    };
    return;
  }

  if (name === "fight") {
    world.phase = "afternoon";
    world.phaseClock = 60;
    world.weather = "clear";
    world.spotIndex = 1;
    seedAmbient(world);
    world.coins = 1240;
    world.upgrades = { rod: 2, reel: 1, line: 1, bait: 2, visor: 1 };
    world.vent = { x: 1080, state: "rumbling", timer: 2 };
    world.castInfo = { landX: 1010, zone: "abyss", sweet: true, ventRush: false, baitUsed: null, prism: false };
    const pike = speciesById("pike");
    world.mode = "fight";
    world.fight = {
      species: pike,
      specimen: { weight: 7.4, lengthCm: 88, value: 518 },
      hook: "GOOD",
      size: 238,
      stamina: 38,
      tension: 88,
      tensionCap: 109,
      distance: 0.66,
      surgeDir: -1,
      surgeTimer: 9,
      counterTimer: 0.8,
      pos: { x: 798, y: SURFACE_Y + 124, angle: 0.16, size: 238 },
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
    fillLog(world, 10);
    world.panel = "log";
    return;
  }

  if (name === "shop") {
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
    fillLog(world, 10);
    world.panel = "shop";
  }
}
