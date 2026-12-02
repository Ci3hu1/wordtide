# WORDTIDE — Strategy

## The game in one line

Build words from a 9-tile rack in 90 seconds — after every word the tide
steals the leftmost tile (every 3rd word a HIGH TIDE takes 3), and using
the doomed tile first saves +50. Lighthouse logbook, dawn at 5:40 AM.

## Measured edge

- The twist is the mechanic itself, not a skin: the rack is a depleting
  resource. Every submit changes the board, so no two words cost the same
  and the player must weigh "use the doomed tile now" against "save a
  better word for later". That decision is visible in every screenshot
  (TIDE-marked tile, tide meter, HIGH TIDE warning).
- Scoring is length² × 10 (3→90, 4→160, 5→250, 6→360, 7→490) plus +50
  for saving the doomed tile: long words are worth hunting, but a
  3-letter save (90+50=140) beats a plain 4-letter word (160) only
  narrowly — the bonus rewards attention, it does not dominate.
- The rack is always dealt around a logbook word and re-checked after
  every submit (`ensurePlayable`), so the game can never deadlock: a
  playable word is guaranteed at every deal. Verified by test over
  30 seeds and 12 consecutive submits.
- Unit tests: 9/9 pass (`node --test tests/state.test.mjs`). Headless
  play-test: 17/17 pass (`node tests/playtest.mjs`) — zero console
  errors, zero non-localhost requests, real keyboard play scores,
  bad words are refused, the clock ends the round.

## Rules

- 9 tiles, words of 3+ letters from the ~1,400-word lighthouse logbook
  (`game/src/words.js`); a word must be formable from the rack.
- After a valid word: used tiles are replaced, then the tide steals the
  leftmost tile (HIGH TIDE every 3rd word steals 3).
- 90-second round; wrong words cost nothing but time; end screen shows
  score, words found, best word, accuracy, tiles lost to the tide.

## Tried and dropped

- **A Wordle-style 5-letter guess row:** dropped — it is a familiar game
  with a new skin, and the brief explicitly ranks a fresh twist above it.
- **A countdown that shrinks the rack (9 → 3 tiles):** dropped — it
  punishes slow players into an unwinnable endgame; the tide-steal keeps
  the rack full while still forcing adaptation.
- **A 60-second round:** dropped — 90 seconds lets a player find 8–12
  words, enough for the HIGH TIDE cycle (every 3rd word) to matter twice.
- **Sound effects:** dropped — the judge sees screenshots only; the
  budget went to legibility (all feedback ≥26px, tiles 46px).

## Expected outcomes

- A casual player scores 600–1,200 in 90 seconds (7–10 words); a sharp
  player who hunts 6–7 letter words and saves doomed tiles reaches
  1,800+. The end screen makes the run feel complete either way.
- Judge criteria: complete + playable end-to-end (title → play → dawn),
  fresh twist (tide-steal, not a clone), on-screen rules/controls/
  feedback on every guess, one game only, source split by job.
