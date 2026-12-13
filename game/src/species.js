// Lantern Tide — the fourteen fish of the bay. Every species is original:
// name, silhouette, palette, habitat and fighting temperament. fishart.js
// turns the shape numbers below into a drawn fish; game.js turns the
// temperament numbers into a fight.

export const SPECIES = [
  {
    id: "sardine", name: "Lantern Sardine", rarity: 0,
    zones: ["shallows"], phases: ["dawn", "noon", "dusk"], spots: ["dock", "reef", "mangrove"],
    weightKg: [0.1, 0.5], valuePerKg: 26,
    body: "#bcd9ea", belly: "#eef7fc", fin: "#7fb2cc", stripe: "#ffd166",
    shape: { length: 1, height: 0.34, tail: 0.34, round: 0.4 }, pattern: "stripe",
    fight: { strength: 0.25, stamina: 0.3, surge: 0.2, dart: 0.3 },
    blurb: "Gathers under the dock lamps at dusk.",
  },
  {
    id: "perch", name: "Amber Perch", rarity: 0,
    zones: ["shallows", "reef"], phases: ["dawn", "noon", "dusk", "night"], spots: ["dock", "mangrove"],
    weightKg: [0.4, 1.6], valuePerKg: 30,
    body: "#e8a34c", belly: "#ffe3b3", fin: "#c97a2e", stripe: "#8a4f1d",
    shape: { length: 1, height: 0.52, tail: 0.3, round: 0.7 }, pattern: "bars",
    fight: { strength: 0.4, stamina: 0.45, surge: 0.3, dart: 0.35 },
    blurb: "A cheerful brawler for its size.",
  },
  {
    id: "mullet", name: "Silver Mullet", rarity: 0,
    zones: ["shallows"], phases: ["dawn", "noon"], spots: ["dock", "mangrove"],
    weightKg: [0.5, 2.0], valuePerKg: 24,
    body: "#c9d6dd", belly: "#f4f9fb", fin: "#93a9b4", stripe: "#5f7d8c",
    shape: { length: 1.15, height: 0.4, tail: 0.36, round: 0.5 }, pattern: "stripe",
    fight: { strength: 0.45, stamina: 0.5, surge: 0.45, dart: 0.6 },
    blurb: "Leaps first, thinks later.",
  },
  {
    id: "snapper", name: "Coral Snapper", rarity: 1,
    zones: ["reef"], phases: ["noon", "dusk"], spots: ["reef", "dock"],
    weightKg: [0.8, 3.2], valuePerKg: 44,
    body: "#e86a5e", belly: "#ffd9c9", fin: "#b63f34", stripe: "#fff1e0",
    shape: { length: 1, height: 0.56, tail: 0.34, round: 0.75 }, pattern: "spots",
    fight: { strength: 0.55, stamina: 0.55, surge: 0.5, dart: 0.4 },
    blurb: "Guards its coral head like a landlord.",
  },
  {
    id: "grouper", name: "Moss Grouper", rarity: 1,
    zones: ["reef", "deep"], phases: ["dusk", "night"], spots: ["reef", "mangrove"],
    weightKg: [1.5, 5.5], valuePerKg: 40,
    body: "#6f8f5a", belly: "#cfe0b8", fin: "#4c6b3a", stripe: "#39512a",
    shape: { length: 1.05, height: 0.6, tail: 0.3, round: 0.9 }, pattern: "blotch",
    fight: { strength: 0.7, stamina: 0.7, surge: 0.35, dart: 0.2 },
    blurb: "Slow, heavy, and deeply offended.",
  },
  {
    id: "trevally", name: "Dart Trevally", rarity: 1,
    zones: ["reef", "deep"], phases: ["dawn", "noon", "dusk"], spots: ["reef", "dock"],
    weightKg: [1.0, 4.0], valuePerKg: 48,
    body: "#4f9db8", belly: "#d8f2f7", fin: "#2e7089", stripe: "#ffe28a",
    shape: { length: 1.2, height: 0.46, tail: 0.42, round: 0.55 }, pattern: "stripe",
    fight: { strength: 0.65, stamina: 0.6, surge: 0.7, dart: 0.85 },
    blurb: "All muscle and sudden decisions.",
  },
  {
    id: "catfish", name: "Mangrove Catfish", rarity: 1,
    zones: ["shallows", "reef"], phases: ["dusk", "night"], spots: ["mangrove"],
    weightKg: [1.2, 4.5], valuePerKg: 38,
    body: "#7a6a8f", belly: "#cfc4de", fin: "#55476b", stripe: "#3e3352",
    shape: { length: 1.25, height: 0.44, tail: 0.32, round: 0.65 }, pattern: "plain",
    whiskers: true,
    fight: { strength: 0.6, stamina: 0.75, surge: 0.4, dart: 0.25 },
    blurb: "Whiskers first into every shadow.",
  },
  {
    id: "angelfish", name: "Emperor Angelfish", rarity: 2,
    zones: ["reef"], phases: ["noon", "dusk"], spots: ["reef"],
    weightKg: [0.6, 2.2], valuePerKg: 85,
    body: "#3f6fd8", belly: "#bcd4ff", fin: "#ffd166", stripe: "#ffe9a8",
    shape: { length: 0.9, height: 0.78, tail: 0.3, round: 0.95 }, pattern: "rings",
    fight: { strength: 0.5, stamina: 0.5, surge: 0.55, dart: 0.7 },
    blurb: "Wears the reef like a crown.",
  },
  {
    id: "tuna", name: "Bluefin Runner", rarity: 2,
    zones: ["deep"], phases: ["dawn", "noon"], spots: ["dock", "reef"],
    weightKg: [3.0, 9.0], valuePerKg: 62,
    body: "#2e5f9e", belly: "#dfeefb", fin: "#1d4068", stripe: "#9fd0e8",
    shape: { length: 1.35, height: 0.48, tail: 0.44, round: 0.6 }, pattern: "stripe",
    fight: { strength: 0.85, stamina: 0.85, surge: 0.8, dart: 0.6 },
    blurb: "A torpedo with opinions.",
  },
  {
    id: "eel", name: "Moon Eel", rarity: 2,
    zones: ["deep", "reef"], phases: ["night"], spots: ["mangrove", "reef"],
    weightKg: [0.8, 3.0], valuePerKg: 95,
    body: "#b8c9d9", belly: "#eef4fa", fin: "#8fb8d8", stripe: "#7fe0ff",
    shape: { length: 1.7, height: 0.3, tail: 0.22, round: 0.35 }, pattern: "glow",
    fight: { strength: 0.55, stamina: 0.65, surge: 0.65, dart: 0.9 },
    blurb: "Glows faintly when the moon is up.",
  },
  {
    id: "koi", name: "Golden Koi", rarity: 3,
    zones: ["shallows"], phases: ["dawn", "dusk"], spots: ["dock", "mangrove"],
    weightKg: [1.0, 3.5], valuePerKg: 160,
    body: "#f5b93f", belly: "#fff0c4", fin: "#e08a1e", stripe: "#fff7dd",
    shape: { length: 1.1, height: 0.5, tail: 0.48, round: 0.7 }, pattern: "spots",
    whiskers: true,
    fight: { strength: 0.6, stamina: 0.8, surge: 0.6, dart: 0.75 },
    blurb: "Old dock legend: luck follows it home.",
  },
  {
    id: "leviathan", name: "Lantern Leviathan", rarity: 4,
    zones: ["deep"], phases: ["night", "dusk"], spots: ["reef", "dock", "mangrove"],
    weightKg: [6.0, 14.0], valuePerKg: 220,
    body: "#274b73", belly: "#9fd0e8", fin: "#16324f", stripe: "#ffd166",
    shape: { length: 1.45, height: 0.58, tail: 0.5, round: 0.8 }, pattern: "glow",
    lantern: true,
    fight: { strength: 1, stamina: 1, surge: 0.9, dart: 0.7 },
    blurb: "Carries its own light into the deep.",
  },
  {
    // Gated legendary: only rides in on a breezy/rainy dawn or dusk,
    // unless a Golden Lure is shining on the hook.
    id: "aurora", name: "Aurora Sailfin", rarity: 4,
    zones: ["deep", "reef"], phases: ["dawn", "dusk"], spots: ["dock", "reef"],
    weightKg: [4.5, 10.5], valuePerKg: 260,
    body: "#6558c8", belly: "#e6dcff", fin: "#c95fa8", stripe: "#7fe8c9",
    shape: { length: 1.3, height: 0.72, tail: 0.46, round: 0.62 }, pattern: "glow",
    sail: true,
    gate: { weathers: ["breezy", "rain"], bait: "golden" },
    fight: { strength: 0.95, stamina: 0.92, surge: 0.85, dart: 0.8 },
    blurb: "Its sail catches colours the sky has not invented yet.",
  },
  {
    // Gated legendary: a rainy-night hunter of the mangrove shadows,
    // unless moon moths are fluttering on the line.
    id: "serpent", name: "Tideglass Serpent", rarity: 4,
    zones: ["deep", "reef"], phases: ["night"], spots: ["mangrove", "reef"],
    weightKg: [3.5, 9.0], valuePerKg: 300,
    body: "#9fd8d2", belly: "#f2fffb", fin: "#4fa8a0", stripe: "#c9a8ff",
    shape: { length: 1.85, height: 0.34, tail: 0.3, round: 0.4 }, pattern: "glow",
    whiskers: true,
    gate: { weathers: ["rain"], bait: "moon" },
    fight: { strength: 0.9, stamina: 0.88, surge: 0.75, dart: 0.95 },
    blurb: "Clear as blown glass, until it decides not to be.",
  },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);

