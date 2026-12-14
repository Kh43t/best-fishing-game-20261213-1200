// CALDERA CATCH — shared constants for a bright crater-lake fishing game.
// Geometry, phase palettes, spots, gear, baits and quests live here so the
// painters and the state machine can stay declarative.

export const VIEW = { width: 1280, height: 720 };
export const SURFACE_Y = 338;
export const PIER = { deckY: 322, deckEndX: 372, anglerX: 252 };

// Where the bobber lands decides the habitat, and the habitat decides
// which species are even allowed to bite.
export const ZONES = [
  { id: "shelf", label: "Mineral Shelf", minX: 392, maxX: 660 },
  { id: "slope", label: "Crystal Slope", minX: 660, maxX: 960 },
  { id: "abyss", label: "Caldera Deep", minX: 960, maxX: 1252 },
];

export function zoneAt(x) {
  for (const zone of ZONES) if (x < zone.maxX) return zone;
  return ZONES[ZONES.length - 1];
}

// Four bright phases. Even the night is deep teal with a fat white moon —
// this lake stays cyan and coral around the clock.
export const PHASES = ["morning", "noon", "afternoon", "night"];
export const PHASE_LABEL = {
  morning: "First Light",
  noon: "High Noon",
  afternoon: "Coral Afternoon",
  night: "Starlit Night",
};
export const PHASE_SECONDS = 105;

export const PALETTES = {
  morning: {
    skyTop: "#57c8f2", skyMid: "#a8ecff", skyLow: "#fff6d8",
    sun: "#fff7c4", sunX: 1052, sunY: 118, sunR: 44,
    cliffFar: "#e9e2cf", cliffNear: "#f7f1de", cliffShade: "#b9c9bd",
    waterTop: "#3fe0d4", waterMid: "#12b5c9", waterDeep: "#06708f",
    floor: "#f2e7c8", sparkle: "rgba(255,255,240,0.95)",
    cloud: "rgba(255,255,255,0.95)", stars: 0, rays: 0.5,
  },
  noon: {
    skyTop: "#1fb6f5", skyMid: "#7fe3ff", skyLow: "#e8fbff",
    sun: "#fffde8", sunX: 1120, sunY: 84, sunR: 52,
    cliffFar: "#ded3b8", cliffNear: "#fff8e6", cliffShade: "#a8bfb2",
    waterTop: "#2fe8dc", waterMid: "#08aec6", waterDeep: "#055f86",
    floor: "#f7ecc9", sparkle: "rgba(255,255,255,1)",
    cloud: "rgba(255,255,255,0.98)", stars: 0, rays: 0.85,
  },
  afternoon: {
    skyTop: "#3aa7e8", skyMid: "#9fe0f2", skyLow: "#ffe3c2",
    sun: "#ffe9a8", sunX: 1148, sunY: 168, sunR: 48,
    cliffFar: "#e3d3b4", cliffNear: "#fdf0d4", cliffShade: "#b3bfae",
    waterTop: "#35d8c8", waterMid: "#0aa3b8", waterDeep: "#065a80",
    floor: "#f2e2ba", sparkle: "rgba(255,246,214,0.95)",
    cloud: "rgba(255,250,240,0.95)", stars: 0, rays: 0.65,
  },
  night: {
    skyTop: "#07304f", skyMid: "#0d5a74", skyLow: "#12809a",
    sun: "#f6fbff", sunX: 1096, sunY: 96, sunR: 40,
    cliffFar: "#33566b", cliffNear: "#476b7d", cliffShade: "#223f52",
    waterTop: "#0e8aa8", waterMid: "#076b8c", waterDeep: "#043d63",
    floor: "#9db3a4", sparkle: "rgba(190,245,255,0.9)",
    cloud: "rgba(120,190,210,0.5)", stars: 1, rays: 0.3,
  },
};

export const WEATHERS = ["clear", "breeze", "steam", "squall"];
export const WEATHER_LABEL = {
  clear: "Clear",
  breeze: "Crater breeze",
  steam: "Steam fog",
  squall: "Rain squall",
};

// Three spots around the crater rim. Each re-skins the backdrop and
// re-weights which fish show up.
export const SPOTS = [
  {
    id: "terrace", name: "White Terraces", short: "Terraces", key: "1",
    blurb: "Stepped mineral pools, gentle shelf fish.",
    seed: 17, prop: "terraces", biteBonus: 0,
  },
  {
    id: "deep", name: "Turquoise Deep", short: "The Deep", key: "2",
    blurb: "Open cyan water over the old vent throat.",
    seed: 53, prop: "spires", biteBonus: 0.07,
  },
  {
    id: "fumarole", name: "Fumarole Shore", short: "Fumaroles", key: "3",
    blurb: "Steam jets, sulfur crust, strange hunters.",
    seed: 91, prop: "vents", biteBonus: 0.05,
  },
];

// Five gear tracks, three paid levels each on top of the starter kit.
export const UPGRADES = [
  { id: "rod", name: "Carbon Rod", icon: "rod", effect: "Cast farther into the Caldera Deep", prices: [70, 160, 340] },
  { id: "reel", name: "Turbo Reel", icon: "reel", effect: "Faster winding, calmer tension", prices: [60, 140, 300] },
  { id: "line", name: "Braided Line", icon: "line", effect: "Tougher line before it snaps", prices: [55, 130, 280] },
  { id: "bait", name: "Mineral Bait", icon: "bait", effect: "Rarer fish come to investigate", prices: [65, 150, 320] },
  { id: "visor", name: "Prism Visor", icon: "visor", effect: "Sharper bites in steam and at night", prices: [50, 120, 260] },
];

