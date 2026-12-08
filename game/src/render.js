// Tasik Strikers — all art drawn in code on a 2D canvas (no images).
// Pitch with stripes, mowing lines and chalk markings, two goals with nets,
// two 5-a-side teams, a ball with a shadow, a scoreboard + clock HUD, and
// the title / countdown / goal / full-time screens.

import { PITCH } from './game.js';

const W = 1280, H = 800;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPitch(ctx) {
  const { x, y, w, h } = PITCH;
  // Surround.
  ctx.fillStyle = '#0d2b18';
  ctx.fillRect(0, 0, W, H);
  // Mowing stripes.
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e4f' : '#2a8f47';
    ctx.fillRect(x + (w / stripes) * i, y, w / stripes + 1, h);
  }
  // Chalk lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fill();
  // Penalty boxes + six-yard boxes + arcs.
  for (const side of [0, 1]) {
    const bx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(bx, bx + dir * 150), y + h / 2 - 190, 150, 380);
    ctx.strokeRect(Math.min(bx, bx + dir * 62), y + h / 2 - 110, 62, 220);
    ctx.beginPath();
    ctx.arc(bx + dir * 150, y + h / 2, 78, side === 0 ? -Math.PI / 3.2 : Math.PI - Math.PI / 3.2, side === 0 ? Math.PI / 3.2 : Math.PI + Math.PI / 3.2);
    ctx.stroke();
    // Penalty spot.
    ctx.beginPath();
    ctx.arc(bx + dir * 108, y + h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    for (const cy of [y, y + h]) {
      ctx.beginPath();
      ctx.arc(bx, cy, 18, side === 0 ? (cy === y ? 0 : -Math.PI / 2) : (cy === y ? Math.PI / 2 : Math.PI), side === 0 ? (cy === y ? Math.PI / 2 : 0) : (cy === y ? Math.PI : Math.PI * 1.5));
      ctx.stroke();
    }
  }
}

