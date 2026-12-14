// CALDERA CATCH — the fishing state machine.
// title -> aim -> charge -> cast -> wait -> bite -> fight -> caught,
// with logbook/shop panels and pause layered on top. Cast sweet spot,
// bite timing, reel tension and counter-surges are the core verbs;
// Vent Rush, Prism Hour and the Mineral Market bend the odds around
// them.

import {
  SPOTS, SPECIAL_BAITS, QUESTS, SURFACE_Y, PRISM_MULT,
  zoneAt, isPrismHour, clamp, lerp, specialBaitById,
} from "./config.js";
import { rollBite, rollSpecimen, speciesById } from "./species.js";
import {
  createWorld, spotOf, updateClock, updateVent, updateAmbient,
  seedAmbient, splash, addRipple, toast, showMessage, saveGame,
} from "./world.js";
import { input } from "./input.js";
import { initAudio, setIntensity, setMuted, isMuted, updateAudio, sfx } from "./audio.js";
import {
  buyUpgrade, buySpecialBait, cycleActiveBait, sellHaul, handlePanelClick,
} from "./panels.js";
import { SPOT_TABS } from "./hud.js";
import { UPGRADES } from "./config.js";

export function createGame(seed = null) {
  return createWorld(seed);
}

const SWEET_LO = 66;
const SWEET_HI = 84;

export function updateGame(world, dt) {
  world.time += dt;
  updateAmbient(world, dt);
  updateAudio(dt);
  setIntensity(world.mode === "fight" && world.fight
    ? 0.4 + (world.fight.tension / world.fight.tensionCap) * 0.6
    : 0);

  if (input.pressed("KeyM")) {
    setMuted(!isMuted());
    toast(world, isMuted() ? "Sound off." : "Sound on.");
  }
  if (input.pressed("KeyP") || (input.pressed("Escape") && !world.panel)) {
    if (world.mode !== "title") world.paused = !world.paused;
  }
  if (world.paused) return;

  if (world.mode !== "title") {
    updateClock(world, dt);
    updateVent(world, dt);
  }

  // Panels toggle from anywhere except mid-fight.
  if (input.pressed("KeyL") && world.mode !== "fight") {
    world.panel = world.panel === "log" ? null : "log";
  }
  if (input.pressed("KeyB") && world.mode !== "fight") {
    world.panel = world.panel === "shop" ? null : "shop";
  }
  if (input.pressed("Escape") && world.panel) world.panel = null;
  if (input.pressed("KeyQ") && world.mode !== "fight") cycleActiveBait(world);

  if (world.panel === "shop") {
    UPGRADES.forEach((upgrade, i) => {
      if (input.pressed(`Digit${i + 1}`)) buyUpgrade(world, upgrade.id);
    });
    SPECIAL_BAITS.forEach((bait, i) => {
      if (input.pressed(`Digit${i + 6}`)) buySpecialBait(world, bait.id);
    });
    if (input.pressed("Enter")) sellHaul(world);
    if (input.mouse.pressed) handlePanelClick(world, input.mouse.x, input.mouse.y);
    return;
  }
  if (world.panel === "log") return;

  switch (world.mode) {
    case "title":
      if (input.actionPressed()) {
        initAudio();
        world.mode = "aim";
        toast(world, "Hold SPACE to charge your cast. Watch for the vent!");
      }
      break;
    case "aim": updateAim(world, dt); break;
    case "charge": updateCharge(world, dt); break;
    case "cast": updateCast(world, dt); break;
    case "wait": updateWait(world, dt); break;
    case "bite": updateBite(world, dt); break;
    case "fight": updateFight(world, dt); break;
    case "caught":
      if (input.actionPressed() && world.time - world.caughtCard.at > 0.45) {
        world.mode = "aim";
        world.caughtCard = null;
      }
      break;
    default:
      world.mode = "aim";
  }
}