export const BAIT_NAMES = ["Lake shrimp", "Sulfur worms", "Crystal grubs", "Prism paste"];

// Special baits: pricey, only two casts each, and the reliable key to a
// gated legendary. Otherwise a legendary needs its weather AND an
// erupting vent under the bobber at the same time.
export const SPECIAL_BAITS = [
  {
    id: "prism", name: "Prism Pearl", icon: "pearl",
    effect: "2 casts: rare fish swarm · calls the Caldera Crownfish",
    price: 340, charges: 2, rareBoost: 2.4,
  },
  {
    id: "sulfur", name: "Sulfur Moth Jar", icon: "jar",
    effect: "2 casts: deep hunters rise · calls the Obsidian Emperor",
    price: 380, charges: 2, rareBoost: 2.1,
  },
];

export const specialBaitById = (id) => SPECIAL_BAITS.find((b) => b.id === id);

// Prism Hour: the first stretch of First Light and Coral Afternoon, when
// spray over the terraces splits into a visible rainbow. Catches pay
// half again and rare fish feed boldly.
export const PRISM_SECONDS = 45;
export const PRISM_MULT = 1.5;
export function isPrismHour(world) {
  if (world.prismForced) return true;
  const prismPhase = world.phase === "morning" || world.phase === "afternoon";
  return prismPhase && (world.phaseClock ?? 0) < PRISM_SECONDS;
}

// Mineral Market: buyers at the rim pay different rates by phase, so
// WHEN you sell the haul is a real decision. A rain squall scares off
// the other anglers and nudges prices up.
export const MARKET_BY_PHASE = { morning: 1.0, noon: 1.25, afternoon: 1.45, night: 0.85 };
export function marketMult(world) {
  let mult = MARKET_BY_PHASE[world.phase] ?? 1;
  if (world.weather === "squall") mult += 0.2;
  return Math.round(mult * 100) / 100;
}

// Crater Forecast: weather and vent temper for every (day, phase) come
// from one deterministic schedule, and the world actually plays that
// schedule — advancePhase reads its weather from here and the vent
// cycle takes its eruption tempo from the forecast vent level. So the
// three-phase almanac in the HUD is a true forecast, not decoration:
// sell into a forecast market peak, save special bait for a forecast
// Vent Rush-prone phase, plan the legendary hunt around its weather.
export const VENT_LEVEL_LABEL = ["Calm vent", "Bubbling vent", "Vent Rush-prone"];
export function phaseForecast(day, phase) {
  const idx = PHASES.indexOf(phase);
  const rng = makeRng((day * 2654435761 + idx * 40503 + 20261214) >>> 0);
  const roll = rng();
  const weather = roll < 0.52 ? "clear" : roll < 0.72 ? "breeze" : roll < 0.88 ? "steam" : "squall";
  const ventRoll = rng();
  const ventLevel = ventRoll < 0.3 ? 0 : ventRoll < 0.68 ? 1 : 2;
  let market = MARKET_BY_PHASE[phase] ?? 1;
  if (weather === "squall") market += 0.2;
  return {
    day, phase, weather, ventLevel,
    market: Math.round(market * 100) / 100,
    prism: phase === "morning" || phase === "afternoon",
  };
}

// The next `count` phases after the world's current one, day rollover
// included — exactly what the HUD almanac strip displays.
export function craterForecast(world, count = 3) {
  const out = [];
  let day = world.day;
  let idx = PHASES.indexOf(world.phase);
  for (let i = 0; i < count; i++) {
    idx += 1;
    if (idx >= PHASES.length) { idx = 0; day += 1; }
    out.push(phaseForecast(day, PHASES[idx]));
  }
  return out;
}

// One quest is dealt each morning and pays out the moment it lands.
export const QUESTS = [
  { id: "slope3", text: "Catch 3 Crystal Slope fish", goal: 3, reward: 100, match: (c) => c.zone === "slope" },
  { id: "heavy", text: "Land a fish over 4 kg", goal: 1, reward: 130, match: (c) => c.weight >= 4 },
  { id: "five", text: "Catch 5 fish today", goal: 5, reward: 90, match: () => true },
  { id: "rare", text: "Catch a rare or better fish", goal: 1, reward: 160, match: (c) => c.rarityRank >= 2 },
  { id: "deep2", text: "Catch 2 Caldera Deep fish", goal: 2, reward: 120, match: (c) => c.zone === "abyss" },
  { id: "perfect", text: "Land a PERFECT hook catch", goal: 1, reward: 110, match: (c) => c.hook === "PERFECT" },
  { id: "prism2", text: "Land 2 fish in Prism Hour", goal: 2, reward: 150, match: (c) => c.prism === true },
  { id: "vent2", text: "Land 2 fish in a Vent Rush", goal: 2, reward: 170, match: (c) => c.vent === true },
  { id: "legend", text: "Land a legendary fish", goal: 1, reward: 400, match: (c) => c.rarityRank >= 4 },
];

export const RARITY = [
  { id: "common", label: "Common", color: "#dff6ff" },
  { id: "uncommon", label: "Uncommon", color: "#5ff2b0" },
  { id: "rare", label: "Rare", color: "#4fd2ff" },
  { id: "epic", label: "Epic", color: "#ff8ae2" },
  { id: "legendary", label: "Legendary", color: "#ffe14d" },
];

// mulberry32: tiny deterministic RNG so staged screenshots and ambient
// scenery are identical on every load.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
