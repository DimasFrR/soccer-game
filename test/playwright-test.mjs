// Automated headless-Chrome checks for Tasik Strikers.
// Serves game/ on localhost, drives it with Playwright, plays a full match
// end-to-end (title -> kick off -> move -> kick -> scripted goal -> goal
// celebration -> kickoff again -> full time -> play again), collects console
// errors and network requests, and takes the real screenshots that ship in
// screenshots/.
//
// Run from the soccer-game work dir:
//   ~/workspace/tools/node26/bin/node test/playwright-test.mjs
// Uses playwright-core from the token-radar workspace's node_modules.

import http from 'node:http';
import { createReadStream, statSync, mkdirSync, existsSync } from 'node:fs';
import { extname, join, normalize, resolve, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('/home/hatch/workspace/makefun-token-radar/node_modules/playwright-core');

const here = dirname(fileURLToPath(import.meta.url));
const workDir = resolve(here, '..');
const gameRoot = resolve(workDir, 'game');
const shotsDir = resolve(workDir, 'screenshots');
mkdirSync(shotsDir, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg' };

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  let pathname = url.pathname;
  try { pathname = decodeURIComponent(pathname); } catch { res.writeHead(400).end(); return; }
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = resolve(join(gameRoot, normalize(pathname)));
  if (file !== gameRoot && !file.startsWith(gameRoot + sep)) { res.writeHead(403).end(); return; }
  let size;
  try { size = statSync(file).size; } catch { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream', 'content-length': size });
  createReadStream(file).pipe(res);
});

const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen));
const port = server.address().port;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

const consoleErrors = [];
const pageErrors = [];
const requests = [];
const failedRequests = [];
page.on('console', (msg) => { if (msg.type() === 'error') consoleErrors.push(msg.text()); });
page.on('pageerror', (err) => pageErrors.push(String(err)));
page.on('request', (req) => requests.push(req.url()));
page.on('requestfailed', (req) => failedRequests.push(`${req.url()} :: ${req.failure()?.errorText}`));

async function waitState(predicate, desc, timeoutMs = 20000) {
  try {
    await page.waitForFunction(predicate, undefined, { timeout: timeoutMs });
    check(desc, true);
    return true;
  } catch {
    check(desc, false, `timed out after ${timeoutMs}ms (state: ${await page.evaluate(() => window.__game.state())})`);
    return false;
  }
}

const g = (expr) => page.evaluate(expr);

// ---- 1. Title screen loads -------------------------------------------------
await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'load' });
await sleep(600);
check('title screen shows', (await g(`window.__game.state()`)) === 'title');
check('canvas present', await page.evaluate(() => !!document.getElementById('game')));
check('clock reads 00:00 at start', (await g(`window.__game.clock()`)) === '00:00');
check('score starts 0-0', JSON.stringify(await g(`window.__game.score()`)) === JSON.stringify({ home: 0, away: 0 }));

// ---- 2. Kick off via the button --------------------------------------------
await page.mouse.click(640, 595); // KICK OFF button
await waitState(() => window.__game.state() === 'countdown', 'countdown starts after KICK OFF click');
await waitState(() => window.__game.state() === 'play', 'match reaches play after countdown', 15000);
check('clock advances in play', (await g(`window.__game.elapsed()`)) > 0);

// ---- 3. Keyboard movement ---------------------------------------------------
const before = await g(`window.__game.controlled()`);
await page.keyboard.down('ArrowRight');
await sleep(600);
await page.keyboard.up('ArrowRight');
const after = await g(`window.__game.controlled()`);
check('ArrowRight moves the controlled player', after.x - before.x > 20, `dx=${(after.x - before.x).toFixed(1)}`);
const beforeUp = await g(`window.__game.controlled()`);
await page.keyboard.down('ArrowUp');
await sleep(400);
await page.keyboard.up('ArrowUp');
const afterUp = await g(`window.__game.controlled()`);
check('ArrowUp moves the controlled player', beforeUp.y - afterUp.y > 10, `dy=${(beforeUp.y - afterUp.y).toFixed(1)}`);

// ---- 4. Click-to-move --------------------------------------------------------
await page.mouse.click(900, 300);
await sleep(800);
const moved = await g(`window.__game.controlled()`);
check('click-to-move runs the player toward the click', Math.abs(moved.x - 900) < 220 && Math.abs(moved.y - 300) < 220, `at (${moved.x.toFixed(0)}, ${moved.y.toFixed(0)})`);

// ---- 5. Kick (Space) ---------------------------------------------------------
const ctrl = await g(`window.__game.controlled()`);
await g(`window.__game.debug.placeBall(${ctrl.x + 20}, ${ctrl.y}, 0, 0)`);
await sleep(120);
await page.keyboard.press('Space');
await sleep(150);
const ballSpeed = await g(() => { const b = window.__game.ball(); return Math.hypot(b.vx, b.vy); });
check('Space kicks the ball', ballSpeed > 100, `speed=${ballSpeed.toFixed(0)} px/s`);

