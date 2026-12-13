// Lantern Tide — the fishing state machine.
// title -> aim -> charge -> cast -> wait -> bite -> fight -> caught,
// with logbook/shop panels and pause layered on top. All timing windows,
// tension physics and rewards live here; render.js draws the result.

import {
  SURFACE_Y, ROD_TIP, SPOTS, UPGRADES, SPECIAL_BAITS, GOLDEN_MULT,
  isGoldenHour, zoneAt, clamp, lerp,
} from "./config.js";
import { rollBite, rollSpecimen, speciesById } from "./species.js";
import {
  createWorld, spotOf, advancePhase, toast, updateAmbient,
  addRipple, splash, saveGame,
} from "./world.js";
import { input } from "./input.js";
import { sfx, setAudioPhase, setIntensity, setMuted } from "./audio.js";
import { SPOT_TABS } from "./hud.js";
import {
  handlePanelClick, buyUpgrade, buySpecialBait, cycleActiveBait, sellHaul,
} from "./panels.js";

const PHASE_SECONDS = 170;      // real seconds per phase of day
const SWEET_SPOT = [0.6, 0.86]; // charge power that flies true

export function createGame(seed = null) {
  const world = createWorld(seed);
  Object.assign(world, {
    aimAngle: -0.72,          // radians, up and to the right
    power: 0,
    powerDir: 1,
    sweetCast: false,
    bobber: null,             // {x, y, vx, vy, landed}
    waitTimer: 0,
    biteTimer: 0,
    approachFish: null,       // shadow closing on the bobber
    pendingSpecies: null,
    fight: null,
    caughtCard: null,
    message: null,            // {text, sub, until, color}
    rodBend: 0,
    reelClickAcc: 0,
    castAnim: 0,              // 1 at launch, decays — drives the cast swing pose
    celebrateUntil: 0,        // angler fist-pump after a big catch
    leap: null,               // {species, t, fromX, size} celebration arc
  });
  setAudioPhase(world.phase);
  return world;
}

export function showMessage(world, text, sub = "", color = "#ffffff", seconds = 2.2) {
  world.message = { text, sub, color, until: world.time + seconds };
}

export function haulValue(world) {
  // Unsold fish only — sold ones stay in the logbook as history.
  return world.today.reduce((sum, c) => sum + (c.sold ? 0 : c.value), 0);
}
export function haulWeight(world) {
  return world.today.reduce((sum, c) => sum + c.weight, 0);
}

// --- top-level update ------------------------------------------------------

export function updateGame(world, dt) {
  world.time += dt;
  world.castAnim = Math.max(0, world.castAnim - dt * 2.4);
  updateAmbient(world, dt);
  if (world.leap) {
    world.leap.t += dt / 1.15;
    if (world.leap.t >= 1) world.leap = null;
  }

  if (input.pressed("KeyM")) {
    world.muted = !world.muted;
    setMuted(world.muted);
    toast(world, world.muted ? "Sound off" : "Sound on", 1.4);
  }

  if (world.mode === "title") {
    if (input.pressed("Enter") || input.mouse.pressed) {
      world.mode = "aim";
      toast(world, "Aim with the mouse — hold SPACE to charge your cast", 3.6);
    }
    return;
  }

  if (input.pressed("KeyP") || (input.pressed("Escape") && !world.panel)) {
    world.paused = !world.paused;
  }
  if (world.paused) return;

  // Panels freeze the fishing but keep the bay alive behind them.
  if (input.pressed("KeyL")) world.panel = world.panel === "log" ? null : "log";
  if (input.pressed("KeyB")) world.panel = world.panel === "shop" ? null : "shop";
  if (input.pressed("Escape")) world.panel = null;
  if (world.panel) {
    updatePanel(world);
    return;
  }

  handleSpotSwitch(world);
  if (input.pressed("KeyQ")) cycleActiveBait(world);
  if (input.pressed("KeyR")) restartDay(world);

  world.phaseClock += dt;
  if (world.phaseClock >= PHASE_SECONDS) {
    advancePhase(world);
    setAudioPhase(world.phase);
  }

  switch (world.mode) {
    case "aim": updateAim(world); break;
    case "charge": updateCharge(world, dt); break;
    case "cast": updateCast(world, dt); break;
    case "wait": updateWait(world, dt); break;
    case "bite": updateBite(world, dt); break;
    case "fight": updateFight(world, dt); break;
    case "caught": updateCaught(world, dt); break;
    default: break;
  }
  setIntensity(world.mode === "fight" ? 0.55 + world.fight.tension / 220 : 0);
}

