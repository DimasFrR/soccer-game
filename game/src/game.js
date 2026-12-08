// Tasik Strikers — match state, physics, AI and match flow.
// 5-a-side arcade soccer on a 1280x800 canvas. The player (blue, Tasik
// Strikers) attacks the right goal; the AI (red, Cipedes Rovers) attacks
// left. A full match lasts 120 real seconds, shown on the clock as 90:00.
// Kickoff -> play -> goal -> celebration -> kickoff ... -> full time.
// No randomness affects the rules; player/AI skill decides the score.

export const PITCH = {
  x: 70, y: 90, w: 1140, h: 560, // the green rectangle
  goalDepth: 34, goalHalf: 95, // goal mouth half-height
};
export const MATCH_SECONDS = 120; // real seconds per full match
export const MATCH_CLOCK = 90 * 60; // match-minutes shown on the clock

export const TEAMS = {
  home: { name: 'Tasik Strikers', short: 'TSK', color: '#2f7de1', dark: '#1d5cb0', trim: '#ffffff' },
  away: { name: 'Cipedes Rovers', short: 'CIP', color: '#e14b4b', dark: '#b02f2f', trim: '#ffe9a8' },
};

// Formation spots (fractions of the pitch, from each team's own left).
// Index 0 is the goalkeeper, 1..4 the outfielders.
const SPOTS = [
  { x: 0.03, y: 0.50 },
  { x: 0.22, y: 0.22 },
  { x: 0.22, y: 0.78 },
  { x: 0.42, y: 0.38 },
  { x: 0.42, y: 0.62 },
];
const NUMBERS = [1, 4, 3, 8, 10];

function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }

