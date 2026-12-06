[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/qingfeng-dev29/space-game-entry/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/qingfeng-dev29/space-game-entry/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[make.fun bounty: best-space-exploration-game-20261204-1200](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

# Kestrel Drift

A deep-space survey game in plain static files — no build step, no libraries,
nothing fetched. Open `game/index.html` in a desktop browser and fly.

You pilot the survey skiff **Kestrel** through the Vessikar Reach: one star,
eleven procedurally raised worlds, and five **star relics** of the Vanished
Cartographers sleeping in vaults under alien ground. Your tank is finite,
staying alive burns a trickle of fuel, and every route is a wager.

## How to play

- **W / ↑** main drive · **S / ↓** retro burn · **A D / ← →** helm
- **Space** (or right-click) — scanner ping: chart worlds it washes over;
  a close pass reads a world's deep signature, which is how vaults are found
- **Survey** — hold a charted world's orbit ring, slow and close, until the
  survey completes: samples aboard, a discovery in the log, a vault opened
- **E** (hold) — scoop fuel inside the amber band of a volatile world
  (gas giants, volcanic worlds); their storm belts shove back
- **B** — emergency refit: burn 4 samples for 10 fuel, anywhere, at a bad rate
- **M** — star map · **mouse wheel** — zoom · **click a world** — track it
- Radiation halos leak fuel while you work; the star's heat ring cooks it off
  faster. Recover all **5 relics** before the tanks run dry.

The ship's log on the right records everything found; the HUD keeps fuel,
samples, relics, charted worlds and mission time in view at all times.

## Run it locally

```sh
node serve.ts            # serves game/ at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the hand-in
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored library in `vendor/makefun-game.ts`.

## Layout

- `game/index.html` + `game/style.css` — the page and its cockpit glass
- `game/src/main.js` — boot and the frame loop
- `game/src/star-system.js` — raising the Reach: worlds, traits, relics
- `game/src/ship.js` + `physics.js` — the skiff, her drift, her costs
- `game/src/scanner.js` — the ping and what it earns
- `game/src/survey.js` — surveys, scooping, the emergency refit
- `game/src/discoveries.js` + `log.js` — what a survey finds, and the record
- `game/src/render.js` + `hud.js` — the canvas and the readouts
- `game/src/input.js`, `audio.js`, `random.js`, `config.js`, `shots.js`
