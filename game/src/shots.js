// Lantern Tide — staged screenshot scenes (?shot=cover|fight|log|shop).
// Each scene freezes a deterministic, hand-composed moment of real
// gameplay — same renderer, same HUD, same state shapes the game itself
// produces — so the four marketing shots always show the actual game.
// Normal play never touches this module's staging.

import { SURFACE_Y } from "./config.js";
import { speciesById } from "./species.js";
import { addRipple } from "./world.js";

function catchEntry(speciesId, weight, lengthCm, value, zone = "reef", hook = "Good") {
  return { speciesId, weight, lengthCm, value, zone, hook };
}

// Thirteen fish, eight species including a gated legendary — the
// logbook shot. Totals are computed by the panel itself.
const BIG_HAUL = [
  catchEntry("aurora", 6.8, 112, 1768, "deep", "PERFECT"),
  catchEntry("snapper", 1.8, 44, 64),
  catchEntry("snapper", 2.1, 47, 74),
  catchEntry("snapper", 1.4, 41, 50),
  catchEntry("perch", 1.2, 36, 30, "shallows"),
  catchEntry("perch", 0.9, 33, 24, "shallows"),
  catchEntry("trevally", 2.6, 58, 52),
  catchEntry("trevally", 1.9, 52, 40),
  catchEntry("sardine", 0.3, 19, 7, "shallows"),
  catchEntry("sardine", 0.4, 21, 9, "shallows"),
  catchEntry("angelfish", 1.5, 38, 72, "reef", "PERFECT"),
  catchEntry("grouper", 3.4, 61, 46, "deep"),
  catchEntry("mullet", 0.9, 38, 18, "shallows"),
];

function burst(world, x, y, count, spread, rise) {
  for (let i = 0; i < count; i++) {
    const t = i / count;
    world.particles.push({
      x: x + Math.sin(t * 39.7) * spread,
      y: y - Math.abs(Math.cos(t * 27.3)) * rise,
      vx: 0, vy: 0,
      r: 2 + (i % 4),
      born: world.time - 0.2,
      life: 1.2,
    });
  }
}

function baseWorld(world) {
  world.time = 14.2;
  world.day = 3;
  world.phase = "dusk";
  world.phaseClock = 18;      // inside golden hour
  world.goldenForced = true;
  world.weather = "breezy";   // the weather that calls the Sailfin in
  world.specialBaits = { golden: 2, moon: 1 };
  world.activeBait = "golden";
  world.spotIndex = 0;
  world.paused = false;
  world.panel = null;
  world.message = null;
  world.toast = null;
  world.quest = {
    id: "reef3", text: "Catch 3 reef fish", goal: 3, reward: 90,
    progress: 2, match: () => false,
  };
  world.questDone = false;
  world.records = { snapper: 2.1, perch: 1.2, trevally: 2.6, sardine: 0.4, angelfish: 1.5, grouper: 3.4, mullet: 0.9, tuna: 5.2, aurora: 6.8, leviathan: 8.9 };
  world.lifetimeCaught = 63;
  world.bestCombo = 5;
}

function stageCover(world) {
  baseWorld(world);
  world.coins = 342;
  world.combo = 3;
  world.today = BIG_HAUL.slice(0, 7);
  world.upgrades = { rod: 1, reel: 1, line: 1, bait: 1, lantern: 1 };
  world.mode = "fight";
  world.rodBend = 0.86;
  const sailfin = speciesById("aurora");
  world.fight = {
    species: sailfin,
    specimen: { weight: 6.8, lengthCm: 112, value: 1768 },
    grade: "PERFECT", zone: "deep",
    distance: 11.8, startDistance: 21,
    tension: 63, stamina: 0.52,
    // The hero moment: the gated legendary breaching at the end of
    // the line in golden hour, sail blazing, droplets flying.
    fishX: 942, fishY: SURFACE_Y - 80, fishDir: -1, wiggle: 2.2,
    surgeTimer: 9, surge: null, counter: null,
    snapTimer: 0, slackTimer: 0, jumpTimer: 9,
  };
  world.floatLabel = {
    text: "★ LEGENDARY ★", sub: "Aurora Sailfin",
    x: 942, y: SURFACE_Y - 186, until: world.time + 30,
  };
  burst(world, 948, SURFACE_Y + 4, 58, 118, 96);
  burst(world, 905, SURFACE_Y + 2, 30, 66, 52);
  addRipple(world, 948, 1.9);
  addRipple(world, 898, 1.3);
  world.ripples.forEach((r) => { r.born = world.time - 0.45; });
}

function stageFight(world) {
  baseWorld(world);
  world.coins = 268;
  world.combo = 2;
  world.today = BIG_HAUL.slice(0, 5);
  world.upgrades = { rod: 2, reel: 1, line: 1, bait: 2, lantern: 1 };
  world.mode = "fight";
  world.rodBend = 0.92;
  const tuna = speciesById("tuna");
  world.fight = {
    species: tuna,
    specimen: { weight: 6.4, lengthCm: 96, value: 397 },
    grade: "Good", zone: "deep",
    distance: 14.2, startDistance: 24,
    tension: 89, stamina: 0.45,
    fishX: 838, fishY: SURFACE_Y + 96, fishDir: 1, wiggle: 4.1,
    surgeTimer: 9,
    surge: { kind: "dartL", until: world.time + 5 },
    counter: { dir: -1, until: world.time + 5 },
    snapTimer: 0, slackTimer: 0, jumpTimer: 9,
  };
  burst(world, 838, SURFACE_Y + 2, 30, 70, 52);
  addRipple(world, 838, 1.5);
  world.ripples.forEach((r) => { r.born = world.time - 0.4; });
}

function stageWaiting(world) {
  // Shared backdrop for the two panel shots: bobber out, a snapper
  // circling it, line taut — the bay stays alive behind the panel.
  world.mode = "wait";
  world.rodBend = 0.24;
  world.bobber = { x: 1010, y: SURFACE_Y + 2, vx: 0, vy: 0, landed: true };
  world.approachFish = {
    species: speciesById("snapper"),
    x: 950, y: SURFACE_Y + 34, dir: 1, size: 78, wiggle: 3.3,
  };
  addRipple(world, 1010, 1);
  world.ripples.forEach((r) => { r.born = world.time - 0.5; });
}

function stageLog(world) {
  baseWorld(world);
  world.coins = 342;
  world.combo = 4;
  world.today = BIG_HAUL.map((c) => ({ ...c }));
  world.upgrades = { rod: 1, reel: 1, line: 1, bait: 1, lantern: 1 };
  world.quest.progress = 3;
  world.questDone = true;
  stageWaiting(world);
  world.panel = "log";
}

function stageShop(world) {
  baseWorld(world);
  world.coins = 268;
  world.combo = 0;
  world.today = BIG_HAUL.slice(0, 6).map((c) => ({ ...c }));
  world.upgrades = { rod: 2, reel: 1, line: 1, bait: 2, lantern: 1 };
  stageWaiting(world);
  world.panel = "shop";
}

export const SHOT_NAMES = ["cover", "fight", "log", "shop"];

export function stageShot(world, name) {
  switch (name) {
    case "cover": stageCover(world); break;
    case "fight": stageFight(world); break;
    case "log": stageLog(world); break;
    case "shop": stageShop(world); break;
    default: return false;
  }
  return true;
}
