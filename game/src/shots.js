// WORDTIDE — deterministic setups for the entry's screenshots. Each shot
// is a real render of the game's own code: the same state machine and the
// same renderer a player sees, driven forward with real submits.
// ?shot=start shows the title + rules, ?shot=play mid-game with a scored
// word and its tide feedback, ?shot=tide the HIGH TIDE warning with a
// doomed tile about to be washed away, ?shot=end the dawn end-of-round
// screen. ?seed= picks the deal (default 7).
import { SCREENS } from './state.js';

// Type a word by picking its letters from the rack, in order.
function typeWord(game, word) {
  game.clearTray();
  for (const ch of word.toUpperCase()) {
    for (let i = 0; i < game.rack.length; i += 1) {
      if (game.rack[i] === ch && !game.tray.includes(i)) {
        game.pickTile(i);
        break;
      }
    }
  }
  return game.trayWord();
}

export function setupShot(game, name) {
  if (name === 'play') {
    game.start();
    // One real scored word, then a second word half-built in the tray:
    // the feedback line shows the points and the tide's theft.
    const first = game.canFormAnyWord();
    if (first) { typeWord(game, first); game.submit(); }
    const second = game.canFormAnyWord();
    if (second) {
      game.clearTray();
      // Build all but the last letter, so the tray shows a word in progress.
      typeWord(game, second.slice(0, -1));
    }
    game.timeLeft = 47;
    return;
  }
  if (name === 'tide') {
    game.start();
    // Two real words in, so the next submit is a HIGH TIDE: the meter is
    // full, the warning is up, and a doomed tile sits marked in the rack.
    for (let n = 0; n < 2; n += 1) {
      const w = game.canFormAnyWord();
      if (!w) break;
      typeWord(game, w);
      game.submit();
    }
    const next = game.canFormAnyWord();
    if (next) typeWord(game, next);
    game.timeLeft = 31;
    return;
  }
  if (name === 'end') {
    game.start();
    // A full short round, played for real: several scored words, one
    // miss, then the clock runs out at dawn.
    for (let n = 0; n < 4; n += 1) {
      const w = game.canFormAnyWord();
      if (!w) break;
      typeWord(game, w);
      game.submit();
    }
    // One wrong guess, for an honest accuracy line.
    game.clearTray();
    typeWord(game, 'ZZQ');
    game.submit();
    game.tick(90);
    return;
  }
  // Unknown shot name (or 'start'): plain title screen.
  game.screen = SCREENS.TITLE;
}