// ---- 6. AI opponents move ----------------------------------------------------
const awayBefore = await g(`window.__game.players().filter((p) => p.team === 'away').map((p) => [p.x, p.y])`);
await sleep(1200);
const awayAfter = await g(`window.__game.players().filter((p) => p.team === 'away').map((p) => [p.x, p.y])`);
const aiMoved = awayBefore.some(([x, y], i) => Math.hypot(awayAfter[i][0] - x, awayAfter[i][1] - y) > 5);
check('AI players move during play', aiMoved);

// ---- 7. Scripted goal (home scores) ------------------------------------------
await g(`window.__game.debug.placePlayer('away', 1, 200, 150)`); // keeper out of the way
await g(`window.__game.debug.placeBall(1120, 370, 520, 0)`); // rolling into the right goal
const goalSeen = await waitState(() => window.__game.state() === 'goal', 'goal screen shows after the ball crosses the line', 10000);
if (goalSeen) {
  check('score is 1-0 after the goal', JSON.stringify(await g(`window.__game.score()`)) === JSON.stringify({ home: 1, away: 0 }));
}
await waitState(() => window.__game.state() === 'play', 'match resumes with a kickoff after the celebration', 20000);
check('score stays 1-0 after the restart', JSON.stringify(await g(`window.__game.score()`)) === JSON.stringify({ home: 1, away: 0 }));

// ---- 8. Help overlay ---------------------------------------------------------
await page.keyboard.press('h');
await sleep(200);
check('H opens help', (await g(`window.__game.state()`)) === 'help');
await page.keyboard.press('h');
await sleep(200);
check('H closes help back to play', (await g(`window.__game.state()`)) === 'play');
await page.keyboard.press('m');
await sleep(150);
check('M mutes without error', (await g(`window.__game.state()`)) === 'play');

// ---- 9. Full time ------------------------------------------------------------
await g(`window.__game.debug.setElapsed(119.2)`);
await waitState(() => window.__game.state() === 'fulltime', 'full-time screen shows at 90:00', 10000);
const result = await g(`window.__game.result()`);
check('full-time result is win (1-0)', result === 'win', `result=${result}`);
check('clock reads 90:00 at full time', (await g(`window.__game.clock()`)) === '90:00');

// ---- 10. Play again ----------------------------------------------------------
await page.keyboard.press('r');
await waitState(() => window.__game.state() === 'countdown' || window.__game.state() === 'play', 'R restarts a new match', 10000);
await waitState(() => window.__game.state() === 'play', 'new match reaches play', 15000);
check('score resets to 0-0 on restart', JSON.stringify(await g(`window.__game.score()`)) === JSON.stringify({ home: 0, away: 0 }));

// ---- 11. Error / network hygiene ---------------------------------------------
check('0 console errors', consoleErrors.length === 0, consoleErrors.join(' | ').slice(0, 300));
check('0 page errors', pageErrors.length === 0, pageErrors.join(' | ').slice(0, 300));
check('0 failed requests', failedRequests.length === 0, failedRequests.join(' | ').slice(0, 300));
const external = requests.filter((u) => !u.startsWith(`http://127.0.0.1:${port}`));
check('0 external requests', external.length === 0, external.join(', ').slice(0, 300));
check('all requests local', requests.length > 0 && requests.every((u) => u.startsWith(`http://127.0.0.1:${port}`)), `${requests.length} requests`);

// ---- 12. Screenshots (staged scenes, real renders) ---------------------------
const shots = [
  ['1-title.jpg', '?shot=title&seed=1'],
  ['2-kickoff.jpg', '?shot=kickoff&seed=1'],
  ['3-goal.jpg', '?shot=goal&seed=1'],
  ['4-fulltime.jpg', '?shot=fulltime&seed=1'],
];
for (const [name, query] of shots) {
  await page.goto(`http://127.0.0.1:${port}/index.html${query}`, { waitUntil: 'load' });
  await sleep(600);
  await page.screenshot({ path: join(shotsDir, name), type: 'jpeg', quality: 82 });
  const size = statSync(join(shotsDir, name)).size;
  check(`screenshot ${name} written (${(size / 1024).toFixed(0)} KiB, cap 256 KiB)`, size > 10000 && size <= 262144);
  check(`screenshot ${name} is a real render (no blank frame)`, size > 30000, `${size} bytes`);
}

await browser.close();
server.close();

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
if (failed.length > 0) {
  console.log('FAILED:');
  for (const f of failed) console.log(` - ${f.name}${f.detail ? ` — ${f.detail}` : ''}`);
  process.exit(1);
}