function updateAim(world, dt) {
  // Spot switching by tab click or 1-3.
  SPOTS.forEach((spot, i) => {
    const tab = SPOT_TABS[i];
    const clicked = input.mouse.pressed
      && input.mouse.x >= tab.x && input.mouse.x <= tab.x + tab.w
      && input.mouse.y >= tab.y && input.mouse.y <= tab.y + tab.h;
    if ((input.pressed(`Digit${i + 1}`) || clicked) && world.spotIndex !== i) {
      world.spotIndex = i;
      seedAmbient(world);
      splash(world, 700, SURFACE_Y, 14, 0.8);
      toast(world, `${spot.name} — ${spot.blurb}`);
      sfx.plop();
    }
  });
  // Charge starts on a fresh press only, so the SPACE that dismissed
  // the title (or the caught card) never bleeds into a weak cast.
  const clickedTab = input.mouse.pressed && input.mouse.y < 72 && input.mouse.x < 560;
  if (input.actionPressed() && !clickedTab) {
    initAudio();
    world.mode = "charge";
    world.power = 0;
    world.powerDir = 1;
  }
}

function updateCharge(world, dt) {
  world.power += world.powerDir * dt * 118;
  if (world.power >= 100) { world.power = 100; world.powerDir = -1; }
  if (world.power <= 0) { world.power = 0; world.powerDir = 1; }
  if (input.actionReleased()) releaseCast(world);
}

function releaseCast(world) {
  const power = world.power;
  const sweet = power >= SWEET_LO && power <= SWEET_HI;
  const rodBonus = world.upgrades.rod * 46;
  let landX = 452 + (power / 100) * (690 + rodBonus);
  if (world.weather === "breeze") landX += 42;
  if (world.weather === "squall") landX -= 30;
  landX = clamp(landX, 420, 1246);
  const zone = zoneAt(landX);
  const ventRush = world.vent.state === "erupting"
    && Math.abs(landX - world.vent.x) <= 72;

  // A special bait charge is spent on the cast, catch or not.
  let baitUsed = null;
  if (world.activeBait && world.baitStock[world.activeBait] > 0) {
    baitUsed = world.activeBait;
    world.baitStock[baitUsed] -= 1;
    if (world.baitStock[baitUsed] <= 0) world.activeBait = null;
  }

  world.castInfo = {
    landX, zone: zone.id, sweet, ventRush, baitUsed,
    prism: isPrismHour(world),
  };
  world.bobber = {
    x: 410, y: 168, landX, t: 0, fromX: 410, fromY: 168,
  };
  world.mode = "cast";
  sfx.cast();
  if (sweet) {
    showMessage(world, "SWEET SPOT!", "Perfect cast — the fish noticed.", "#5ff2b0", 1.5);
    sfx.perfectCast();
  } else if (ventRush) {
    showMessage(world, "VENT RUSH!", "Right in the bubbles!", "#ffb59d", 1.6);
  }
}

function updateCast(world, dt) {
  const bobber = world.bobber;
  bobber.t += dt / 0.72;
  const t = clamp(bobber.t, 0, 1);
  bobber.x = lerp(bobber.fromX, bobber.landX, t);
  bobber.y = lerp(bobber.fromY, SURFACE_Y, t) - Math.sin(t * Math.PI) * 128;
  if (bobber.t >= 1) {
    bobber.y = SURFACE_Y;
    splash(world, bobber.landX, SURFACE_Y, world.castInfo.ventRush ? 30 : 16,
      world.castInfo.ventRush ? 1.5 : 1);
    sfx.plop();
    beginWait(world);
  }
}

function beginWait(world) {
  const info = world.castInfo;
  let wait = 1.4 + world.rng() * 3.1;
  wait -= spotOf(world).biteBonus * 6;
  wait -= world.upgrades.bait * 0.32;
  if (info.sweet) wait *= 0.62;
  if (info.ventRush) wait *= 0.42;
  if (info.prism) wait *= 0.8;
  if ((world.phase === "night" || world.weather === "steam")) {
    wait *= 1.25 - world.upgrades.visor * 0.12;
  }
  world.waitTimer = clamp(wait, 0.55, 5.2);
  world.mode = "wait";

  // The fish that will bite already drifts in under the bobber.
  const species = rollBite({
    zone: info.zone,
    phase: world.phase,
    spot: spotOf(world).id,
    weather: world.weather,
    baitLevel: world.upgrades.bait,
    visorLevel: world.upgrades.visor,
    specialBait: info.baitUsed,
    prism: info.prism,
    ventRush: info.ventRush,
  }, world.rng);
  world.pendingSpecies = species;
  world.approach = {
    species,
    x: clamp(info.landX + (world.rng() < 0.5 ? -190 : 190), 430, 1240),
    y: SURFACE_Y + 58 + world.rng() * 40,
    size: 52 + species.rarity * 13,
    dir: 1,
  };
  world.approach.dir = world.approach.x < info.landX ? 1 : -1;
}

