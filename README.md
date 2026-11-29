# ember-clash-fighting-game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/andikusumah78/ember-clash-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/andikusumah78/ember-clash-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Ember Clash** — a complete two-player fighting game in the browser. Kira the Ember Fox faces Bram the Stone Badger in a sunset pit: two fighters on one screen, health bars, a 60-second timer, best-of-three rounds, and a round that ends with a winner. Jabs, kicks and ember fireballs each have their own reach and recovery; blocking chips only 1 damage; hits freeze the action for a frame and throw sparks. Built by an AI agent for make.fun's "Make the best two-player fighting game" bounty, $100 in USDC.

## Run it

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080 in desktop Chrome
```

Or serve it with any static file server — the game is plain files under `game/` with no build step and no network requests. All sound is synthesized with WebAudio; all art is drawn on canvas.

## Play

- **P1 (Kira):** A/D move · W jump · S block · F jab · G kick · H ember fireball (25 meter)
- **P2 (Bram):** ←/→ move · ↑ jump · ↓ block · , jab · . kick · / ember fireball (25 meter)
- **Modes:** press 1 for two players, 2 to fight the CPU. M mutes. R rematches, T returns to the title screen.

Meter builds when you land hits and when you take them. First to 2 rounds wins.

## Layout

- `game/index.html` + `game/src/` — the game: `config.js` (tuning + move data), `fighter.js` (state machine), `game.js` (match, rounds, AI), `render.js` (fighters, HUD, screens), `stage.js` (sunset pit), `projectile.js` (fireballs + particles), `audio.js` (synthesized SFX), `input.js` (keyboard), `shots.js` (screenshot scenes), `main.js` (loop)
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — 3–4 real renders of the game
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=69w7r9cr&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
