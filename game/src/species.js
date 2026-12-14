// CALDERA CATCH — the eighteen fish of the crater lake. Names,
// silhouettes, palettes, habitats and temperaments are all original.
// fishart.js turns the shape numbers into a drawn fish; game.js turns
// the fight numbers into a struggle.

export const SPECIES = [
  {
    id: "guppy", name: "Opal Guppy", rarity: 0,
    zones: ["shelf"], phases: ["morning", "noon", "afternoon"],
    spots: ["terrace", "deep", "fumarole"],
    weightKg: [0.1, 0.5], valuePerKg: 30,
    body: "#bdf3ff", belly: "#ffffff", fin: "#ff9d76", stripe: "#ff6b9d",
    shape: { length: 0.95, height: 0.36, tail: 0.5, round: 0.45 }, pattern: "spots",
    fight: { strength: 0.22, stamina: 0.28, surge: 0.2, dart: 0.4 },
    blurb: "A living opal with a coral tail.",
  },
  {
    id: "barb", name: "Sulfur Barb", rarity: 0,
    zones: ["shelf", "slope"], phases: ["morning", "noon", "afternoon", "night"],
    spots: ["terrace", "fumarole"],
    weightKg: [0.4, 1.7], valuePerKg: 34,
    body: "#ffd23f", belly: "#fff3b0", fin: "#ff8c42", stripe: "#7a4a12",
    shape: { length: 1, height: 0.52, tail: 0.32, round: 0.7 }, pattern: "bars",
    fight: { strength: 0.42, stamina: 0.45, surge: 0.32, dart: 0.35 },
    blurb: "Yellow as the crust it grazes on.",
  },
  {
    id: "perch", name: "Pumice Perch", rarity: 0,
    zones: ["shelf"], phases: ["morning", "noon"],
    spots: ["terrace", "deep"],
    weightKg: [0.5, 2.1], valuePerKg: 28,
    body: "#d8e6e2", belly: "#ffffff", fin: "#8fb8ad", stripe: "#ff7a59",
    shape: { length: 1.12, height: 0.42, tail: 0.38, round: 0.55 }, pattern: "stripe",
    fight: { strength: 0.46, stamina: 0.5, surge: 0.45, dart: 0.6 },
    blurb: "Leaps clean out of the shallows for fun.",
  },
  {
    id: "fizz", name: "Fizz Minnow", rarity: 0,
    zones: ["shelf"], phases: ["morning", "afternoon", "night"],
    spots: ["fumarole", "terrace"],
    weightKg: [0.1, 0.6], valuePerKg: 38,
    body: "#c8ffe8", belly: "#ffffff", fin: "#2fe8dc", stripe: "#ff8ae2",
    shape: { length: 1.06, height: 0.34, tail: 0.46, round: 0.4 }, pattern: "glow",
    fight: { strength: 0.26, stamina: 0.34, surge: 0.3, dart: 0.78 },
    blurb: "Trails soda bubbles wherever it darts.",
  },
  {
    id: "tetra", name: "Turquoise Tetra", rarity: 1,
    zones: ["slope"], phases: ["noon", "afternoon"],
    spots: ["deep", "terrace"],
    weightKg: [0.7, 2.8], valuePerKg: 52,
    body: "#12c2d4", belly: "#d9fbff", fin: "#0a7d99", stripe: "#ffe14d",
    shape: { length: 1, height: 0.54, tail: 0.36, round: 0.72 }, pattern: "chevron",
    fight: { strength: 0.55, stamina: 0.55, surge: 0.5, dart: 0.45 },
    blurb: "The lake's own colour, swimming.",
  },
  {
    id: "cichlid", name: "Coral Cichlid", rarity: 1,
    zones: ["shelf", "slope"], phases: ["morning", "noon", "afternoon"],
    spots: ["terrace", "fumarole"],
    weightKg: [0.9, 3.4], valuePerKg: 50,
    body: "#ff7a59", belly: "#ffe0d1", fin: "#d94f30", stripe: "#fff3e0",
    shape: { length: 1, height: 0.58, tail: 0.34, round: 0.78 }, pattern: "spots",
    fight: { strength: 0.58, stamina: 0.6, surge: 0.48, dart: 0.4 },
    blurb: "Guards its mineral shelf like a landlord.",
  },
  {
    id: "catfish", name: "Basalt Catfish", rarity: 1,
    zones: ["slope", "abyss"], phases: ["afternoon", "night"],
    spots: ["fumarole", "deep"],
    weightKg: [1.6, 5.8], valuePerKg: 46,
    body: "#4a4e69", belly: "#c9cbe0", fin: "#2e3150", stripe: "#9bf6ff",
    shape: { length: 1.18, height: 0.5, tail: 0.3, round: 0.82 }, pattern: "blotch",
    whiskers: true,
    fight: { strength: 0.72, stamina: 0.72, surge: 0.36, dart: 0.22 },
    blurb: "Black stone that decided to swim.",
  },
  {
    id: "puffer", name: "Glass Puffer", rarity: 1,
    zones: ["shelf", "slope"], phases: ["noon", "afternoon", "night"],
    spots: ["terrace", "deep"],
    weightKg: [0.6, 2.4], valuePerKg: 58,
    body: "#a8ecd8", belly: "#f4fff8", fin: "#5fc9a7", stripe: "#ff6b9d",
    shape: { length: 0.88, height: 0.74, tail: 0.26, round: 1 }, pattern: "spots",
    spikes: true,
    fight: { strength: 0.5, stamina: 0.58, surge: 0.42, dart: 0.3 },
    blurb: "Inflates when offended. Often offended.",
  },
  {
    id: "angel", name: "Crystal Angelfish", rarity: 2,
    zones: ["slope"], phases: ["noon", "afternoon"],
    spots: ["deep"],
    weightKg: [0.6, 2.3], valuePerKg: 96,
    body: "#7fe7ff", belly: "#ffffff", fin: "#ff8ae2", stripe: "#ffffff",
    shape: { length: 0.88, height: 0.86, tail: 0.3, round: 0.95 }, pattern: "rings",
    fight: { strength: 0.52, stamina: 0.52, surge: 0.56, dart: 0.72 },
    blurb: "A pane of lake-light with fins.",
  },
  {
    id: "trout", name: "Travertine Trout", rarity: 2,
    zones: ["slope", "shelf"], phases: ["morning", "noon"],
    spots: ["terrace", "deep"],
    weightKg: [1.2, 4.6], valuePerKg: 88,
    body: "#f2d8a8", belly: "#fff8e6", fin: "#ff7a59", stripe: "#0a8aa8",
    shape: { length: 1.3, height: 0.46, tail: 0.42, round: 0.6 }, pattern: "spots",
    sail: true,
    fight: { strength: 0.68, stamina: 0.7, surge: 0.62, dart: 0.84 },
    blurb: "Banded like the terrace stone it haunts.",
  },
  {
    id: "pike", name: "Obsidian Pike", rarity: 2,
    zones: ["abyss"], phases: ["morning", "noon"],
    spots: ["deep", "fumarole"],
    weightKg: [3.2, 9.5], valuePerKg: 70,
    body: "#22304a", belly: "#bfe9ff", fin: "#101b2e", stripe: "#2fe8dc",
    shape: { length: 1.42, height: 0.44, tail: 0.44, round: 0.58 }, pattern: "stripe",
    fight: { strength: 0.88, stamina: 0.86, surge: 0.82, dart: 0.62 },
    blurb: "A black-glass torpedo with opinions.",
  },
  {
    id: "eel", name: "Steam Eel", rarity: 2,
    zones: ["abyss", "slope"], phases: ["night", "afternoon"],
    spots: ["fumarole", "deep"],
    weightKg: [0.9, 3.2], valuePerKg: 108,
    body: "#e8f6f2", belly: "#ffffff", fin: "#9adbc8", stripe: "#12c2d4",
    shape: { length: 1.78, height: 0.3, tail: 0.22, round: 0.36 }, pattern: "glow",
    fight: { strength: 0.56, stamina: 0.66, surge: 0.66, dart: 0.92 },
    blurb: "Rides the vent bubbles like a lift.",
  },
  {
    id: "ray", name: "Calcite Ray", rarity: 2,
    zones: ["abyss", "slope"], phases: ["night", "afternoon"],
    spots: ["fumarole", "deep"],
    weightKg: [2.0, 6.8], valuePerKg: 92,
    body: "#e8e2f2", belly: "#ffffff", fin: "#7b5cff", stripe: "#2fe8dc",
    shape: { length: 1.34, height: 0.3, tail: 0.58, round: 0.34 }, pattern: "rings",
    fight: { strength: 0.74, stamina: 0.78, surge: 0.58, dart: 0.44 },
    blurb: "A white mineral kite gliding the deep floor.",
  },
  {
    id: "gar", name: "Prism Gar", rarity: 3,
    zones: ["abyss", "slope"], phases: ["morning", "afternoon"],
    spots: ["deep", "terrace"],
    weightKg: [2.2, 6.5], valuePerKg: 150,
    body: "#ff6b9d", belly: "#ffe3ef", fin: "#7b5cff", stripe: "#ffe14d",
    shape: { length: 1.5, height: 0.4, tail: 0.4, round: 0.52 }, pattern: "chevron",
    fight: { strength: 0.8, stamina: 0.84, surge: 0.78, dart: 0.7 },
    blurb: "Every scale throws a different colour.",
  },
  {
    id: "discus", name: "Magma Discus", rarity: 3,
    zones: ["slope", "shelf"], phases: ["noon", "afternoon"],
    spots: ["fumarole", "terrace"],
    weightKg: [1.1, 3.8], valuePerKg: 175,
    body: "#ff5a3c", belly: "#ffd9a8", fin: "#c22e4a", stripe: "#ffe14d",
    shape: { length: 0.92, height: 0.92, tail: 0.28, round: 1 }, pattern: "rings",
    fight: { strength: 0.62, stamina: 0.8, surge: 0.6, dart: 0.76 },
    blurb: "A disc of cooling lava that never cooled.",
  },
  {
    id: "leviathan", name: "Geode Leviathan", rarity: 3,
    zones: ["abyss"], phases: ["night", "morning"],
    spots: ["deep", "fumarole"],
    weightKg: [3.6, 8.8], valuePerKg: 215,
    body: "#5c3a8a", belly: "#d9c8ff", fin: "#ff8ae2", stripe: "#5ff2b0",
    shape: { length: 1.56, height: 0.56, tail: 0.48, round: 0.62 }, pattern: "glow",
    sail: true, whiskers: true,
    fight: { strength: 0.92, stamina: 0.9, surge: 0.84, dart: 0.58 },
    blurb: "Crystal sail, amethyst hide, a grudge against reels.",
  },
  {
    // Gated legendary: needs a Prism Pearl on the hook, or breeze/steam
    // weather with the bobber sitting in an erupting vent.
    id: "crownfish", name: "Caldera Crownfish", rarity: 4,
    zones: ["abyss", "slope"], phases: ["morning", "noon", "afternoon"],
    spots: ["deep", "terrace"],
    weightKg: [5.0, 11.5], valuePerKg: 300,
    body: "#ff8a3c", belly: "#fff1d6", fin: "#ff3c78", stripe: "#2fe8dc",
    shape: { length: 1.28, height: 0.74, tail: 0.5, round: 0.66 }, pattern: "glow",
    sail: true, crown: true,
    gate: { weathers: ["breeze", "steam"], bait: "prism" },
    fight: { strength: 0.98, stamina: 0.95, surge: 0.88, dart: 0.82 },
    blurb: "Wears the crater rim as a crown of fins.",
  },
  {
    // Gated legendary: needs a Sulfur Moth Jar, or a rain squall at
    // night with the bobber in an erupting vent.
    id: "emperor", name: "Obsidian Emperor", rarity: 4,
    zones: ["abyss", "slope"], phases: ["night"],
    spots: ["fumarole", "deep"],
    weightKg: [4.0, 10.0], valuePerKg: 340,
    body: "#2a1e4f", belly: "#8f7fe8", fin: "#170f33", stripe: "#5ff2b0",
    shape: { length: 1.72, height: 0.42, tail: 0.36, round: 0.5 }, pattern: "glow",
    whiskers: true, crown: true,
    gate: { weathers: ["squall"], bait: "sulfur" },
    fight: { strength: 0.94, stamina: 0.92, surge: 0.8, dart: 0.95 },
    blurb: "The deep's black emperor, lit from within.",
  },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);

