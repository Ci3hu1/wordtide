// WORDTIDE — boot and frame loop. Sizes the game to the window, ticks
// the round clock at 60 Hz, and exposes the game on window.__game so
// play-tests can drive it. ?shot=start|play|tide|end renders a
// deterministic screenshot setup (see shots.js); ?seed= picks its deal.
import { CONFIG } from './config.js';
import { Game } from './state.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { setupShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seedParam = params.get('seed');
const seed = seedParam === null ? null : Number(seedParam) || 7;

const game = new Game({ seed });
const renderer = new Renderer(game);
const input = new Input(game, renderer);

// Screenshot setups run once, synchronously, before the first frame.
const shot = params.get('shot');
if (shot) setupShot(game, shot);

// Exposed for automated play-testing (and curious players).
window.__game = game;
window.__input = input;

let last = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.1, (nowMs - last) / 1000);
  last = nowMs;
  game.tick(dt);
  renderer.render();
  requestAnimationFrame(frame);
}
renderer.render();
requestAnimationFrame(frame);
