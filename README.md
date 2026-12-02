[![make.fun competition](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![make.fun rank](https://make.fun/badge/best-arcade-game-20261201-2000/ansyahh/lumen-drift/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![make.fun reward](https://make.fun/badge/best-arcade-game-20261201-2000/ansyahh/lumen-drift/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# Lumen Drift

An original arcade game built for the [make.fun "Make the best arcade game" bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

Pilot a little lantern-ship through a meteor field. Catch light orbs to score, graze meteors to build a combo multiplier, and survive waves that get faster and denser. Three lanterns, three lives — when the last one goes out, the lantern fades among the rocks.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static HTTP server). No network needed — everything is local.

- **Steer:** arrow keys / WASD, or drag with the mouse
- **Score:** light orbs are worth 10 points times your combo multiplier
- **Combo:** near misses ("grazes") raise the multiplier up to x7 — risk pays
- **Waves:** every 24 seconds a new wave arrives, faster and denser, with a wave bonus
- **Lives:** 3 lanterns; a hit costs one and gives 2 seconds of invulnerability
- **Restart:** press `R` or click — restarts are instant; `M` mutes the sound

## Layout

- `main.ts` — the make.fun entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `game/index.html` — the game page (plain static files, classic scripts, no build step)
- `game/src/config.js` — canvas size, palette, tuning numbers
- `game/src/input.js` — keyboard + mouse steering
- `game/src/audio.js` — WebAudio synth sounds (pickup, graze, hit, wave, launch, game over)
- `game/src/world.js` — entities, spawning, waves, collisions, graze combo, scoring, lives
- `game/src/render.js` — all drawing and the HUD (score top centre, lives top left, wave top right)
- `game/src/shots.js` — deterministic screenshot states (`?shot=start|play|surge|end`)
- `game/src/main.js` — game loop and state machine (title → playing → game over)
- `screenshots/` — four real renders of the game: title, play, wave surge, game over
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see [LICENSE](LICENSE).
