// WORDTIDE — input. One job: turn mouse clicks and key presses into
// game actions (pick a tile, submit, clear, shuffle, start, restart).
import { SCREENS } from './state.js';

export class Input {
  constructor(game, renderer, onAction) {
    this.game = game;
    this.renderer = renderer;
    this.onAction = onAction || (() => {});
    this.bind();
  }

  bind() {
    document.getElementById('rack').addEventListener('click', (event) => {
      const tile = event.target.closest('.tile');
      if (!tile) return;
      const index = Number(tile.dataset.index);
      if (this.game.tray.includes(index)) {
        // Clicking a used tile pulls it back out of the tray.
        const at = this.game.tray.indexOf(index);
        this.game.tray.splice(at, 1);
      } else {
        this.game.pickTile(index);
      }
      this.afterAction();
    });
    document.getElementById('btn-submit').addEventListener('click', () => this.submit());
    document.getElementById('btn-clear').addEventListener('click', () => {
      this.game.clearTray();
      this.afterAction();
    });
    document.getElementById('btn-shuffle').addEventListener('click', () => {
      this.game.shuffleRack();
      this.afterAction();
    });
    document.getElementById('btn-start').addEventListener('click', () => this.start());
    document.getElementById('btn-again').addEventListener('click', () => this.start());

    window.addEventListener('keydown', (event) => {
      const g = this.game;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key;
      if (g.screen === SCREENS.TITLE && (key === 'Enter' || key === ' ')) {
        event.preventDefault();
        this.start();
        return;
      }
      if (g.screen === SCREENS.END && (key === 'r' || key === 'R' || key === 'Enter')) {
        this.start();
        return;
      }
      if (g.screen !== SCREENS.PLAY) return;
      if (key === 'Enter') { this.submit(); return; }
      if (key === 'Backspace') { g.unpickTile(); this.afterAction(); return; }
      if (key === 'Escape') { g.clearTray(); this.afterAction(); return; }
      if (key === 's' || key === 'S') { g.shuffleRack(); this.afterAction(); return; }
      if (/^[a-zA-Z]$/.test(key)) {
        // Type a letter: take the first free tile showing it.
        const letter = key.toUpperCase();
        for (let i = 0; i < g.rack.length; i += 1) {
          if (g.rack[i] === letter && !g.tray.includes(i)) {
            g.pickTile(i);
            break;
          }
        }
        this.afterAction();
      }
    });
  }

  start() {
    this.game.start();
    this.afterAction();
  }

  submit() {
    const result = this.game.submit();
    this.afterAction();
    return result;
  }

  afterAction() {
    this.renderer.render();
    this.onAction();
  }
}
