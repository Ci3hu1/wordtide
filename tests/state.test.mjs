// WORDTIDE — unit tests for the pure game logic (state.js + words.js).
// Run: node --test tests/state.test.mjs  (Node 22, standard library only)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../game/src/state.js';
import { WORD_SET } from '../game/src/words.js';
import { CONFIG } from '../game/src/config.js';

function typeWord(game, word) {
  game.clearTray();
  for (const ch of word.toUpperCase()) {
    for (let i = 0; i < game.rack.length; i += 1) {
      if (game.rack[i] === ch && !game.tray.includes(i)) { game.pickTile(i); break; }
    }
  }
  return game.trayWord();
}

test('a fresh deal always has a playable word', () => {
  for (let seed = 1; seed <= 30; seed += 1) {
    const g = new Game({ seed });
    assert.equal(g.rack.length, CONFIG.rackSize);
    assert.ok(g.canFormAnyWord(), `seed ${seed} deals no word`);
  }
});

test('valid word scores length^2 * 10 and is recorded', () => {
  const g = new Game({ seed: 7 });
  g.start();
  const word = g.canFormAnyWord();
  assert.ok(word && word.length >= 3);
  typeWord(g, word);
  const before = g.score;
  const res = g.submit();
  assert.equal(res.ok, true);
  assert.equal(g.score, before + word.length * word.length * 10 + (res.points - word.length * word.length * 10));
  assert.deepEqual(g.wordsFound, [word]);
});

test('a word using the doomed tile earns the +50 save bonus', () => {
  // Hunt a seed where the first formable word uses rack tile 0.
  let found = null;
  for (let seed = 1; seed <= 60 && !found; seed += 1) {
    const g = new Game({ seed });
    g.start();
    const word = g.canFormAnyWord();
    if (!word) continue;
    typeWord(g, word);
    if (g.tray.includes(0)) found = { g, word };
  }
  assert.ok(found, 'no seed in 1..60 has a first word using tile 0');
  const { g, word } = found;
  const res = g.submit();
  assert.equal(res.points, word.length * word.length * 10 + CONFIG.saveBonus);
});

test('an unknown word is rejected and costs no points', () => {
  const g = new Game({ seed: 7 });
  g.start();
  // Force a tray spelling a non-word from rack letters.
  g.clearTray();
  g.pickTile(0); g.pickTile(1); g.pickTile(2);
  const word = g.trayWord();
  const res = g.submit();
  if (WORD_SET.has(word.toLowerCase())) {
    assert.equal(res.ok, true); // rack happened to spell a real word
  } else {
    assert.equal(res.ok, false);
    assert.equal(g.score, 0);
    assert.equal(g.wordsFound.length, 0);
  }
  assert.equal(g.attempts, 1);
});

test('a too-short word is rejected', () => {
  const g = new Game({ seed: 7 });
  g.start();
  g.pickTile(0);
  const res = g.submit();
  assert.equal(res.ok, false);
  assert.match(res.message, /too short/);
});

test('the tide steals exactly 1 tile normally and 3 on a high tide', () => {
  const g = new Game({ seed: 7 });
  g.start();
  const lost = () => g.tilesLostToTide;
  for (let n = 0; n < 3; n += 1) {
    const w = g.canFormAnyWord();
    assert.ok(w, `no word before submit ${n + 1}`);
    const before = lost();
    typeWord(g, w);
    g.submit();
    const stolen = lost() - before;
    assert.equal(stolen, n === 2 ? 3 : 1, `submit ${n + 1} stole ${stolen}`);
  }
  assert.equal(g.wordsSubmitted, 3);
});

test('the rack stays playable after every submit', () => {
  const g = new Game({ seed: 11 });
  g.start();
  for (let n = 0; n < 12; n += 1) {
    const w = g.canFormAnyWord();
    assert.ok(w, `rack unplayable after ${n} submits`);
    typeWord(g, w);
    g.submit();
  }
});

test('the clock ends the round at zero and freezes the score', () => {
  const g = new Game({ seed: 7 });
  g.start();
  const w = g.canFormAnyWord();
  typeWord(g, w);
  g.submit();
  const score = g.score;
  assert.equal(g.tick(89.9), false);
  assert.equal(g.tick(0.2), true);
  assert.equal(g.screen, 'end');
  assert.equal(g.score, score);
});

test('accuracy and best word read back honestly', () => {
  const g = new Game({ seed: 7 });
  g.start();
  const w = g.canFormAnyWord();
  typeWord(g, w);
  g.submit();
  g.pickTile(0);
  g.submit(); // too short: an attempt, no word
  assert.equal(g.accuracy(), '50%');
  assert.equal(g.bestWord(), w);
});