function updateWait(world, dt) {
  const approach = world.approach;
  if (approach) {
    const targetX = world.bobber.x - approach.dir * 34;
    approach.x += clamp(targetX - approach.x, -dt * 130, dt * 130);
    approach.y += clamp(SURFACE_Y + 42 - approach.y, -dt * 40, dt * 40);
  }
  world.waitTimer -= dt;
  if (world.waitTimer <= 0) {
    world.mode = "bite";
    world.biteWindow = world.castInfo.sweet ? 1.15 : 0.92;
    world.biteTimer = world.biteWindow;
    splash(world, world.bobber.x, SURFACE_Y, 12, 0.9);
    sfx.bite();
  }
}

function updateBite(world, dt) {
  world.biteTimer -= dt;
  if (input.actionPressed()) {
    const reaction = world.biteWindow - world.biteTimer;
    const hook = reaction < 0.34 ? "PERFECT" : reaction < 0.66 ? "GOOD" : "LATE";
    startFight(world, hook);
    return;
  }
  if (world.biteTimer <= 0) {
    world.mode = "aim";
    world.approach = null;
    showMessage(world, "It slipped away…", "Press SPACE the instant the ! pops.", "#dff6ff", 1.8);
    sfx.escape();
  }
}

function startFight(world, hook) {
  const species = world.pendingSpecies;
  const specimen = rollSpecimen(species, world.rng);
  const size = 118 + specimen.weight * 15 + species.rarity * 16;
  world.fight = {
    species,
    specimen,
    hook,
    size: clamp(size, 120, 300),
    stamina: 100,
    tension: hook === "PERFECT" ? 26 : 38,
    tensionCap: 100 + world.upgrades.line * 9,
    distance: clamp((world.castInfo.landX - 452) / 760, 0.3, 1),
    surgeDir: 0,
    surgeTimer: 1.6 + world.rng() * 1.8,
    counterTimer: 0,
    pos: null,
  };
  world.mode = "fight";
  world.approach = null;
  splash(world, world.bobber.x, SURFACE_Y, 22, 1.3);
  showMessage(world, hook === "PERFECT" ? "PERFECT HOOK!" : "Hooked!",
    `${species.name} on the line!`, hook === "PERFECT" ? "#ffe14d" : "#ffffff", 1.5);
  sfx.hook();
}

