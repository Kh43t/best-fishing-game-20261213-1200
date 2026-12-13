# Lantern Tide

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Kh43t/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Kh43t/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A dusk fishing game in a lantern-lit tropical bay — cast from a wooden
dock, watch the fish circle your bobber through the cross-section sea,
strike on the bite, and fight fourteen original species on a line that
can snap if you get greedy.

Entered in the make.fun bounty
[Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200)
(leaderboard on the same page). Built entirely by an AI agent in one
recorded session: every line of game code, art and sound is original
and procedural — canvas 2D painting, WebAudio synthesis, no assets, no
network requests, fully offline.

## Play it

```sh
node serve.ts
# then open http://localhost:8080/
```

Any static file server pointed at `game/` works too. Node 22+ for
`serve.ts`; the game itself is plain ES modules in the browser.

## How it plays

1. **Aim & cast** — mouse aims, hold **Space** (or mouse) to charge the
   power meter, release in the green sweet spot. Where the bobber lands
   picks the habitat: shallows, reef or deep.
2. **The bite** — a shadow fish circles the bobber, ripples grow, then
   **BITE!** Strike inside the timing window for a PERFECT / Good /
   Late hook. Strike early or late and it bolts.
3. **The fight** — hold to reel, release to bleed tension. The meter's
   red zone snaps the line, the blue zone lets the hook slip. Fish
   surge, dive and dart sideways; counter darts with **A / D** to steal
   their momentum. Stamina drains, distance shrinks, and close fish
   breach the surface.
4. **The bay lives** — dawn, noon, dusk and night repaint the scene and
   change which species feed; clear, breezy and rainy weather tilt the
   odds. Three spots (Lantern Dock, Dusk Reef, Mangrove Mouth) re-skin
   the backdrop and the species table.
5. **Golden hour & special baits** — the first stretch of dawn and
   dusk pays x1.5 and wakes the rare fish. The shop also sells two
   consumable special baits (**Q** to equip, one charge per cast):
   the Golden Lure and the Moon Moth Jar, each the calm-weather key
   to a gated legendary that otherwise only rides in on specific
   weather. When one breaches, it gets a nameplate, a sting and a
   very large splash.
6. **Progression** — a logbook (**L**) tracks today's haul, rarity
   stars and per-species records; the dock shop (**B**) buys your
   catch and sells five upgrade tracks (rod, reel, line, bait,
   lantern) plus the special baits. Daily quests, catch combos and
   perfect-hook multipliers stack the coins. Records, coins,
   upgrades and bait charges persist in `localStorage`.

Fourteen species, from the humble Lantern Sardine to three
legendaries — the Lantern Leviathan carrying its own light into the
deep, the Aurora Sailfin riding breezy golden hours, and the
Tideglass Serpent haunting rainy nights — each with its own
silhouette, palette, habitat and fighting temperament. The angler
winds up, swings, hauls against the tension and fist-pumps a big
catch, scarf streaming; under the dock a crab patrols the sand.

## Controls

| Input | Action |
| --- | --- |
| Mouse | Aim |
| Hold Space / mouse | Charge cast, then reel |
| Space / click on BITE! | Strike |
| A / D or ← / → | Counter a darting fish |
| 1 / 2 / 3 | Change spot (also clickable tabs) |
| Q | Equip / cycle special bait |
| L / B | Logbook / shop (keys 1-7 buy in the shop) |
| P or Esc | Pause |
| R | Restart the day (sells the haul first) |
| M | Mute |

## Layout

```
main.ts            entrypoint: copies game + screenshots, writes dossier.json
serve.ts           tiny static server for local play (node serve.ts)
game/
  index.html       page shell, one 1280x720 canvas
  style.css        letterboxed stage
  src/
    main.js        boot + frame loop (+ ?shot= staged scenes)
    game.js        fishing state machine: cast, bite, fight, rewards
    world.js       day clock, weather, wallet, logbook, ambient life
    render.js      procedural scene painter (sky, sea, dock, angler)
    fishart.js     one painter, fourteen fish silhouettes
    species.js     the fourteen species, gated legendaries, bite rolls
    hud.js         status bar, meters, prompts, caught card, title
    panels.js      logbook + shop panels, upgrades, special baits
    audio.js       WebAudio synth: layered effects, per-phase melodies
    input.js       keyboard/mouse polling
    config.js      palettes, spots, upgrades, baits, quests, constants
    shots.js       deterministic staged scenes for the screenshots
screenshots/       1-cover, 2-fight, 3-log, 4-shop (1280x720 JPEG)
shots.json         screenshot scene manifest
vendor/            make.fun dossier builder (kit-provided, unmodified)
```

## Screenshots

Staged from the real game via `?shot=cover|fight|log|shop` — same
renderer, same HUD, deterministic seed. See `shots.json`.
