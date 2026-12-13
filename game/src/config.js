// Lantern Tide — shared constants: frame geometry, day palettes, spots,
// upgrades and daily quests. Everything visual or numeric that more than
// one module needs lives here so the rest of the code stays declarative.

export const VIEW = { width: 1280, height: 720 };
export const SURFACE_Y = 302;          // waterline, in canvas pixels
export const DOCK = { deckY: 288, deckEndX: 348, anglerX: 268 };
export const ROD_TIP = { x: 336, y: 196 };

// Cast landing zones, by bobber x. Distance picks the habitat, and the
// habitat picks which species can bite.
export const ZONES = [
  { id: "shallows", label: "Shallows", minX: 380, maxX: 640 },
  { id: "reef", label: "Reef", minX: 640, maxX: 940 },
  { id: "deep", label: "Deep", minX: 940, maxX: 1260 },
];

export function zoneAt(x) {
  for (const zone of ZONES) if (x < zone.maxX) return zone;
  return ZONES[ZONES.length - 1];
}

// One palette per phase of day. render.js lerps nothing — phases snap at
// catch boundaries, but every colour below was picked to read well in a
// small contact-sheet thumbnail: warm sky, teal water, dark dock.
export const PHASES = ["dawn", "noon", "dusk", "night"];
export const PHASE_LABEL = { dawn: "Dawn", noon: "Noon", dusk: "Dusk", night: "Night" };

export const PALETTES = {
  dawn: {
    skyTop: "#7fb2e5", skyMid: "#f7c8a0", skyLow: "#ffe3b3",
    sun: "#fff3c4", sunY: 238, sunR: 34,
    hillFar: "#6d8fb8", hillNear: "#4a6d94",
    waterTop: "#3fa7b8", waterMid: "#1f7d99", waterDeep: "#0e4d6e",
    sand: "#d9c08a", sparkle: "rgba(255,240,200,0.85)",
    lantern: 0.55, stars: 0, cloud: "rgba(255,244,230,0.9)",
  },
  noon: {
    skyTop: "#3d9be9", skyMid: "#8fd0f5", skyLow: "#dff4ff",
    sun: "#fffbe0", sunY: 92, sunR: 40,
    hillFar: "#7fae9e", hillNear: "#4f8474",
    waterTop: "#35b6c9", waterMid: "#17809e", waterDeep: "#0a5578",
    sand: "#e8d29c", sparkle: "rgba(255,255,255,0.9)",
    lantern: 0.15, stars: 0, cloud: "rgba(255,255,255,0.95)",
  },
  dusk: {
    skyTop: "#3b3f7d", skyMid: "#c65d7b", skyLow: "#ffb35c",
    sun: "#ffd98a", sunY: 272, sunR: 46,
    hillFar: "#5b4a7d", hillNear: "#3d3159",
    waterTop: "#2e7f9e", waterMid: "#175d80", waterDeep: "#0a3a5c",
    sand: "#c9a86f", sparkle: "rgba(255,205,130,0.95)",
    lantern: 1, stars: 0.25, cloud: "rgba(255,190,160,0.75)",
  },
  night: {
    skyTop: "#0a1430", skyMid: "#16264d", skyLow: "#274069",
    sun: "#f4f0dc", sunY: 104, sunR: 30,
    hillFar: "#1c2c4d", hillNear: "#12203a",
    waterTop: "#175d7d", waterMid: "#0d4066", waterDeep: "#062845",
    sand: "#8a7a55", sparkle: "rgba(210,230,255,0.8)",
    lantern: 1, stars: 1, cloud: "rgba(40,60,100,0.6)",
  },
};

export const WEATHERS = ["clear", "breezy", "rain"];
export const WEATHER_LABEL = { clear: "Clear", breezy: "Breezy", rain: "Light rain" };

// Three fishing spots. Each re-skins the backdrop (hill shapes, props)
// and re-weights the species table.
export const SPOTS = [
  {
    id: "dock", name: "Lantern Dock", short: "Lantern Dock", key: "1",
    blurb: "Warm lamps, calm water, forgiving fish.",
    hillSeed: 11, prop: "lanterns", biteBonus: 0,
  },
  {
    id: "reef", name: "Dusk Reef", short: "Dusk Reef", key: "2",
    blurb: "Coral heads and bigger, prouder fish.",
    hillSeed: 47, prop: "coral", biteBonus: 0.08,
  },
  {
    id: "mangrove", name: "Mangrove Mouth", short: "Mangrove", key: "3",
    blurb: "Roots, shade and strange night hunters.",
    hillSeed: 83, prop: "mangrove", biteBonus: 0.05,
  },
];