function updatePanel(world) {
  if (world.panel === "shop") {
    for (let i = 0; i < UPGRADES.length; i++) {
      if (input.pressed(`Digit${i + 1}`)) buyUpgrade(world, UPGRADES[i].id);
    }
    for (let i = 0; i < SPECIAL_BAITS.length; i++) {
      if (input.pressed(`Digit${i + 6}`)) buySpecialBait(world, SPECIAL_BAITS[i].id);
    }
    if (input.pressed("KeyQ")) cycleActiveBait(world);
    if (input.pressed("KeyR") || input.pressed("Enter")) sellHaul(world);
  }
  if (input.mouse.pressed) handlePanelClick(world, input.mouse.x, input.mouse.y);
}

function handleSpotSwitch(world) {
  const busy = ["cast", "wait", "bite", "fight"].includes(world.mode);
  for (let i = 0; i < SPOTS.length; i++) {
    const tab = SPOT_TABS[i];
    const clicked = input.mouse.pressed
      && input.mouse.x >= tab.x && input.mouse.x <= tab.x + tab.w
      && input.mouse.y >= tab.y && input.mouse.y <= tab.y + tab.h;
    if ((input.pressed(`Digit${i + 1}`) || clicked) && world.spotIndex !== i) {
      if (busy) { toast(world, "Land this fish before moving spots", 1.8); return; }
      world.spotIndex = i;
      world.mode = "aim";
      world.bobber = null;
      toast(world, `${SPOTS[i].name} — ${SPOTS[i].blurb}`, 3);
      sfx.ripple();
    }
  }
}

function restartDay(world) {
  if (["cast", "wait", "bite", "fight"].includes(world.mode)) return;
  const sold = haulValue(world);
  if (sold > 0) world.coins += sold;
  world.today = [];
  world.combo = 0;
  world.phase = "dawn";
  world.phaseClock = 0;
  world.mode = "aim";
  world.bobber = null;
  setAudioPhase(world.phase);
  toast(world, sold > 0 ? `Haul sold for ${sold} coins — new dawn, same day` : "A fresh dawn over the bay");
  saveGame(world);
}

// --- aim, charge, cast ------------------------------------------------------

function updateAim(world) {
  const dx = input.mouse.x - ROD_TIP.x;
  const dy = input.mouse.y - ROD_TIP.y;
  if (dx > 30) world.aimAngle = clamp(Math.atan2(dy, dx), -1.25, -0.28);
  world.rodBend = lerp(world.rodBend, 0.12, 0.1);
  if (input.actionPressed()) {
    world.mode = "charge";
    world.power = 0;
    world.powerDir = 1;
  }
}

function updateCharge(world, dt) {
  const speed = 0.85 + world.upgrades.rod * 0.06;
  world.power += world.powerDir * speed * dt;
  if (world.power >= 1) { world.power = 1; world.powerDir = -1; }
  if (world.power <= 0) { world.power = 0; world.powerDir = 1; }
  world.rodBend = 0.15 + world.power * 0.75;
  if (input.actionReleased()) launchCast(world);
}

function launchCast(world) {
  const rodBonus = 1 + world.upgrades.rod * 0.16;
  const speed = (330 + world.power * 560) * rodBonus;
  world.sweetCast = world.power >= SWEET_SPOT[0] && world.power <= SWEET_SPOT[1];
  world.bobber = {
    x: ROD_TIP.x, y: ROD_TIP.y,
    vx: Math.cos(world.aimAngle) * speed,
    vy: Math.sin(world.aimAngle) * speed,
    landed: false,
  };
  world.mode = "cast";
  world.castAnim = 1;
  sfx.castWhoosh();
}

