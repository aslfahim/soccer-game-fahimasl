# VOLTA ARENA — Street Futsal 5v5

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/aslfahim/soccer-game-fahimasl/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/aslfahim/soccer-game-fahimasl/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

A street futsal game for the [make.fun best soccer game bounty](https://make.fun/c/best-soccer-game-20261207-1600): VOLTA REDS vs HARBOUR BLUES, 5v5 on a walled night court, 3:00 on the clock, first to the final whistle wins.

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit http://localhost:8080). No build step, no network requests — every file the game loads lives under `game/`.

- **Move:** WASD / Arrow keys (you drive the ringed player; control switches to whoever traps the ball)
- **Pass:** Space — the ball travels to the best lane, not just the nearest mate
- **Shoot:** J or click — aim at the far post; shots rise and dip
- **Sprint:** Shift — drains stamina, which comes back when you ease off
- **Pause:** P · **Restart:** R · **Sound:** M

## What is in the game

- A complete match: marked pitch, two goals with nets, two teams in readable kits with numbers, a ball with a motion trail, a scoreboard, a clock, and a match that ends at full time.
- Depth: passing lanes, pressing, shooting, stamina — shaping a move beats chasing the ball.
- Feel: passes that travel, shots that rise, a crowd along both touchlines that leaps when the ball crosses the line, confetti on a goal, synthesized whistle/kick/crowd sounds (WebAudio, no files).
- Structure: one job per file — `config.js` tuning, `world.js` physics and AI, `input.js` keys and mouse, `render.js` drawing, `audio.js` sound, `shots.js` staged screenshots, `main.js` the loop.

## Screenshots

Staged renders of the game's own code (`?shot=start|play|goal&seed=N`):

- `1-start.jpg` — kickoff shape
- `2-play.jpg` — a pass travelling between Reds under pressure
- `3-goal.jpg` — the goal moment: ball in the net, crowd up, confetti

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library.

## License

MIT — see `LICENSE`.
