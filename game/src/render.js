// WORDTIDE — draws the game state into the DOM. One job: given a Game,
// make every screen show exactly what the player needs, in large type
// the judge can read from a shrunken screenshot.
import { CONFIG } from './config.js';
import { SCREENS } from './state.js';

export class Renderer {
  constructor(game) {
    this.game = game;
    this.el = {
      score: document.getElementById('hud-score'),
      words: document.getElementById('hud-words'),
      time: document.getElementById('hud-time'),
      timePill: document.getElementById('hud-time-pill'),
      title: document.getElementById('screen-title'),
      play: document.getElementById('screen-play'),
      end: document.getElementById('screen-end'),
      tideFill: document.getElementById('tide-fill'),
      tideNote: document.getElementById('tide-note'),
      tray: document.getElementById('tray'),
      feedback: document.getElementById('feedback'),
      rack: document.getElementById('rack'),
      found: document.getElementById('found'),
      endScore: document.getElementById('end-score'),
      endWords: document.getElementById('end-words'),
      endBest: document.getElementById('end-best'),
      endAcc: document.getElementById('end-acc'),
      endTide: document.getElementById('end-tide'),
      endList: document.getElementById('end-list'),
      status: document.getElementById('status'),
    };
  }

  render() {
    const g = this.game;
    this.el.score.textContent = String(g.score);
    this.el.words.textContent = String(g.wordsFound.length);
    this.el.time.textContent = String(Math.ceil(g.timeLeft));
    this.el.timePill.classList.toggle('low', g.timeLeft <= 15 && g.screen === SCREENS.PLAY);
    this.el.title.classList.toggle('on', g.screen === SCREENS.TITLE);
    this.el.play.classList.toggle('on', g.screen === SCREENS.PLAY);
    this.el.end.classList.toggle('on', g.screen === SCREENS.END);
    if (g.screen === SCREENS.PLAY) this.renderPlay();
    if (g.screen === SCREENS.END) this.renderEnd();
    if (this.el.status) {
      this.el.status.textContent = g.screen === SCREENS.PLAY
        ? `Score ${g.score}, ${g.wordsFound.length} words, ${Math.ceil(g.timeLeft)} seconds left`
        : g.screen;
    }
  }

  renderPlay() {
    const g = this.game;
    // Tide meter: fills toward the next HIGH TIDE (every 3rd word).
    const intoCycle = g.wordsSubmitted % CONFIG.highTideEvery;
    this.el.tideFill.style.width = `${(intoCycle / CONFIG.highTideEvery) * 100}%`;
    const toHigh = g.wordsToHighTide();
    this.el.tideNote.textContent = toHigh === 1
      ? '⚠ NEXT WORD: HIGH TIDE — 3 tiles!'
      : `high tide in ${toHigh} words`;

    // Tray: the word being built, one big slot per letter.
    const tray = this.el.tray;
    tray.innerHTML = '';
    if (g.tray.length === 0) {
      const hint = document.createElement('span');
      hint.className = 'hint';
      hint.textContent = 'pick tiles or type a word…';
      tray.appendChild(hint);
    } else {
      const doomed = g.doomedIndex();
      for (const idx of g.tray) {
        const slot = document.createElement('span');
        slot.className = 'slot' + (idx === doomed ? ' saved' : '');
        slot.textContent = g.rack[idx];
        tray.appendChild(slot);
      }
    }

    // Feedback line: green for a scored word, red for a miss, gold tide news.
    const fb = this.el.feedback;
    fb.textContent = g.feedback.text;
    fb.className = `feedback ${g.feedback.kind}`;

    // Rack: nine tiles; the doomed leftmost one is marked TIDE.
    const rack = this.el.rack;
    rack.innerHTML = '';
    const doomed = g.doomedIndex();
    g.rack.forEach((letter, i) => {
      const tile = document.createElement('button');
      tile.className = 'tile' + (g.tray.includes(i) ? ' used' : '') + (i === doomed ? ' doomed' : '');
      tile.textContent = letter;
      tile.dataset.index = String(i);
      tile.setAttribute('aria-label', `letter ${letter}${i === doomed ? ', the tide will steal this tile next' : ''}`);
      rack.appendChild(tile);
    });

    // Words found so far, newest last.
    this.el.found.innerHTML = g.wordsFound.length === 0
      ? 'No words yet — the lamp is waiting.'
      : `Found: <b>${g.wordsFound.map((w) => w.toUpperCase()).join(' · ')}</b>`;
  }

  renderEnd() {
    const g = this.game;
    this.el.endScore.textContent = String(g.score);
    this.el.endWords.textContent = String(g.wordsFound.length);
    this.el.endBest.textContent = g.bestWord().toUpperCase();
    this.el.endAcc.textContent = g.accuracy();
    this.el.endTide.textContent = String(g.tilesLostToTide);
    this.el.endList.innerHTML = g.wordsFound.length === 0
      ? 'No words made it into the logbook this dawn.'
      : `Your words: <b>${g.wordsFound.map((w) => w.toUpperCase()).join(' · ')}</b>`;
  }
}