function updateCast(world, dt) {
  const b = world.bobber;
  b.vy += 640 * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  world.rodBend = lerp(world.rodBend, 0.2, dt * 6);
  if (b.y >= SURFACE_Y && b.vy > 0) {
    if (b.x < 372) {
      showMessage(world, "Too short!", "The bobber plopped onto the shallows by the dock.", "#ffd9a0");
      sfx.plop();
      world.bobber = null;
      world.mode = "aim";
      return;
    }
    b.y = SURFACE_Y;
    b.landed = true;
    world.mode = "wait";
    const zone = zoneAt(b.x);
    splash(world, b.x, SURFACE_Y, world.sweetCast ? 22 : 13, world.sweetCast ? 1.15 : 0.8);
    sfx.plop();
    if (world.sweetCast) showMessage(world, "Sweet cast!", `${zone.label} water — something will notice.`, "#a8f0c0", 1.6);
    scheduleBite(world, zone.id);
  }
  if (b.x > 1270) b.x = 1270;
}

function scheduleBite(world, zoneId) {
  const spot = SPOTS[world.spotIndex];
  let wait = 2.4 + world.rng() * 4.2;
  if (world.weather === "rain") wait *= 0.75;
  if (world.weather === "breezy") wait *= 1.15;
  if (world.phase === "night") wait *= 1.25 - world.upgrades.lantern * 0.16;
  if (world.sweetCast) wait *= 0.65;
  wait *= 1 - spot.biteBonus;
  world.waitTimer = wait;
  // A special bait spends one charge the moment the bobber lands; the
  // charge is what tilts this cast's bite table and opens gated pools.
  let specialBait = null;
  if (world.activeBait && (world.specialBaits[world.activeBait] ?? 0) > 0) {
    specialBait = world.activeBait;
    world.specialBaits[specialBait] -= 1;
    if (world.specialBaits[specialBait] <= 0) {
      toast(world, "That was the last of that special bait", 2.4);
      world.activeBait = null;
    }
    saveGame(world);
  }
  world.castBait = specialBait;
  world.pendingSpecies = rollBite({
    zone: zoneId,
    phase: world.phase,
    spot: spotOf(world),
    weather: world.weather,
    baitLevel: world.upgrades.bait,
    lanternLevel: world.upgrades.lantern,
    specialBait,
    goldenHour: isGoldenHour(world),
  }, world.rng);
  const fromLeft = world.rng() < 0.5;
  world.approachFish = {
    species: world.pendingSpecies,
    x: world.bobber.x + (fromLeft ? -260 : 260),
    y: SURFACE_Y + 46 + world.rng() * 40,
    dir: fromLeft ? 1 : -1,
    size: 52 + world.pendingSpecies.rarity * 16,
    wiggle: world.rng() * 6,
  };
}

// --- waiting and the bite ----------------------------------------------------

function updateWait(world, dt) {
  const b = world.bobber;
  b.y = SURFACE_Y + Math.sin(world.time * 2.4) * 2.2;
  world.rodBend = lerp(world.rodBend, 0.22, dt * 4);
  if (world.rng() < dt * 0.7) { addRipple(world, b.x, 0.5); sfx.ripple(); }

  const fish = world.approachFish;
  if (fish) {
    fish.wiggle += dt * 7;
    const targetX = b.x - fish.dir * 34;
    fish.x += clamp(targetX - fish.x, -1, 1) * Math.min(Math.abs(targetX - fish.x), 62 * dt);
    fish.y = lerp(fish.y, SURFACE_Y + 30, dt * 0.8);
  }

  if (input.actionPressed()) {
    // Striking at shadows: the fish bolts, the combo cools.
    showMessage(world, "Too soon!", "You yanked the bait away from a curious fish.", "#ffb3a0");
    splash(world, b.x, SURFACE_Y, 10, 0.7);
    sfx.escape();
    world.combo = 0;
    endAttempt(world);
    return;
  }

  world.waitTimer -= dt;
  if (world.waitTimer <= 0) {
    world.mode = "bite";
    world.biteTimer = 0;
    splash(world, b.x, SURFACE_Y, 16, 1);
    sfx.bite();
  }
}