// Five upgrade tracks, four levels each (level 0 = starter gear).
// `effect` is shown verbatim in the shop so prices never feel arbitrary.
export const UPGRADES = [
  {
    id: "rod", name: "Rod", icon: "rod",
    effect: "Cast farther into the deep zone",
    prices: [60, 140, 300],
  },
  {
    id: "reel", name: "Reel", icon: "reel",
    effect: "Steadier tension, faster winding",
    prices: [50, 120, 260],
  },
  {
    id: "line", name: "Line", icon: "line",
    effect: "Tougher line, slower to snap",
    prices: [45, 110, 240],
  },
  {
    id: "bait", name: "Bait", icon: "bait",
    effect: "Rarer fish come to investigate",
    prices: [55, 130, 280],
  },
  {
    id: "lantern", name: "Lantern", icon: "lantern",
    effect: "Brighter dock, better night bites",
    prices: [40, 100, 220],
  },
];

export const BAIT_NAMES = ["Worms", "Shrimp", "Glow grubs", "Moon moths"];

// Special baits are consumable charges, bought in the shop and equipped
// with Q. Each one tilts the bite table hard toward rare fish and is the
// only calm-weather key to one gated legendary species (see species.js).
export const SPECIAL_BAITS = [
  {
    id: "golden", name: "Golden Lure", icon: "lure",
    effect: "3 casts: rare fish swarm · calls the Aurora Sailfin",
    price: 170, charges: 3, rareBoost: 2.6,
  },
  {
    id: "moon", name: "Moon Moth Jar", icon: "jar",
    effect: "3 casts: night hunters rise · calls the Tideglass Serpent",
    price: 190, charges: 3, rareBoost: 2.2,
  },
];

export const specialBaitById = (id) => SPECIAL_BAITS.find((b) => b.id === id);

// Golden hour: the first stretch of dawn and dusk, when the light turns
// to honey. Catches landed inside the window pay half again as much and
// rare fish feed boldly. phaseClock is seconds into the current phase.
export const GOLDEN_SECONDS = 55;
export const GOLDEN_MULT = 1.5;
export function isGoldenHour(world) {
  if (world.goldenForced) return true;
  const goldenPhase = world.phase === "dawn" || world.phase === "dusk";
  return goldenPhase && (world.phaseClock ?? 0) < GOLDEN_SECONDS;
}

// Daily quests: one is dealt each morning, paid out the moment it lands.
export const QUESTS = [
  { id: "reef3", text: "Catch 3 reef fish", goal: 3, reward: 90, match: (c) => c.zone === "reef" },
  { id: "heavy", text: "Land a fish over 4 kg", goal: 1, reward: 120, match: (c) => c.weight >= 4 },
  { id: "five", text: "Catch 5 fish today", goal: 5, reward: 80, match: () => true },
  { id: "rare", text: "Catch a rare or better fish", goal: 1, reward: 150, match: (c) => c.rarityRank >= 2 },
  { id: "deep2", text: "Catch 2 deep-water fish", goal: 2, reward: 110, match: (c) => c.zone === "deep" },
  { id: "perfect", text: "Land a PERFECT hook catch", goal: 1, reward: 100, match: (c) => c.hook === "PERFECT" },
  { id: "golden2", text: "Land 2 fish in golden hour", goal: 2, reward: 140, match: (c) => c.golden === true },
  { id: "legend", text: "Land a legendary fish", goal: 1, reward: 300, match: (c) => c.rarityRank >= 4 },
];

export const RARITY = [
  { id: "common", label: "Common", color: "#b8d4e8" },
  { id: "uncommon", label: "Uncommon", color: "#7fe0a8" },
  { id: "rare", label: "Rare", color: "#6fc3ff" },
  { id: "epic", label: "Epic", color: "#d79bff" },
  { id: "legendary", label: "Legendary", color: "#ffd166" },
];

// Small deterministic RNG (mulberry32) so staged screenshots and ambient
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
