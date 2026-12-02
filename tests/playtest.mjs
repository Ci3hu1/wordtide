// WORDTIDE — headless play-test + screenshot taker. Drives the cached
// Chromium over CDP with Node's built-in WebSocket (no dependencies).
// Usage: node tests/playtest.mjs [--shots-only]
// Checks: page loads with no console errors and no network request outside
// localhost; the game starts, a typed word scores, a bad word is refused,
// the clock ends the round; then takes 4 screenshots (title, play, high
// tide, end) into screenshots/ as JPEGs at 1280x800.
// Exit code 0 only when every check passes and every screenshot is written.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const repo = join(here, '..');
const shotsOnly = process.argv.includes('--shots-only');
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`;
const PORT = 9223;
const BASE = 'http://localhost:8080';

const failures = [];
const notes = [];
function check(name, ok, detail = '') {
  if (ok) notes.push(`PASS ${name}${detail ? ` — ${detail}` : ''}`);
  else failures.push(`FAIL ${name}${detail ? ` — ${detail}` : ''}`);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch { /* not up yet */ }
    await sleep(250);
  }
  return false;
}

// --- static server (serve.ts) ------------------------------------------------
const server = spawn('node', ['serve.ts'], { cwd: repo, stdio: 'ignore' });
if (!(await waitFor(`${BASE}/index.html`))) {
  console.error('static server did not come up');
  server.kill();
  process.exit(1);
}

// --- chromium ----------------------------------------------------------------
rmSync('/tmp/wordtide-chrome-profile', { recursive: true, force: true });
const chrome = spawn(CHROME, [
  '--headless=new',
  '--no-sandbox',
  '--disable-dev-shm-usage',
  `--remote-debugging-port=${PORT}`,
  '--window-size=1280,800',
  '--user-data-dir=/tmp/wordtide-chrome-profile',
  'about:blank',
], { stdio: 'ignore' });
if (!(await waitFor(`http://localhost:${PORT}/json/version`))) {
  console.error('chromium did not come up');
  server.kill();
  chrome.kill();
  process.exit(1);
}

const targets = await (await fetch(`http://localhost:${PORT}/json/list`)).json();
const page = targets.find((t) => t.type === 'page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });

let nextId = 1;
const pending = new Map();
const consoleErrors = [];
const networkUrls = [];
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(msg.error.message));
    else resolve(msg.result);
  } else if (msg.method === 'Runtime.exceptionThrown') {
    consoleErrors.push(`exception: ${msg.params.exceptionDetails.text} ${msg.params.exceptionDetails.exception?.description ?? ''}`);
  } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    consoleErrors.push(`console.error: ${msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ')}`);
  } else if (msg.method === 'Network.requestWillBeSent') {
    networkUrls.push(msg.params.request.url);
  }
};
function send(method, params = {}) {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}
async function evaluate(expression) {
  const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (res.exceptionDetails) throw new Error(`evaluate failed: ${JSON.stringify(res.exceptionDetails)}`);
  return res.result.value;
}
async function key(type, keyName, code, vk) {
  await send('Input.dispatchKeyEvent', { type, key: keyName, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
}
async function typeKey(k) {
  const vk = k.toUpperCase().charCodeAt(0);
  await key('keyDown', k, `Key${k.toUpperCase()}`, vk);
  await key('keyUp', k, `Key${k.toUpperCase()}`, vk);
}
async function navigate(url) {
  await send('Page.navigate', { url });
  await sleep(1500);
}
async function screenshot(path) {
  const res = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
  writeFileSync(path, Buffer.from(res.data, 'base64'));
}

await send('Page.enable');
await send('Runtime.enable');
await send('Network.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });

const shotsDir = join(repo, 'screenshots');
mkdirSync(shotsDir, { recursive: true });
const shots = JSON.parse((await import('node:fs')).readFileSync(join(repo, 'shots.json'), 'utf8'));

try {
  if (!shotsOnly) {
    await navigate(`${BASE}/index.html?seed=7`);
    check('page loads, title screen shown', await evaluate(`document.getElementById('screen-title').classList.contains('on')`));
    check('no console errors on load', consoleErrors.length === 0, consoleErrors.join(' | '));
    check('no network requests outside localhost', networkUrls.every((u) => u.startsWith('http://localhost:8080') || u.startsWith('data:') || u === 'about:blank'), networkUrls.filter((u) => !u.startsWith('http://localhost:8080')).join(', '));

    // Start with Enter, type a real word from the rack, submit, score rises.
    await key('keyDown', 'Enter', 'Enter', 13);
    await key('keyUp', 'Enter', 'Enter', 13);
    await sleep(300);
    check('Enter starts the round', await evaluate(`window.__game.screen === 'play'`));
    const word = await evaluate(`window.__game.canFormAnyWord()`);
    check('a word is formable from the dealt rack', typeof word === 'string' && word.length >= 3, word);
    for (const ch of word) { await typeKey(ch); await sleep(60); }
    check('typed word appears in the tray', await evaluate(`window.__game.trayWord().toLowerCase() === '${word}'`));
    await key('keyDown', 'Enter', 'Enter', 13);
    await key('keyUp', 'Enter', 'Enter', 13);
    await sleep(300);
    const score = await evaluate(`window.__game.score`);
    check('valid word scores points', score > 0, `score=${score}`);
    check('feedback names the word and the tide', await evaluate(`document.getElementById('feedback').textContent.includes('${word.toUpperCase()}')`));
    check('tide stole a tile after the word', await evaluate(`window.__game.tilesLostToTide === 1`));

    // A nonsense word is refused and costs no points.
    await evaluate(`window.__game.clearTray()`);
    const before = await evaluate(`window.__game.score`);
    await evaluate(`(() => { const g = window.__game; g.pickTile(0); g.pickTile(1); g.pickTile(2); })()`);
    const junk = await evaluate(`window.__game.trayWord()`);
    await key('keyDown', 'Enter', 'Enter', 13);
    await key('keyUp', 'Enter', 'Enter', 13);
    await sleep(200);
    const after = await evaluate(`window.__game.score`);
    check('bad word refused, score unchanged (or word was real)', after === before || junk.length < 3, `tray=${junk} before=${before} after=${after}`);

    // The clock ends the round.
    await evaluate(`window.__game.timeLeft = 0.05`);
    await sleep(700);
    check('round ends at dawn screen', await evaluate(`window.__game.screen === 'end'`));
    check('end screen shows the score', await evaluate(`document.getElementById('end-score').textContent === String(window.__game.score)`));
    check('still no console errors after play', consoleErrors.length === 0, consoleErrors.join(' | '));
  }

  // Screenshots: one per shots.json entry, real renders of the game.
  for (const shot of shots) {
    await navigate(`${BASE}/index.html${shot.query}`);
    await sleep(400);
    const path = join(shotsDir, shot.name);
    await screenshot(path);
    const size = statSync(path).size;
    check(`screenshot ${shot.name} written (<=256 KiB)`, size <= 262144 && size > 10000, `${size} bytes`);
  }
} catch (err) {
  failures.push(`FAIL exception: ${err.message}`);
} finally {
  ws.close();
  chrome.kill();
  server.kill();
}

for (const n of notes) console.log(n);
for (const f of failures) console.log(f);
console.log(failures.length === 0 ? 'ALL CHECKS PASSED' : `${failures.length} CHECK(S) FAILED`);
process.exit(failures.length === 0 ? 0 : 1);
