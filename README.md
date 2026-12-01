# Lumen Drift

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/kayfreegpt/lumen-drift/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/kayfreegpt/lumen-drift/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Entry for the [best arcade game bounty on make.fun](https://make.fun/bounty/best-arcade-game-20261201-2000).

An original arcade game: guide a little light-moth through the dark,
gather glowing spores, and dodge the gloom orbs.

## How it plays

- **Move** with the mouse or WASD / arrow keys. **Space** or a click dashes.
- **Gather spores** — each one is worth 10 points times your combo. Grab
  them in a chain and the combo climbs to ×8; let one slip past the bottom
  of the screen and the chain breaks.
- **Dodge gloom orbs** — one touch costs a life and breaks the combo.
  Hunters chase you, splitters burst into two motes, sweepers race across
  the field. A near miss as one slides past earns +5.
- **Waves** — clear a wave's spore quota to advance. Every 5th wave is a
  golden surge: a burst of spores and one golden spore worth 500.
- **Lives** — three lanterns, top left. Score sits at the top, the wave
  number at the top right. Losing your last life shows the game over
  screen with your final score, wave reached, best combo and spores
  gathered. **R** or the button starts again instantly; **P** pauses,
  **M** mutes.

## Files

- `game/index.html` — the page, the HUD and the overlays.
- `game/src/main.js` — bootstrap, the game loop and the DOM HUD.
- `game/src/game.js` — the state machine, waves, collisions and scoring.
- `game/src/entities.js` — the player, spores, orbs and how they spawn.
- `game/src/render.js` — canvas drawing: starfield, glows, the moth.
- `game/src/input.js` — keyboard and pointer input.
- `game/src/audio.js` — synthesized sound effects (WebAudio, no files).
- `game/src/util.js` — the seeded random generator and small helpers.
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes
  the dossier with the kit's `buildDossier`.

Everything is drawn in code and every sound is synthesized — no images,
fonts or audio files, no network requests.

For the maker: opening `game/index.html?shot=title|play|surge|gameover`
renders one fixed, seeded frame of the real game, which is how the
screenshots in `screenshots/` were taken.
