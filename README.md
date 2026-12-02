# WORDTIDE — Build a Word Game People Want to Play

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Ci3hu1/wordtide/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Ci3hu1/wordtide/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Bounty: [Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**WORDTIDE** is an original word game for make.fun's
`u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01` bounty
($100, 10 paid places). One small, complete game: build words from a
9-tile rack in 90 seconds — after every word the tide steals the
leftmost tile, and every 3rd word a HIGH TIDE washes away 3 tiles.
Use the doomed tile first and save +50. Set in a lighthouse logbook,
dawn at 5:40 AM. No network, no install, no build step.

## Play it

```sh
node serve.ts            # serves game/ on http://localhost:8080
```

Open http://localhost:8080 — click **LIGHT THE LAMP** or press ENTER.
Click tiles or type letters to build a word of 3+ letters, ENTER to
send it, BACKSPACE to undo, S to shuffle, R to restart.

## How it works

- `game/index.html` — layout + styles (DOM game, large readable type)
- `game/src/config.js` — tuning constants (scoring, tide cadence, round length)
- `game/src/words.js` — the lighthouse logbook (~1,400 accepted words)
- `game/src/random.js` — seeded RNG (mulberry32) so shots are deterministic
- `game/src/state.js` — pure game logic: rack, tray, tide, score, clock
- `game/src/render.js` — DOM rendering (screens, HUD, tide meter, feedback)
- `game/src/input.js` — mouse + keyboard input
- `game/src/shots.js` — deterministic screenshot setups (`?shot=start|play|tide|end`)
- `main.ts` — hands game/ + screenshots/ + dossier.json to /output
- `shots.json` — the 4 screenshots (title, play, high tide, dawn)

## Tests

```sh
node --test tests/state.test.mjs   # 9 unit tests, pure logic
node tests/playtest.mjs            # 17 headless checks + 4 screenshots
```

## Screenshots

`screenshots/`: 1-start.jpg (title + rules), 2-play.jpg (mid-game,
scored word + tide feedback), 3-tide.jpg (HIGH TIDE warning),
4-end.jpg (dawn end-of-round screen). All 1280×800 JPEG, ≤256 KiB.

## License

MIT — see LICENSE.
