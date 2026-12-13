// Lantern Tide — make.fun entrypoint.
// Copies the game and its screenshots into the output directory and
// writes the dossier the judges read. Deterministic: no timestamps,
// sorted traversal, byte-identical across runs.

import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const root = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const gameSource = join(root, "game");
const shotsSource = join(root, "screenshots");
const gameOut = join(outputDir, "game");
const shotsOut = join(outputDir, "screenshots");

mkdirSync(outputDir, { recursive: true });
cpSync(gameSource, gameOut, { recursive: true });
cpSync(shotsSource, shotsOut, { recursive: true });

// The dossier builder reads game/ and screenshots/ under one root and
// returns the dossier JSON as bytes; caps mirror the bounty limits.
const dossier = buildDossier(outputDir, {
  text_max_bytes: 262144,
  image_max_bytes: 262144,
  total_max_bytes: 4194304,
  max_files: 200,
  max_images: 8,
});
writeFileSync(join(outputDir, "dossier.json"), dossier);

console.log(`Lantern Tide dossier written to ${join(outputDir, "dossier.json")}`);