function updateBite(world, dt) {
  world.biteTimer += dt;
  world.bobber.y = SURFACE_Y + 7 + Math.sin(world.time * 26) * 2;
  if (world.rng() < dt * 6) addRipple(world, world.bobber.x, 1.1);
  const fish = world.approachFish;
  if (fish) { fish.wiggle += dt * 16; fish.y = SURFACE_Y + 22; }

  if (input.actionPressed()) {
    const t = world.biteTimer;
    const grade = t <= 0.3 ? "PERFECT" : t <= 0.62 ? "Good" : "Late";
    startFight(world, grade);
    return;
  }
  if (world.biteTimer > 0.95) {
    showMessage(world, "It got away…", "The bobber settles. The fish tells its friends.", "#bcd4ea");
    sfx.escape();
    world.combo = 0;
    endAttempt(world);
  }
}

function endAttempt(world) {
  world.bobber = null;
  world.approachFish = null;
  world.pendingSpecies = null;
  world.mode = "aim";
}

// --- the reel fight ------------------------------------------------------------

function startFight(world, grade) {
  const species = world.pendingSpecies;
  const specimen = rollSpecimen(species, world.rng);
  const distance = clamp((world.bobber.x - 330) / 34, 7, 30);
  world.fight = {
    species,
    specimen,
    grade,
    zone: zoneAt(world.bobber.x).id,
    distance,
    startDistance: distance,
    tension: grade === "PERFECT" ? 34 : 46,
    stamina: 0.55 + species.fight.stamina * 0.45,
    fishX: world.bobber.x,
    fishY: SURFACE_Y + 44,
    fishDir: -1,
    wiggle: 0,
    surgeTimer: 1.1 + world.rng() * 0.9,
    surge: null,              // {kind: pull|dartL|dartR|dive, until}
    counter: null,            // {dir, until}
    snapTimer: 0,
    slackTimer: 0,
    jumpTimer: 2 + world.rng() * 3,
  };
  world.mode = "fight";
  world.approachFish = null;
  splash(world, world.bobber.x, SURFACE_Y, species.rarity >= 4 ? 52 : 26,
    species.rarity >= 4 ? 1.9 : 1.3);
  if (species.rarity >= 3) {
    // The selling moment gets a name: a floating banner over the fish.
    world.floatLabel = {
      text: species.rarity >= 4 ? `★ LEGENDARY ★` : "★ EPIC ★",
      sub: species.name,
      x: world.bobber.x, y: SURFACE_Y - 128,
      until: world.time + 3.4,
    };
    if (species.rarity >= 4) sfx.legendarySting();
  }
  if (grade === "PERFECT") {
    showMessage(world, "PERFECT HOOK!", "Value x1.5 if you land it.", "#ffd166", 1.7);
    sfx.hookPerfect();
  } else {
    showMessage(world, grade === "Good" ? "Hooked!" : "Late hook — hold on!", species.name, "#ffffff", 1.5);
  }
  sfx.splash(true);
}

