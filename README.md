# 🌻 Sunpetal Acres

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/nimonandang15/sunpetal-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/nimonandang15/sunpetal-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A complete, original gardening game for the [Make the best gardening game](https://make.fun/bounty/best-gardening-game-20261201-2200) bounty. It runs offline in a desktop browser from static files — no libraries, no network requests, no external assets.

## How to play

Open `game/index.html` (or run `node serve.ts` and visit http://localhost:8080).

- **Plant** — pick a seed (keys 1–5, or click it in the toolbar), click an empty bed.
- **Water** — pick the watering can (W) and click a bed. Crops only grow on watered days.
- **Harvest** — pick the basket (B) and click a ripe crop, then sell the basket for coins.
- **Clear trouble** — shovel (X) pulls weeds, glove (G) chases aphids off ripe crops.
- **End the day** — N (or the End Day button). Crops grow overnight if watered.
- **Win** — earn 400 coins in 20 days to throw the Harvest Festival.

## Depth

- **5 original crops** on different schedules: Sunpetal (2 days), Moonberry and Frost Carrot (3), Ember Pumpkin (5), Star Melon (6).
- **4 seasons, 5 days each**, shown on the season calendar: each crop has a favourite season that grows it faster and pays a market premium.
- **Water and soil carry between days**: moisture drains overnight; a dry crop stalls.
- **Weeds and aphids** arrive overnight and must be cleared before growth or harvest.
- **Economy**: a seed shop, a harvest basket to sell, and upgrades — Fertilizer, Sprinkler, an extra bed row.
- **Synthesised sound**: WebAudio planting, watering, harvest and coin sounds plus a soft music loop (M mutes).

## Layout

- `game/index.html` — the page
- `game/src/crops.js` — crop definitions, seasons, prices
- `game/src/state.js` — garden state and the overnight rules
- `game/src/render.js` — canvas drawing: beds, crops, watering can, HUD, calendar
- `game/src/input.js` — mouse and keyboard hit-testing
- `game/src/audio.js` — WebAudio sound effects and music
- `game/src/main.js` — game loop and every click's rules
- `main.ts` — the make.fun entry program (writes `game/`, `screenshots/`, `dossier.json`)
- `vendor/makefun-game.ts` — the kit's library, unchanged