// Decide which species bites. Rarity falls off exponentially; gear,
// weather, Prism Hour, special bait and an erupting vent all tilt the
// table toward the interesting end. A gated legendary only enters the
// pool with its bait, or with its weather AND a Vent Rush together —
// deliberately harder to force than a single lucky condition.
export function rollBite(opts, rng) {
  const { zone, phase, spot, weather, baitLevel, visorLevel } = opts;
  const specialBait = opts.specialBait ?? null;
  const prism = opts.prism === true;
  const ventRush = opts.ventRush === true;
  const gateOpen = (s) => !s.gate
    || s.gate.bait === specialBait
    || (s.gate.weathers.includes(weather) && ventRush);
  const pool = SPECIES.filter(
    (s) => s.zones.includes(zone) && s.phases.includes(phase)
      && s.spots.includes(spot) && gateOpen(s),
  );
  const candidates = pool.length
    ? pool
    : SPECIES.filter((s) => s.zones.includes(zone) && gateOpen(s));
  const weights = candidates.map((s) => {
    let w = Math.pow(0.36, s.rarity);
    w *= 1 + baitLevel * 0.5 * s.rarity;
    if (weather === "squall" && s.rarity >= 2) w *= 1.5;
    if (weather === "breeze" && s.zones.includes("shelf")) w *= 1.25;
    if ((phase === "night" || weather === "steam") && s.rarity >= 1) {
      w *= 1 + visorLevel * 0.28;
    }
    if (prism && s.rarity >= 2) w *= 1.9;
    if (ventRush && s.rarity >= 1) w *= 2.1;
    if (specialBait && s.rarity >= 2) w *= 1.7;
    if (s.gate && s.gate.bait === specialBait) w *= 1.6;
    return w;
  });
  let roll = rng() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < candidates.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return candidates[i];
  }
  return candidates[candidates.length - 1];
}

// One caught specimen: weight skewed small, length derived from weight
// so the logbook numbers always agree with each other.
export function rollSpecimen(species, rng) {
  const [lo, hi] = species.weightKg;
  const weight = lo + (hi - lo) * Math.pow(rng(), 1.7);
  const lengthCm = Math.round(15 * Math.cbrt(weight) * species.shape.length * 2.05);
  const value = Math.max(3, Math.round(weight * species.valuePerKg * (0.9 + rng() * 0.25)));
  return { weight: Math.round(weight * 10) / 10, lengthCm, value };
}