// Pick which species bites, given where the bobber landed and the state
// of the bay. Rarity is exponentially unlikely; bait, weather and the
// lantern all tilt the odds toward the interesting end of the table.
export function rollBite(opts, rng) {
  const { zone, phase, spot, weather, baitLevel, lanternLevel } = opts;
  const specialBait = opts.specialBait ?? null;   // "golden" | "moon" | null
  const goldenHour = opts.goldenHour === true;
  // A gated legendary only enters the pool when its weather is blowing
  // or its matching special bait is on the hook.
  const gateOpen = (s) => !s.gate
    || s.gate.weathers.includes(weather)
    || s.gate.bait === specialBait;
  const pool = SPECIES.filter(
    (s) => s.zones.includes(zone) && s.phases.includes(phase)
      && s.spots.includes(spot) && gateOpen(s),
  );
  const candidates = pool.length
    ? pool
    : SPECIES.filter((s) => s.zones.includes(zone) && gateOpen(s));
  const weights = candidates.map((s) => {
    let w = Math.pow(0.42, s.rarity);
    w *= 1 + baitLevel * 0.55 * s.rarity;                    // better bait, rarer guests
    if (weather === "rain" && s.rarity >= 2) w *= 1.5;       // rain wakes the shy ones
    if (weather === "breezy" && s.zones.includes("shallows")) w *= 1.25;
    if (phase === "night") w *= 1 + lanternLevel * 0.3;      // lamp light draws a crowd
    if (goldenHour && s.rarity >= 2) w *= 1.9;               // honey light, bold fish
    if (specialBait && s.rarity >= 2) w *= 1.8;              // the good stuff, noticed
    if (s.gate && s.gate.bait === specialBait) w *= 1.8;     // it came for THIS bait
    if (s.gate && s.gate.weathers.includes(weather)) w *= 1.4;
    return w;
  });
  let total = weights.reduce((a, b) => a + b, 0);
  let roll = rng() * total;
  for (let i = 0; i < candidates.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return candidates[i];
  }
  return candidates[candidates.length - 1];
}

// A caught specimen: weight skewed toward the small end, length derived
// from weight so the logbook numbers always agree with each other.
export function rollSpecimen(species, rng) {
  const [lo, hi] = species.weightKg;
  const t = Math.pow(rng(), 1.6);
  const weight = lo + (hi - lo) * t;
  const lengthCm = Math.round(14 * Math.cbrt(weight) * species.shape.length * 2.1);
  const value = Math.max(2, Math.round(weight * species.valuePerKg * (0.9 + rng() * 0.25)));
  return { weight: Math.round(weight * 10) / 10, lengthCm, value };
}
