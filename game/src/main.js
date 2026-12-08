// Tasik Strikers — bootstrap + fixed-step game loop.
// The game is a 5-a-side arcade soccer match: Tasik Strikers (blue, you)
// vs Cipedes Rovers (red, AI), 90 minutes on the clock in 2 real minutes.
// ?shot=title|kickoff|goal|fulltime stages a deterministic screenshot scene.

import { createGame } from './game.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = createAudio();
const input = createInput(canvas);
const game = createGame(audio);

const params = new URLSearchParams(location.search);
const staged = applyShot(game, params);

// Test hooks: the Playwright verifier drives the game through these.
window.__game = {
  state: () => game.state.screen,
  score: () => ({ ...game.state.score }),
  clock: () => game.clockText(),
  elapsed: () => game.state.elapsed,
  result: () => game.result(),
  ball: () => ({ ...game.state.ball }),
  controlled: () => {
    const p = game.state.players[game.state.controlled];
    return { x: p.x, y: p.y, team: p.team, num: p.num };
  },
  players: () => game.state.players.map((p) => ({ team: p.team, num: p.num, role: p.role, x: p.x, y: p.y })),
  debug: game.debug,
  start: () => game.startMatch(),
  click: (x, y) => game.handleClick(x, y),
};

canvas.addEventListener('mousedown', () => audio.unlock());
window.addEventListener('keydown', () => audio.unlock(), { once: true });

let last = performance.now();
let time = 0;
function frame(now) {
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.05) dt = 0.05; // tab-switch guard
  time += dt;
  const s = game.state;

  if (input.wasPressed('mute')) {
    const muted = audio.toggleMute();
    s.message = muted ? 'MUTED' : 'SOUND ON';
    s.messageTimer = 1;
  }
  if (input.wasPressed('help') && (s.screen === 'play' || s.screen === 'help')) {
    if (s.screen === 'play') { s.helpFrom = 'play'; s.screen = 'help'; }
    else s.screen = s.helpFrom;
    input.clearPressed();
  }
  if (input.wasPressed('start') && s.screen === 'title') game.startMatch();
  if (input.wasPressed('restart') && s.screen === 'fulltime') game.startMatch();
  const click = input.takeClick();
  if (click) game.handleClick(click.x, click.y);
  if (s.screen === 'help') {
    if (click) s.screen = s.helpFrom;
  }

  // Staged screenshot scenes hold still (the goal scene keeps its timer
  // frozen so the celebration never advances mid-shot).
  if (!staged) game.update(dt, input);
  render(ctx, game, time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