function updateFight(world, dt) {
  const f = world.fight;
  const spec = f.species.fight;
  const reelLevel = world.upgrades.reel;
  const lineLevel = world.upgrades.line;
  f.wiggle += dt * (7 + spec.dart * 5);
  const holding = input.actionHeld();

  // Fish behaviour: schedule surges, telegraph darts as counter prompts.
  f.surgeTimer -= dt;
  if (!f.surge && f.surgeTimer <= 0) {
    const roll = world.rng();
    let kind = "pull";
    if (roll < 0.34 * spec.dart + 0.12) kind = world.rng() < 0.5 ? "dartL" : "dartR";
    else if (roll > 0.82) kind = "dive";
    f.surge = { kind, until: world.time + (kind === "dive" ? 1.1 : 0.85) };
    if (kind === "dartL" || kind === "dartR") {
      f.counter = { dir: kind === "dartL" ? -1 : 1, until: world.time + 0.95 };
    }
    f.surgeTimer = (1.5 + world.rng() * 1.4) / (0.6 + spec.surge);
    if (f.stamina < 0.3) f.surgeTimer *= 1.7; // a tired fish rests
  }
  if (f.surge && world.time > f.surge.until) f.surge = null;

  // Counter input: match the dart direction to steal its momentum.
  if (f.counter) {
    const pressedLeft = input.pressed("KeyA") || input.pressed("ArrowLeft");
    const pressedRight = input.pressed("KeyD") || input.pressed("ArrowRight");
    if (pressedLeft || pressedRight) {
      const dir = pressedLeft ? -1 : 1;
      if (dir === f.counter.dir) {
        f.tension = clamp(f.tension - 17, 0, 100);
        f.stamina = clamp(f.stamina - 0.09, 0, 1);
        showMessage(world, "Countered!", "", "#a8f0c0", 0.8);
        sfx.ripple();
      } else {
        f.tension = clamp(f.tension + 13, 0, 100);
        showMessage(world, "Wrong way!", "", "#ffb3a0", 0.8);
      }
      f.counter = null;
    } else if (world.time > f.counter.until) {
      f.tension = clamp(f.tension + 10, 0, 100);
      f.counter = null;
    }
  }

  // Tension physics. Holding winds line in but loads the rod; surges
  // spike the load; releasing bleeds tension while the fish recovers
  // a little distance. Reel upgrades steady the whole system.
  const fishPower = spec.strength * (0.35 + f.stamina * 0.85);
  let tensionDelta = -26 - reelLevel * 5;                    // natural bleed
  if (holding) tensionDelta += 30 + fishPower * 34 - reelLevel * 4;
  if (f.surge?.kind === "pull") tensionDelta += 26 * fishPower + 8;
  if (f.surge?.kind === "dive") tensionDelta += holding ? 30 : 4;
  if (f.surge?.kind === "dartL" || f.surge?.kind === "dartR") tensionDelta += 12;
  f.tension = clamp(f.tension + tensionDelta * dt, 0, 100);

  if (holding) {
    const windRate = (2.1 + reelLevel * 0.55) * (1.25 - f.stamina * 0.75);
    f.distance -= windRate * dt * (f.tension > 88 ? 0.35 : 1);
    f.stamina = clamp(f.stamina - dt * (0.028 + (f.tension > 45 && f.tension < 85 ? 0.035 : 0)), 0, 1);
    world.reelClickAcc += dt * (6 + f.tension * 0.14);
    if (world.reelClickAcc > 1) { world.reelClickAcc = 0; sfx.reelClick(f.tension); }
  } else {
    f.distance += dt * fishPower * (f.surge ? 2.4 : 0.55);
    f.stamina = clamp(f.stamina + dt * 0.012, 0, 1);
  }

  // Fish position follows distance; it thrashes near the surface when close.
  const targetX = 356 + f.distance * 31;
  f.fishX = lerp(f.fishX, targetX, dt * 3.2);
  const dartOffset = f.surge?.kind === "dartL" ? -46 : f.surge?.kind === "dartR" ? 46 : 0;
  f.fishX += dartOffset * dt * 2.2;
  const depth = f.surge?.kind === "dive" ? 150 : 52 + Math.sin(world.time * 1.7) * 16;
  f.fishY = lerp(f.fishY, SURFACE_Y + depth, dt * 2.4);
  f.fishDir = f.distance > 4 ? 1 : -1;
  world.rodBend = 0.25 + f.tension / 130;

  f.jumpTimer -= dt;
  if (f.jumpTimer <= 0 && f.distance < 13) {
    f.jumpTimer = 2.4 + world.rng() * 3;
    const grand = f.species.rarity >= 3;
    splash(world, f.fishX, SURFACE_Y, grand ? 58 : 24, grand ? 2 : 1.25);
    sfx.splash(grand);
    world.leap = {
      species: f.species, t: 0, fromX: f.fishX, toX: f.fishX + 40,
      size: fishSizeFor(f) * (grand ? 1.18 : 1), fight: true, grand,
    };
    if (grand) {
      world.floatLabel = {
        text: f.species.rarity >= 4 ? "★ LEGENDARY ★" : "★ EPIC ★",
        sub: f.species.name,
        x: f.fishX, y: SURFACE_Y - 150,
        until: world.time + 2.6,
      };
    }
  }

  // Failure states need sustained abuse, not a single bad frame.
  const snapLimit = 0.55 + lineLevel * 0.35;
  f.snapTimer = f.tension >= 97 ? f.snapTimer + dt : Math.max(0, f.snapTimer - dt * 2);
  f.slackTimer = f.tension <= 4 && !holding ? f.slackTimer + dt : 0;
  if (f.snapTimer > snapLimit) return loseFish(world, "The line snapped!", "Ease off when the meter screams red.");
  if (f.slackTimer > 1.7) return loseFish(world, "It slipped the hook…", "Keep some tension on the line.");
  if (f.distance > f.startDistance + 13) return loseFish(world, "It ran to the deep…", "Wind in during the quiet moments.");

  if (f.distance <= 1.1 || (f.stamina <= 0 && f.distance <= 3.2)) landFish(world);
}

