# Caldera Catch — Vent Rush crater fishing: 18 species, 3 waters, living market, forecast almanac, prism hour

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Kh43t/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Kh43t/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

**Vent Rush crater fishing: 18 species, 3 waters, a living market, a
forecast almanac and a prism hour.** High noon, white mineral terraces,
water the colour of bottled lightning — and somewhere under the bubble
column, a crowned legendary is deciding whether your cast was worth it.

Caldera Catch is a complete browser fishing game in plain canvas and
WebAudio: no assets, no network, no build step. Open `game/index.html`
through any static server and press SPACE.

## The verbs

- **Cast** — hold SPACE (or mouse) to charge, release inside the green
  sweet spot for a PERFECT cast that draws fish faster and bolder.
  Where the bobber lands picks the habitat: Mineral Shelf, Crystal
  Slope or the Caldera Deep.
- **Hook** — press SPACE the instant the **!** pops. Fast hands get a
  PERFECT hook: lower starting tension, +20% value.
- **Fight** — hold to reel, release to cool the line before it snaps.
  When the fish surges left or right, counter with **A** / **D** or
  click-hold that side of the lake to wind it; guess wrong and it
  tears line off the reel. Mouse-only players never need the keyboard.

## Systems that bend the odds

- **Vent Rush** — the crater vent cycles calm → rumbling → erupting and
  relocates after every eruption. Cast into the bubble column while it
  erupts: bites come fast and rare fish ride the bubbles up.
- **Prism Hour** — the first stretch of First Light and Coral
  Afternoon, spray over the terraces splits into a rainbow. Catches
  pay x1.5 and rare fish feed boldly.
- **Mineral Market** — rim buyers pay by phase: x0.85 at night, x1.25
  at High Noon, x1.45 on Coral Afternoon, +0.2 in a rain squall.
  *When* you sell the haul is a real decision, and the market stall on
  the terraces boards today's live rate.
- **Crater Forecast** — a three-phase almanac in the HUD (and the Rim
  Shop) forecasting weather, market multiplier and vent temper for the
  phases ahead. It is a true forecast: weather and vent eruption tempo
  are played from the same deterministic day schedule the almanac
  reads, so you can plan the sell, the special bait and the legendary
  hunt phases in advance.
- **18 species**, from the Opal Guppy and Fizz Minnow through the
  Travertine Trout, Calcite Ray and the Epic Geode Leviathan to two
  gated legendaries: the **Caldera Crownfish** and the **Obsidian
  Emperor**. A legendary only enters the bite pool with its special
  bait on the hook — or with its weather blowing *and* your bobber
  sitting in an erupting vent.
- **3 waters** (White Terraces, Turquoise Deep, Fumarole Shore), each
  with Mineral Shelf / Crystal Slope / Caldera Deep habitats,
  **4 bright phases**, **4 weathers**, daily quests, an 18-species
  logbook with per-species records, and a Rim Shop with 5 gear tracks
  plus two pricey special baits (2 casts each — legendaries are not
  cheap).
- Procedural art throughout: crater rim with mineral strata, a living
  terrace market stall, fish crates and crystal plants, three depth
  layers of ambient fish schools, crystal spires, a big sun-hatted
  angler whose pose follows the fight, and parametric fish with
  crowns, sails, whiskers and spikes.
- Synthesized WebAudio: a marimba pad that re-keys per phase, tension
  pulse during fights, vent rumble, catch fanfares by rarity. **M**
  mutes.

## Controls

| Input | Action |
| --- | --- |
| Hold / release SPACE or mouse | Charge and cast |
| SPACE on the ! | Hook |
| Hold SPACE / mouse | Reel (release to cool tension) |
| A / D or click-hold left / right side | Counter a surge |
| 1–3 | Switch spot |
| L / B | Logbook / Rim Shop |
| Q | Cycle special bait |
| P, M | Pause, mute |

Progress (coins, gear, logbook, records) saves to `localStorage`.

## Layout

- `game/` — the playable game (`index.html`, `style.css`, `src/*.js`)
- `screenshots/` — four staged renders from the real game
  (`?shot=cover|fight|log|shop`)
- `main.ts` — entrypoint: copies game + screenshots to the output
  directory and writes the dossier. Deterministic, byte-identical
  across runs.