function drawGoals(ctx) {
  const { x, y, w, h, goalDepth, goalHalf } = PITCH;
  const cy = y + h / 2;
  for (const side of [0, 1]) {
    const gx = side === 0 ? x - goalDepth : x + w;
    // Net: light mesh.
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(gx, cy - goalHalf, goalDepth, goalHalf * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + (goalDepth / 5) * i, cy - goalHalf);
      ctx.lineTo(gx + (goalDepth / 5) * i, cy + goalHalf);
      ctx.stroke();
    }
    for (let i = 1; i < 8; i++) {
      ctx.beginPath();
      ctx.moveTo(gx, cy - goalHalf + (goalHalf * 2 / 8) * i);
      ctx.lineTo(gx + goalDepth, cy - goalHalf + (goalHalf * 2 / 8) * i);
      ctx.stroke();
    }
    // Posts + crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(side === 0 ? x : x + w, cy - goalHalf);
    ctx.lineTo(gx, cy - goalHalf);
    ctx.lineTo(gx, cy + goalHalf);
    ctx.lineTo(side === 0 ? x : x + w, cy + goalHalf);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (const py of [cy - goalHalf, cy + goalHalf]) {
      ctx.beginPath();
      ctx.arc(side === 0 ? x : x + w, py, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawPlayer(ctx, p, isControlled, time) {
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 13, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring (pulsing).
  if (isControlled) {
    ctx.strokeStyle = `rgba(255,255,255,${0.55 + 0.35 * Math.sin(time * 5)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 21, 0, Math.PI * 2);
    ctx.stroke();
    // Direction tick above the ring.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 30);
    ctx.lineTo(p.x - 6, p.y - 21);
    ctx.lineTo(p.x + 6, p.y - 21);
    ctx.closePath();
    ctx.fill();
  }
  // Body: jersey circle with trim ring + number.
  const team = p.team === 'home'
    ? { color: '#2f7de1', dark: '#1d5cb0' }
    : { color: '#e14b4b', dark: '#b02f2f' };
  ctx.fillStyle = team.dark;
  ctx.beginPath();
  ctx.arc(p.x, p.y + 2, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = team.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
  ctx.stroke();
  // Head.
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 4, 6.5, 0, Math.PI * 2);
  ctx.fill();
  // Number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 6);
  // GK gloves: yellow cuffs.
  if (p.role === 'GK') {
    ctx.fillStyle = '#ffd83d';
    ctx.beginPath();
    ctx.arc(p.x - 11, p.y + 2, 3.5, 0, Math.PI * 2);
    ctx.arc(p.x + 11, p.y + 2, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBall(ctx, ball) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 3, ball.y + 7, 9, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, 3.2, 0, Math.PI * 2);
  ctx.fill();
  // Pentagon hints.
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.6;
    ctx.beginPath();
    ctx.moveTo(ball.x + Math.cos(a) * 3.2, ball.y + Math.sin(a) * 3.2);
    ctx.lineTo(ball.x + Math.cos(a) * 8, ball.y + Math.sin(a) * 8);
    ctx.stroke();
  }
}

function drawHUD(ctx, game) {
  const s = game.state;
  // Scoreboard panel.
  ctx.fillStyle = 'rgba(6,18,12,0.88)';
  rr(ctx, 340, 12, 600, 58, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  rr(ctx, 340, 12, 600, 58, 10);
  ctx.stroke();
  ctx.textBaseline = 'middle';
  // Home (left).
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7db4f2';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('TASIK STRIKERS', 560, 33);
  ctx.fillStyle = '#7db4f2';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('TSK', 560, 55);
  // Score.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`${s.score.home}  -  ${s.score.away}`, 640, 38);
  // Away (right).
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f2a0a0';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('CIPEDES ROVERS', 720, 33);
  ctx.fillStyle = '#f2a0a0';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('CIP', 720, 55);
  // Clock chip (right of the board).
  ctx.fillStyle = 'rgba(6,18,12,0.88)';
  rr(ctx, 958, 12, 118, 58, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 958, 12, 118, 58, 10);
  ctx.stroke();
  ctx.fillStyle = '#ffd83d';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(game.clockText(), 1017, 34);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '12px sans-serif';
  ctx.fillText('MATCH CLOCK', 1017, 56);
  // Shots chip (left of the board).
  ctx.fillStyle = 'rgba(6,18,12,0.88)';
  rr(ctx, 204, 12, 118, 58, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 204, 12, 118, 58, 10);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(`SHOTS ${s.stats.shots}`, 263, 34);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '12px sans-serif';
  ctx.fillText('ON TARGET ' + s.stats.shotsOnTarget, 263, 56);
  // Bottom hint bar.
  ctx.fillStyle = 'rgba(6,18,12,0.75)';
  rr(ctx, 250, 742, 780, 34, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD / Arrows move  ·  SPACE shoot or pass  ·  SHIFT sprint  ·  Click to run there  ·  M mute  ·  H help', 640, 760);
}

function button(ctx, x, y, w, h, label, sub = '') {
  ctx.fillStyle = '#ffd83d';
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = '#a67c00';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 12);
  ctx.stroke();
  ctx.fillStyle = '#1a2b1f';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 - (sub ? 10 : 0));
  if (sub) {
    ctx.font = '15px sans-serif';
    ctx.fillText(sub, x + w / 2, y + h / 2 + 18);
  }
}

function overlay(ctx, alpha = 0.55) {
  ctx.fillStyle = `rgba(4,12,8,${alpha})`;
  ctx.fillRect(0, 0, W, H);
}

function drawTitle(ctx, game, time) {
  drawPitch(ctx);
  drawGoals(ctx);
  // Idle players scattered for the backdrop.
  for (const p of game.state.players) drawPlayer(ctx, p, false, time);
  drawBall(ctx, game.state.ball);
  overlay(ctx, 0.62);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd83d';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('TASIK STRIKERS', 640, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('5-a-side soccer  ·  Tasikmalaya derby', 640, 258);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '20px sans-serif';
  ctx.fillText('Tasik Strikers (blue, you)  vs  Cipedes Rovers (red, AI)', 640, 300);
  ctx.fillText('First to the final whistle wins — 90 minutes in 2 real minutes.', 640, 332);
  // How to play card.
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  rr(ctx, 390, 372, 500, 148, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 1.5;
  rr(ctx, 390, 372, 500, 148, 12);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('HOW TO PLAY', 640, 400);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('WASD / Arrow keys — run (SHIFT to sprint)', 640, 432);
  ctx.fillText('SPACE near the ball — shoot in the final third, pass otherwise', 640, 460);
  ctx.fillText('Click the pitch — your player runs there', 640, 488);
  button(ctx, 490, 560, 300, 70, 'KICK OFF', 'or press Enter');
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '15px sans-serif';
  ctx.fillText('M mute  ·  H help  ·  an original game, drawn and scored in code', 640, 668);
}

function drawCountdown(ctx, game) {
  const n = Math.ceil(game.state.countdown);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(4,12,8,0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffd83d';
  ctx.font = 'bold 120px sans-serif';
  ctx.fillText(n > 0 ? String(n) : 'GO!', 640, 380);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(game.state.kickoffTeam === 'home' ? 'Tasik Strikers to kick off' : 'Cipedes Rovers to kick off', 640, 480);
}

function drawGoal(ctx, game) {
  const s = game.state;
  const team = s.goalScorer === 'home' ? 'TASIK STRIKERS' : 'CIPEDES ROVERS';
  const color = s.goalScorer === 'home' ? '#7db4f2' : '#f2a0a0';
  ctx.fillStyle = 'rgba(4,12,8,0.35)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd83d';
  ctx.font = 'bold 110px sans-serif';
  ctx.fillText('GOAL!', 640, 330);
  ctx.fillStyle = color;
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText(team, 640, 420);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText(`${s.score.home}  -  ${s.score.away}`, 640, 500);
}

function drawFullTime(ctx, game) {
  const s = game.state;
  const result = game.result();
  overlay(ctx, 0.72);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const title = result === 'win' ? 'YOU WIN!' : result === 'lose' ? 'YOU LOSE' : 'DRAW';
  const color = result === 'win' ? '#ffd83d' : result === 'lose' ? '#f2a0a0' : '#ffffff';
  ctx.fillStyle = color;
  ctx.font = 'bold 92px sans-serif';
  ctx.fillText(title, 640, 190);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('FULL TIME', 640, 258);
  ctx.font = 'bold 72px sans-serif';
  ctx.fillText(`${s.score.home}  -  ${s.score.away}`, 640, 340);
  ctx.font = '22px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('Tasik Strikers  vs  Cipedes Rovers', 640, 408);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '18px sans-serif';
  const line = result === 'win'
    ? 'The derby is yours — Tasikmalaya celebrates tonight.'
    : result === 'lose'
      ? 'Cipedes take the derby this time. Run it back.'
      : 'Honours even in the Tasikmalaya derby.';
  ctx.fillText(line, 640, 448);
  ctx.fillText(`Shots ${s.stats.shots}  ·  On target ${s.stats.shotsOnTarget}`, 640, 482);
  button(ctx, 490, 580, 300, 70, 'PLAY AGAIN', 'or press R');
}

function drawHelp(ctx, game) {
  overlay(ctx, 0.78);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd83d';
  ctx.font = 'bold 48px sans-serif';
  ctx.fillText('HOW TO PLAY', 640, 130);
  ctx.fillStyle = '#ffffff';
  ctx.font = '21px sans-serif';
  const lines = [
    'You control the ringed blue player — control switches to the',
    'Striker nearest the ball automatically.',
    '',
    'WASD / Arrow keys — run.  SHIFT — sprint.',
    'SPACE near the ball — shoot (final third) or pass (elsewhere).',
    'Click anywhere on the pitch — your player runs there.',
    '',
    'Score more than Cipedes Rovers before the clock hits 90:00.',
    'A full match is 2 real minutes. After a goal, the team that',
    'conceded kicks off again. M mutes, H closes this help.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 210 + i * 34));
  button(ctx, 490, 600, 300, 64, 'GOT IT', 'or press H');
}

export function render(ctx, game, time) {
  const s = game.state;
  ctx.clearRect(0, 0, W, H);
  if (s.screen === 'title') { drawTitle(ctx, game, time); return; }
  if (s.screen === 'help') {
    drawPitch(ctx); drawGoals(ctx);
    for (const p of s.players) drawPlayer(ctx, p, false, time);
    drawBall(ctx, s.ball);
    drawHUD(ctx, game);
    drawHelp(ctx, game);
    return;
  }
  drawPitch(ctx);
  drawGoals(ctx);
  // Move target marker.
  if (s.moveTarget && s.screen === 'play') {
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.moveTarget.x, s.moveTarget.y, 10 + 2 * Math.sin(time * 6), 0, Math.PI * 2);
    ctx.stroke();
  }
  // Ball under players? Draw players first, then the ball on top.
  const controlled = s.players[s.controlled];
  for (const p of s.players) drawPlayer(ctx, p, s.screen === 'play' && p === controlled, time);
  drawBall(ctx, s.ball);
  drawHUD(ctx, game);
  // Center message (kick off / goal flash).
  if (s.messageTimer > 0 && s.screen === 'play') {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = `rgba(255,216,61,${Math.min(1, s.messageTimer)})`;
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText(s.message, 640, 380);
  }
  if (s.screen === 'countdown') drawCountdown(ctx, game);
  if (s.screen === 'goal') drawGoal(ctx, game);
  if (s.screen === 'fulltime') drawFullTime(ctx, game);
  if (s.flash > 0) {
    ctx.fillStyle = `rgba(255,216,61,${s.flash * 0.35})`;
    ctx.fillRect(0, 0, W, H);
  }
}