export function fishSizeFor(fight) {
  return 62 + Math.min(90, fight.specimen.weight * 11) + fight.species.rarity * 7;
}

function loseFish(world, title, sub) {
  showMessage(world, title, sub, "#ffb3a0", 2.6);
  splash(world, world.fight.fishX, SURFACE_Y, 18, 1);
  sfx.lineSnap();
  world.combo = 0;
  world.fight = null;
  endAttempt(world);
}

function landFish(world) {
  const f = world.fight;
  world.combo += 1;
  world.bestCombo = Math.max(world.bestCombo, world.combo);
  const comboMult = 1 + Math.min(0.5, (world.combo - 1) * 0.1);
  const hookMult = f.grade === "PERFECT" ? 1.5 : 1;
  const golden = isGoldenHour(world);
  const goldenMult = golden ? GOLDEN_MULT : 1;
  const value = Math.round(f.specimen.value * comboMult * hookMult * goldenMult);
  const record = world.records[f.species.id] || 0;
  const isRecord = f.specimen.weight > record;
  if (isRecord) world.records[f.species.id] = f.specimen.weight;

  const caught = {
    speciesId: f.species.id,
    weight: f.specimen.weight,
    lengthCm: f.specimen.lengthCm,
    value,
    zone: f.zone,
    hook: f.grade,
    golden,
    bait: world.castBait ?? null,
  };
  world.today.push(caught);
  world.lifetimeCaught += 1;
  world.caughtCard = {
    ...caught, species: f.species, isRecord,
    combo: world.combo, comboMult, hookMult, goldenMult,
  };
  const grand = f.species.rarity >= 3 || isRecord;
  world.leap = {
    species: f.species, t: 0, fromX: f.fishX, toX: 300,
    size: fishSizeFor(f), grand,
  };
  splash(world, f.fishX, SURFACE_Y, grand ? 64 : 34, grand ? 2 : 1.5);
  if (grand || f.specimen.weight >= 4) world.celebrateUntil = world.time + 2.6;
  sfx.fanfare(f.species.rarity);
  if (golden) sfx.goldenChime();
  world.fight = null;
  world.bobber = null;
  world.mode = "caught";

  // Quest progress pays out immediately, in coins.
  if (world.quest && !world.questDone) {
    const probe = { ...caught, rarityRank: f.species.rarity };
    if (world.quest.match(probe)) {
      world.quest.progress += 1;
      if (world.quest.progress >= world.quest.goal) {
        world.questDone = true;
        world.coins += world.quest.reward;
        toast(world, `Quest complete: ${world.quest.text} (+${world.quest.reward} coins)`, 4);
        sfx.coin();
      }
    }
  }
  saveGame(world);
}

function updateCaught(world, dt) {
  world.rodBend = lerp(world.rodBend, 0.3, dt * 3);
  if (input.actionPressed() || input.pressed("Enter")) {
    world.caughtCard = null;
    world.mode = "aim";
    // A landed fish moves the sun along.
    world.phaseClock += 46;
    if (world.phaseClock >= PHASE_SECONDS) {
      advancePhase(world);
      setAudioPhase(world.phase);
    }
  }
}

export { speciesById };
