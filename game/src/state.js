// WORDTIDE — the game state. Pure logic, no DOM: the rack, the word
// tray, the tide, the score and the round clock. render.js draws it,
// input.js drives it, shots.js fast-forwards it for screenshots.
import { CONFIG } from './config.js';
import { WORDS, WORD_SET } from './words.js';
import { mulberry32, pick, shuffle } from './random.js';

// English letter frequencies for filler tiles (percent-ish weights).
const LETTER_BAG = 'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ';

export const SCREENS = { TITLE: 'title', PLAY: 'play', END: 'end' };

export class Game {
  constructor({ seed = null } = {}) {
    this.seed = seed === null ? (Date.now() % 2147483647) : seed;
    this.rand = mulberry32(this.seed);
    this.screen = SCREENS.TITLE;
    this.reset();
  }

  reset() {
    this.score = 0;
    this.wordsFound = [];
    this.attempts = 0;
    this.tilesLostToTide = 0;
    this.wordsSubmitted = 0;
    this.timeLeft = CONFIG.roundSeconds;
    this.rack = [];
    this.tray = []; // indices into rack, in pick order
    this.feedback = { kind: '', text: '' };
    this.dealRack();
  }

  // Deal 9 tiles around one logbook word, so a playable word is guaranteed.
  dealRack() {
    const anchor = pick(this.rand, WORDS.filter((w) => w.length >= CONFIG.minWord));
    const letters = shuffle(this.rand, anchor.toUpperCase().split(''));
    while (letters.length < CONFIG.rackSize) {
      letters.push(LETTER_BAG[Math.floor(this.rand() * LETTER_BAG.length)]);
    }
    this.rack = shuffle(this.rand, letters.slice(0, CONFIG.rackSize));
    this.tray = [];
    this.ensurePlayable();
  }

  // Letters currently in the tray, as a word.
  trayWord() {
    return this.tray.map((i) => this.rack[i]).join('');
  }

  // Rack letters not currently in the tray.
  freeLetters() {
    const used = new Set(this.tray);
    return this.rack.filter((_, i) => !used.has(i));
  }

  // Is there any logbook word of the minimum length formable from the free letters?
  canFormAnyWord() {
    const free = this.freeLetters();
    const counts = {};
    for (const ch of free) counts[ch] = (counts[ch] || 0) + 1;
    for (const word of WORDS) {
      if (word.length < CONFIG.minWord || word.length > free.length) continue;
      const need = {};
      let ok = true;
      for (const ch of word.toUpperCase()) {
        need[ch] = (need[ch] || 0) + 1;
        if (need[ch] > (counts[ch] || 0)) { ok = false; break; }
      }
      if (ok) return word;
    }
    return null;
  }

  // After a deal or a tide, make sure at least one word is formable:
  // swap in letters from a fresh anchor word until one is.
  ensurePlayable() {
    let guard = 0;
    while (!this.canFormAnyWord() && guard < 40) {
      guard += 1;
      const anchor = pick(this.rand, WORDS.filter((w) => w.length >= CONFIG.minWord));
      const idx = Math.floor(this.rand() * this.rack.length);
      this.rack[idx] = anchor[Math.floor(this.rand() * anchor.length)].toUpperCase();
    }
  }

  // The tide is about to steal the leftmost tile of the rack (index 0):
  // it is marked TIDE on screen, and using it in a word saves +50.
  // After a submit the tide replaces rack[0] (and rack[1], rack[2] on a
  // HIGH TIDE), so index 0 is always the tile in danger.
  doomedIndex() {
    return this.rack.length > 0 ? 0 : -1;
  }

  // How many words until the next HIGH TIDE (0 means the next word is one).
  wordsToHighTide() {
    return CONFIG.highTideEvery - (this.wordsSubmitted % CONFIG.highTideEvery);
  }

  pickTile(index) {
    if (this.screen !== SCREENS.PLAY) return false;
    if (this.tray.includes(index)) return false;
    if (this.tray.length >= 7) return false;
    this.tray.push(index);
    return true;
  }