function updateFight(world, dt) {
  const fight = world.fight;
  const f = fight.species.fight;
  const reeling = input.actionHeld();

  if (reeling) {
    const reelPower = 0.16 + world.upgrades.reel * 0.045;
    fight.distance -= reelPower * dt * (1.15 - f.strength * 0.45);
    fight.stamina -= dt * (7.5 + world.upgrades.reel * 1.6) * (1.2 - f.stamina * 0.5);
    fight.tension += dt * (15 + f.strength * 21 - world.upgrades.reel * 2.6);
    if (world.rng() < dt * 7) splash(world, 486 + fight.distance * 500, SURFACE_Y, 3, 0.55);
  } else {
    fight.tension -= dt * 34;
    fight.distance += dt * 0.028 * f.dart;
    fight.stamina = Math.min(100, fight.stamina + dt * 1.1);
  }
  fight.tension = clamp(fight.tension, 4, fight.tensionCap + 6);
  fight.distance = clamp(fight.distance, 0, 1);

  // Counter-surges: the fish lunges left or right; answer with A/D,
  // a click on that side of the lake, or by holding the mouse in the
  // outer third on that side (so mouse-only players can reel and
  // counter without ever touching the keyboard).
  if (fight.surgeDir) {
    fight.counterTimer -= dt;
    const mouseLeft = (input.mouse.pressed && input.mouse.x < 640)
      || (input.mouse.down && input.mouse.x < 427);
    const mouseRight = (input.mouse.pressed && input.mouse.x >= 640)
      || (input.mouse.down && input.mouse.x > 853);
    const pressedLeft = input.pressed("KeyA") || input.pressed("ArrowLeft") || mouseLeft;
    const pressedRight = input.pressed("KeyD") || input.pressed("ArrowRight") || mouseRight;
    const correct = (fight.surgeDir < 0 && pressedLeft) || (fight.surgeDir > 0 && pressedRight);
    const wrong = (fight.surgeDir < 0 && pressedRight) || (fight.surgeDir > 0 && pressedLeft);
    if (correct) {
      fight.stamina -= 15;
      fight.tension = Math.max(8, fight.tension - 26);
      fight.distance = Math.max(0, fight.distance - 0.09);
      fight.surgeDir = 0;
      showMessage(world, "COUNTERED!", "The fish is winded.", "#5ff2b0", 1.1);
      sfx.counter();
      splash(world, 560 + fight.distance * 420, SURFACE_Y, 16, 1.1);
    } else if (wrong || fight.counterTimer <= 0) {
      fight.tension += 24 + f.surge * 14;
      fight.distance = Math.min(1, fight.distance + 0.1);
      fight.surgeDir = 0;
      showMessage(world, "SURGE!", "It tore line off the reel!", "#ff9d76", 1.1);
      sfx.surge();
    }
  } else {
    fight.surgeTimer -= dt;
    if (fight.surgeTimer <= 0 && fight.stamina > 12) {
      fight.surgeDir = world.rng() < 0.5 ? -1 : 1;
      fight.counterTimer = 0.95 - f.surge * 0.28;
      fight.surgeTimer = 2.1 + world.rng() * 2.2 - f.surge * 0.7;
      sfx.surge();
    }
  }

  if (fight.tension >= fight.tensionCap) {
    world.fight = null;
    world.mode = "aim";
    showMessage(world, "LINE SNAPPED!", "Ease off when the tension bar goes red.", "#ff8a8a", 2.2);
    sfx.snap();
    return;
  }
  if (fight.stamina <= 0 || fight.distance <= 0.02) {
    landCatch(world);
  }
}

function landCatch(world) {
  const fight = world.fight;
  const species = fight.species;
  const info = world.castInfo;
  let value = fight.specimen.value;
  if (info.prism) value = Math.round(value * PRISM_MULT);
  if (fight.hook === "PERFECT") value = Math.round(value * 1.2);

  const entry = world.log[species.id] ?? { count: 0, bestKg: 0, bestCm: 0 };
  const isNew = entry.count === 0;
  const isRecord = fight.specimen.weight > entry.bestKg;
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, fight.specimen.weight);
  entry.bestCm = Math.max(entry.bestCm, fight.specimen.lengthCm);
  world.log[species.id] = entry;

  world.haul.push({
    speciesId: species.id,
    weight: fight.specimen.weight,
    lengthCm: fight.specimen.lengthCm,
    value,
  });
  world.catchesToday += 1;
  world.totalCaught += 1;
  world.bestKg = Math.max(world.bestKg, fight.specimen.weight);

  // Quest progress pays out the moment it lands.
  const quest = QUESTS[world.quest.idx];
  if (!world.quest.done) {
    const catchInfo = {
      zone: info.zone,
      weight: fight.specimen.weight,
      rarityRank: species.rarity,
      hook: fight.hook,
      prism: info.prism,
      vent: info.ventRush,
    };
    if (quest.match(catchInfo)) {
      world.quest.progress += 1;
      if (world.quest.progress >= quest.goal) {
        world.quest.done = true;
        world.coins += quest.reward;
        toast(world, `Quest complete: ${quest.text} (+${quest.reward} coins)`);
        sfx.quest();
      }
    }
  }

  world.caughtCard = {
    species,
    specimen: fight.specimen,
    value,
    hook: fight.hook,
    prism: info.prism,
    vent: info.ventRush,
    isNew,
    isRecord,
    size: clamp(fight.size, 150, 290),
    at: world.time,
  };
  world.fight = null;
  world.mode = "caught";
  splash(world, 548, SURFACE_Y, 30, 1.5);
  sfx.caught(species.rarity);
  saveGame(world);
}

export { speciesById, specialBaitById };
