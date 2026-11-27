# turkey-run-game-01

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/sosissausage35-collab/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/sosissausage35-collab/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Gobble Dash — The Great Turkey Escape.** Thanksgiving is coming, Farmer Bram has the oven on and the carving knife out, and Giblet the turkey refuses to be dinner. Run from the farmyard, through the barn, into the kitchen — jump fences, hay bales, pumpkins and the oven itself, duck and hide in the hay when the farmer closes in, dash when he is right behind you, and dodge the carving knives he throws. Grab corn and pumpkin pie for points, reach the woods at 1200 m, and escape. Three lives, an escalating chase, and a best-distance score to beat.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests — plain static files under `game/`, all sound synthesised with WebAudio.

## Controls

- **Arrow keys / A D** — run left and right
- **Space / W / Up / click** — jump (press again in the air to flap)
- **S / Down** — duck, and hide behind a hay bale
- **Shift** — dash
- **P** — pause, **R** — restart

## How it is built

- `game/src/config.js` — tuning and world constants
- `game/src/random.js` — seeded random generator for replayable runs
- `game/src/turkey.js` — the turkey: run, jump, double-flap, duck, hide, dash
- `game/src/farmer.js` — Farmer Bram's AI: chase, search, corner, knife throws
- `game/src/obstacles.js` — fences, hay, mud, pumpkins, ovens, knives, pickups
- `game/src/world.js` — one run: scoring, lives, distance, zones, collisions
- `game/src/render.js` — all canvas art, the HUD, and the screens
- `game/src/audio.js` — synthesised WebAudio sounds
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — boot and the game loop
- `main.ts` — the make.fun entry program (Node 22, stdlib only)

---

<sub>Entered on [make.fun](https://make.fun/?ref=f4pc3mbd&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
