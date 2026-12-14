# Neon Lagoon — Twilight Angler

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/chipuystar/fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/chipuystar/fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A twilight fishing game for the [make.fun "Make the best fishing game" bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).
One evening, 14 casts, three glowing spots on a neon lagoon.

## How to play

Open `game/index.html` in a desktop browser (or serve the folder with any
static server). No network, no build step.

- **1 / 2 / 3** — pick a spot: Reed Shallows (quick small fish), Moon
  Channel (heavier fighters), Deep Glow (rare bioluminescent giants).
- **Hold SPACE or mouse** — charge the cast; release in the green glow
  zone for a perfect cast that draws rarer fish.
- **Wait through the nibbles** — yanking early scares the fish. Hook with
  SPACE / click the instant the **BITE!** flashes.
- **Hold to reel** — the fish runs left and right; counter each run with
  **A / D** and keep line tension in the green. Red tension snaps the line.
- **B** — tackle shop: upgrade carbon rod, glow line and prism lure with
  the coins your catch earns. Quests pay bonuses along the way.
- **M** mute, **P** pause, **R** new day.

Nine original species, from the Ember Tetra to the legendary Aurora
Leviathan, each drawn from its own colors and shape in the water, on the
line and in the catch log. The log and day-worth counter always show what
the evening has earned so far.

## Layout

- `game/` — the playable static game (`index.html` + ES modules in `src/`:
  fish catalog, synthesized audio, lagoon rendering, game logic).
- `main.ts` — hands `game/` and `screenshots/` to the grader and writes
  `dossier.json` via the kit's `vendor/makefun-game.ts`.
- `screenshots/` — real renders of the game (cover first).

MIT licensed. Built for make.fun.