  unpickTile() {
    this.tray.pop();
  }

  clearTray() {
    this.tray = [];
  }

  shuffleRack() {
    const used = new Set(this.tray);
    const freeIdx = this.rack.map((_, i) => i).filter((i) => !used.has(i));
    const letters = shuffle(this.rand, freeIdx.map((i) => this.rack[i]));
    freeIdx.forEach((idx, k) => { this.rack[idx] = letters[k]; });
  }

  scoreFor(word) {
    return word.length * word.length * CONFIG.scorePerLetterSquared;
  }

  // Submit the tray as a word. Returns { ok, points, message, kind }.
  submit() {
    const word = this.trayWord();
    this.attempts += 1;
    if (word.length < CONFIG.minWord) {
      this.feedback = { kind: 'bad', text: `"${word || '—'}" is too short — the logbook needs ${CONFIG.minWord}+ letters.` };
      return { ok: false, points: 0, message: this.feedback.text, kind: 'bad' };
    }
    if (!WORD_SET.has(word.toLowerCase())) {
      this.feedback = { kind: 'bad', text: `"${word.toUpperCase()}" is not in the lighthouse logbook — try again.` };
      return { ok: false, points: 0, message: this.feedback.text, kind: 'bad' };
    }
    const lower = word.toLowerCase();
    const doomed = this.doomedIndex();
    const savedDoomed = doomed !== -1 && this.tray.includes(doomed);
    let points = this.scoreFor(lower);
    if (savedDoomed) points += CONFIG.saveBonus;
    this.score += points;
    this.wordsFound.push(lower);
    this.wordsSubmitted += 1;

    // Replace the used tiles with fresh letters from the bag.
    const usedSet = new Set(this.tray);
    this.rack = this.rack.map((ch, i) => (usedSet.has(i)
      ? LETTER_BAG[Math.floor(this.rand() * LETTER_BAG.length)] : ch));
    this.tray = [];

    // THE TIDE: steal the leftmost remaining tile; every 3rd word is a
    // HIGH TIDE and steals three.
    const highTide = this.wordsSubmitted % CONFIG.highTideEvery === 0;
    const steals = highTide ? CONFIG.highTideSteals : 1;
    let stolen = 0;
    // Steal the leftmost `steals` distinct tiles (index s each time):
    // a HIGH TIDE really washes three tiles away, not one slot thrice.
    for (let s = 0; s < steals && s < this.rack.length; s += 1) {
      this.rack[s] = LETTER_BAG[Math.floor(this.rand() * LETTER_BAG.length)];
      stolen += 1;
      this.tilesLostToTide += 1;
    }
    this.ensurePlayable();

    const tideText = highTide
      ? `HIGH TIDE! The sea washed away ${stolen} tiles.`
      : `The tide stole a tile and washed in a new one.`;
    this.feedback = {
      kind: savedDoomed ? 'good' : 'tide',
      text: `${word.toUpperCase()} +${points}${savedDoomed ? ' — saved from the tide! +50' : ''} · ${tideText}`,
    };
    return { ok: true, points, message: this.feedback.text, kind: this.feedback.kind, highTide };
  }

  // Advance the round clock by dt seconds. Returns true when time ran out.
  tick(dt) {
    if (this.screen !== SCREENS.PLAY) return false;
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.screen = SCREENS.END;
      return true;
    }
    return false;
  }

  start() {
    this.reset();
    this.screen = SCREENS.PLAY;
    this.feedback = { kind: '', text: 'Build your first word — the tide is coming.' };
  }

  bestWord() {
    let best = '';
    for (const w of this.wordsFound) if (w.length > best.length) best = w;
    return best || '—';
  }

  accuracy() {
    if (this.attempts === 0) return '—';
    return `${Math.round((this.wordsFound.length / this.attempts) * 100)}%`;
  }
}