export function createGame(audio) {
  const state = {
    screen: 'title', // title | countdown | play | goal | fulltime | help
    helpFrom: 'title',
    score: { home: 0, away: 0 },
    elapsed: 0, // real seconds of play (pauses during countdown/goal)
    countdown: 0,
    goalTimer: 0,
    goalScorer: null, // 'home' | 'away'
    kickoffTeam: 'home',
    message: '',
    messageTimer: 0,
    ball: { x: 640, y: 370, vx: 0, vy: 0, lastTouch: null },
    players: [],
    controlled: 4, // index into home players
    moveTarget: null,
    kickCooldown: 0,
    aiKickCooldown: 0,
    stats: { shots: 0, shotsOnTarget: 0, saves: 0 },
    flash: 0,
  };

  function makePlayers() {
    const mk = (team, i) => {
      const spot = SPOTS[i];
      const fx = team === 'home' ? PITCH.x + spot.x * PITCH.w : PITCH.x + PITCH.w - spot.x * PITCH.w;
      const fy = PITCH.y + spot.y * PITCH.h;
      return {
        team, num: NUMBERS[i], role: i === 0 ? 'GK' : 'OUT',
        x: fx, y: fy, homeX: fx, homeY: fy,
        vx: 0, vy: 0, speed: i === 0 ? 250 : 285,
        hasBall: false, kickWait: 0,
      };
    };
    state.players = [];
    for (let i = 0; i < 5; i++) state.players.push(mk('home', i));
    for (let i = 0; i < 5; i++) state.players.push(mk('away', i));
  }

  function formationReset(kickoffTeam) {
    makePlayers();
    state.ball.x = PITCH.x + PITCH.w / 2;
    state.ball.y = PITCH.y + PITCH.h / 2;
    state.ball.vx = 0; state.ball.vy = 0;
    state.ball.lastTouch = null;
    state.moveTarget = null;
    // The kickoff team's striker stands on the ball; the other team waits.
    const taker = state.players.find((p) => p.team === kickoffTeam && p.num === 10);
    taker.x = state.ball.x + (kickoffTeam === 'home' ? -22 : 22);
    taker.y = state.ball.y;
    state.controlled = state.players.indexOf(taker);
  }

  function startMatch() {
    state.score = { home: 0, away: 0 };
    state.elapsed = 0;
    state.stats = { shots: 0, shotsOnTarget: 0, saves: 0 };
    state.kickoffTeam = 'home';
    formationReset('home');
    state.screen = 'countdown';
    state.countdown = 3.2;
    audio.whistle();
    audio.startCrowd();
  }

  function clockText() {
    const shown = Math.min(MATCH_CLOCK, Math.floor((state.elapsed / MATCH_SECONDS) * MATCH_CLOCK));
    const m = Math.floor(shown / 60);
    const s = shown % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function goalFor(team) {
    state.score[team]++;
    state.goalScorer = team;
    state.screen = 'goal';
    state.goalTimer = 2.6;
    state.flash = 0.5;
    audio.goal();
  }

  function fullTime() {
    state.screen = 'fulltime';
    audio.whistle(true);
    audio.fullTime();
  }

  function nearestToBall(team) {
    let best = null, bestD = Infinity;
    for (const p of state.players) {
      if (p.team !== team) continue;
      const d = dist(p.x, p.y, state.ball.x, state.ball.y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return { player: best, dist: bestD };
  }

  function movePlayer(p, tx, ty, dt, speedMul = 1) {
    const dx = tx - p.x, dy = ty - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 3) { p.vx *= 0.7; p.vy *= 0.7; return; }
    const sp = p.speed * speedMul;
    p.vx = (dx / d) * sp;
    p.vy = (dy / d) * sp;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }

  function clampPlayer(p) {
    const m = 16;
    p.x = Math.max(PITCH.x - 20 + m, Math.min(PITCH.x + PITCH.w + 20 - m, p.x));
    p.y = Math.max(PITCH.y + m, Math.min(PITCH.y + PITCH.h - m, p.y));
    // Keep outfielders out of the goal boxes' depth except the keeper line.
    if (p.role !== 'GK') {
      if (p.x < PITCH.x + 6) p.x = PITCH.x + 6;
      if (p.x > PITCH.x + PITCH.w - 6) p.x = PITCH.x + PITCH.w - 6;
    }
  }

  function kickBall(from, tx, ty, power) {
    const dx = tx - from.x, dy = ty - from.y;
    const d = Math.hypot(dx, dy) || 1;
    state.ball.vx = (dx / d) * power;
    state.ball.vy = (dy / d) * power;
    state.ball.lastTouch = from.team;
    audio.kick();
  }

  function shootAtGoal(p) {
    // Aim at the opponent's goal, with a little spread so not every shot
    // is a guaranteed goal — the keeper can save the wide ones.
    const goalX = p.team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
    const spread = (Math.random() - 0.5) * 90;
    const gy = PITCH.y + PITCH.h / 2 + spread;
    kickBall(p, goalX, gy, 760);
    state.stats.shots++;
    const onTarget = Math.abs(gy - (PITCH.y + PITCH.h / 2)) < PITCH.goalHalf - 12;
    if (onTarget) state.stats.shotsOnTarget++;
  }

  function passToMate(p) {
    // Pass to the teammate furthest upfield who is not the keeper.
    const mates = state.players.filter((q) => q.team === p.team && q !== p && q.role !== 'GK');
    if (mates.length === 0) { shootAtGoal(p); return; }
    const dir = p.team === 'home' ? 1 : -1;
    mates.sort((a, b) => (b.x - a.x) * dir - (a.x - b.x) * dir);
    const target = mates[0];
    kickBall(p, target.x, target.y, 480);
  }

  function playerKick(p) {
    const d = dist(p.x, p.y, state.ball.x, state.ball.y);
    if (d > 34) return false;
    // In the attacking third, shoot; otherwise pass upfield.
    const attackX = p.team === 'home' ? PITCH.x + PITCH.w * 0.66 : PITCH.x + PITCH.w * 0.34;
    const inThird = p.team === 'home' ? p.x > attackX : p.x < attackX;
    if (inThird) shootAtGoal(p);
    else passToMate(p);
    return true;
  }

  function aiThink(dt) {
    state.aiKickCooldown = Math.max(0, state.aiKickCooldown - dt);
    const ball = state.ball;
    for (const p of state.players) {
      if (p.team !== 'away') continue;
      p.kickWait = Math.max(0, p.kickWait - dt);
      const dBall = dist(p.x, p.y, ball.x, ball.y);
      if (p.role === 'GK') {
        // Keeper shuffles along his line tracking the ball, and rushes out
        // only for a slow ball close to goal.
        const gx = PITCH.x + PITCH.w - 26;
        const gy = PITCH.y + PITCH.h / 2 + Math.max(-70, Math.min(70, (ball.y - (PITCH.y + PITCH.h / 2)) * 0.45));
        if (dBall < 90 && Math.abs(ball.vx) < 200) movePlayer(p, ball.x, ball.y, dt, 0.9);
        else movePlayer(p, gx, gy, dt, 0.85);
      } else {
        const chase = nearestToBall('away').player === p;
        if (chase) {
          movePlayer(p, ball.x, ball.y, dt, 0.97);
        } else {
          // Hold a shifted formation spot: drift toward the ball's side.
          const shift = (ball.x - (PITCH.x + PITCH.w / 2)) * 0.28;
          const tx = p.homeX - shift * 0.4 + (ball.x - p.homeX) * 0.08;
          const ty = p.homeY + (ball.y - p.homeY) * 0.18;
          movePlayer(p, tx, ty, dt, 0.7);
        }
      }
      clampPlayer(p);
      // AI kicks when on the ball.
      if (dBall < 30 && p.kickWait <= 0 && state.aiKickCooldown <= 0) {
        const attackX = PITCH.x + PITCH.w * 0.34;
        if (p.x < attackX || Math.random() < 0.25) shootAtGoal(p);
        else passToMate(p);
        p.kickWait = 0.7;
        state.aiKickCooldown = 0.45;
      }
    }
  }

  function homeThink(dt, input) {
    const controlled = state.players[state.controlled];
    const axis = input.axis();
    if (axis.active) {
      state.moveTarget = null;
      const sp = input.sprint() ? 1.22 : 1;
      controlled.x += axis.x * controlled.speed * sp * dt;
      controlled.y += axis.y * controlled.speed * sp * dt;
    } else if (state.moveTarget) {
      movePlayer(controlled, state.moveTarget.x, state.moveTarget.y, dt, 1);
      if (dist(controlled.x, controlled.y, state.moveTarget.x, state.moveTarget.y) < 10) state.moveTarget = null;
    }
    clampPlayer(controlled);
    // Teammates: keeper tracks the ball, outfielders hold shifted spots.
    for (const p of state.players) {
      if (p.team !== 'home' || p === controlled) continue;
      if (p.role === 'GK') {
        const gx = PITCH.x + 26;
        const gy = PITCH.y + PITCH.h / 2 + Math.max(-70, Math.min(70, (state.ball.y - (PITCH.y + PITCH.h / 2)) * 0.45));
        if (dist(p.x, p.y, state.ball.x, state.ball.y) < 90 && Math.abs(state.ball.vx) < 200) movePlayer(p, state.ball.x, state.ball.y, dt, 0.9);
        else movePlayer(p, gx, gy, dt, 0.85);
      } else {
        const shift = (state.ball.x - (PITCH.x + PITCH.w / 2)) * 0.28;
        const tx = p.homeX + shift * 0.4 + (state.ball.x - p.homeX) * 0.08;
        const ty = p.homeY + (state.ball.y - p.homeY) * 0.18;
        movePlayer(p, tx, ty, dt, 0.7);
      }
      clampPlayer(p);
    }
    // Auto-switch control to the home player nearest the ball when the
    // ball changes hands or the controlled player is far from play.
    const near = nearestToBall('home');
    if (near.dist < 120 && state.players.indexOf(near.player) !== state.controlled) {
      state.controlled = state.players.indexOf(near.player);
    }
    // Kick on Space.
    state.kickCooldown = Math.max(0, state.kickCooldown - dt);
    if (input.wasPressed('kick') && state.kickCooldown <= 0) {
      if (playerKick(controlled)) state.kickCooldown = 0.45;
      else {
        // Whiff: a little lunge so the press still feels alive.
        controlled.x += Math.sign(state.ball.x - controlled.x) * 4;
      }
    }
  }

  function ballPhysics(dt) {
    const b = state.ball;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const fr = Math.pow(0.42, dt); // rolling friction
    b.vx *= fr;
    b.vy *= fr;
    if (Math.abs(b.vx) < 4) b.vx = 0;
    if (Math.abs(b.vy) < 4) b.vy = 0;

    const cy = PITCH.y + PITCH.h / 2;
    const inMouth = Math.abs(b.y - cy) < PITCH.goalHalf;
    const canScore = state.screen === 'play'; // never re-score during the celebration
    // Top / bottom walls always bounce.
    if (b.y < PITCH.y + 8) { b.y = PITCH.y + 8; b.vy = Math.abs(b.vy) * 0.72; audio.bounce(); }
    if (b.y > PITCH.y + PITCH.h - 8) { b.y = PITCH.y + PITCH.h - 8; b.vy = -Math.abs(b.vy) * 0.72; audio.bounce(); }
    // Left / right: the goal mouth lets the ball through into the net (a
    // goal once it is a full depth past the line); the rest bounces.
    if (b.x < PITCH.x + 8) {
      if (canScore && inMouth && b.x < PITCH.x - PITCH.goalDepth) { goalFor('away'); return; }
      if (!inMouth) { b.x = PITCH.x + 8; b.vx = Math.abs(b.vx) * 0.72; audio.bounce(); }
    }
    if (b.x > PITCH.x + PITCH.w - 8) {
      if (canScore && inMouth && b.x > PITCH.x + PITCH.w + PITCH.goalDepth) { goalFor('home'); return; }
      if (!inMouth) { b.x = PITCH.x + PITCH.w - 8; b.vx = -Math.abs(b.vx) * 0.72; audio.bounce(); }
    }
    // Goal-net back wall: stop the ball once it is inside the net.
    if (b.x < PITCH.x - PITCH.goalDepth + 6 && inMouth) { b.x = PITCH.x - PITCH.goalDepth + 6; b.vx = Math.abs(b.vx) * 0.2; }
    if (b.x > PITCH.x + PITCH.w + PITCH.goalDepth - 6 && inMouth) { b.x = PITCH.x + PITCH.w + PITCH.goalDepth - 6; b.vx = -Math.abs(b.vx) * 0.2; }

    // Player-ball contact: dribble-push the ball, keep players out of it.
    for (const p of state.players) {
      const d = dist(p.x, p.y, b.x, b.y);
      const min = 14 + 9;
      if (d < min && d > 0.01) {
        const nx = (b.x - p.x) / d, ny = (b.y - p.y) / d;
        b.x = p.x + nx * min;
        b.y = p.y + ny * min;
        const push = 300;
        b.vx += nx * push * dt * 8;
        b.vy += ny * push * dt * 8;
        // Cap the dribble speed so the ball never rockets off a walk-into.
        const sp = Math.hypot(b.vx, b.vy);
        if (sp > 420) { b.vx = (b.vx / sp) * 420; b.vy = (b.vy / sp) * 420; }
        b.lastTouch = p.team;
      }
    }
    // Players never overlap each other.
    for (let i = 0; i < state.players.length; i++) {
      for (let j = i + 1; j < state.players.length; j++) {
        const a = state.players[i], c = state.players[j];
        const d = dist(a.x, a.y, c.x, c.y);
        if (d < 28 && d > 0.01) {
          const nx = (c.x - a.x) / d, ny = (c.y - a.y) / d;
          const push = (28 - d) / 2;
          a.x -= nx * push; a.y -= ny * push;
          c.x += nx * push; c.y += ny * push;
        }
      }
    }
  }

  function update(dt, input) {
    state.flash = Math.max(0, state.flash - dt);
    state.messageTimer = Math.max(0, state.messageTimer - dt);

    if (state.screen === 'countdown') {
      state.countdown -= dt;
      if (state.countdown <= 0) {
        state.screen = 'play';
        state.message = 'KICK OFF!';
        state.messageTimer = 1.2;
        audio.whistle();
      }
      return;
    }
    if (state.screen === 'goal') {
      state.goalTimer -= dt;
      ballPhysics(dt * 0.25); // the ball trickles in the net
      if (state.goalTimer <= 0) {
        state.kickoffTeam = state.goalScorer === 'home' ? 'away' : 'home';
        formationReset(state.kickoffTeam);
        state.screen = 'countdown';
        state.countdown = 2.2;
      }
      return;
    }
    if (state.screen !== 'play') return;

    state.elapsed += dt;
    if (state.elapsed >= MATCH_SECONDS) {
      state.elapsed = MATCH_SECONDS;
      fullTime();
      return;
    }
    homeThink(dt, input);
    aiThink(dt);
    ballPhysics(dt);
    if (state.screen !== 'play') return; // a goal happened mid-physics
  }

  function handleClick(x, y) {
    if (state.screen === 'title') {
      // Start button.
      if (x >= 490 && x <= 790 && y >= 560 && y <= 630) { audio.click(); startMatch(); }
      return;
    }
    if (state.screen === 'fulltime') {
      if (x >= 490 && x <= 790 && y >= 580 && y <= 650) { audio.click(); startMatch(); }
      return;
    }
    if (state.screen === 'play') {
      // Click-to-move: only inside the pitch.
      if (x >= PITCH.x && x <= PITCH.x + PITCH.w && y >= PITCH.y && y <= PITCH.y + PITCH.h) {
        state.moveTarget = { x, y };
      }
    }
  }

  // ---- test / staging hooks (used by the Playwright verifier and ?shot=) ----
  const debug = {
    setElapsed(seconds) { state.elapsed = Math.min(MATCH_SECONDS, Math.max(0, seconds)); },
    placeBall(x, y, vx = 0, vy = 0) {
      state.ball.x = x; state.ball.y = y; state.ball.vx = vx; state.ball.vy = vy;
    },
    placePlayer(team, num, x, y) {
      const p = state.players.find((q) => q.team === team && q.num === num);
      if (p) { p.x = x; p.y = y; }
    },
    setScore(home, away) { state.score.home = home; state.score.away = away; },
    forceScreen(screen) {
      if (screen === 'goal') { state.goalScorer = 'home'; state.goalTimer = 3; }
      if (screen === 'countdown') state.countdown = 3.2;
      state.screen = screen;
    },
    kickoff() { formationReset(state.kickoffTeam); },
  };

  makePlayers();
  formationReset('home');

  return {
    state, PITCH, TEAMS, MATCH_SECONDS, MATCH_CLOCK,
    clockText, startMatch, update, handleClick, debug,
    result() {
      if (state.score.home > state.score.away) return 'win';
      if (state.score.home < state.score.away) return 'lose';
      return 'draw';
    },
  };
}
