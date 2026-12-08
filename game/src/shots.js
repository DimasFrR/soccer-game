// Tasik Strikers — deterministic staged scenes for screenshots.
// ?shot=title   the title screen over the idle pitch
// ?shot=kickoff a match in progress, ball at the striker's feet
// ?shot=goal    the goal celebration after a Strikers goal
// ?shot=fulltime the full-time screen after a 3-1 Strikers win
// A fixed seed keeps the staged scenes identical on every run.

export function applyShot(game, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  const seed = Number(params.get('seed') ?? '1') || 1;
  let s = seed * 9301 + 49297;
  const rand = () => {
    s = (s * 233280 + 9301) % 233280;
    return s / 233280;
  };
  const st = game.state;
  const { PITCH } = game;
  if (shot === 'title') {
    game.debug.forceScreen('title');
    return true;
  }
  if (shot === 'kickoff') {
    game.debug.forceScreen('play');
    game.debug.setElapsed(23.4); // clock 17:33
    game.debug.setScore(0, 0);
    // Midfield tussle: ball with the home No. 10, a red shirt closing in.
    game.debug.kickoff();
    const cx = PITCH.x + PITCH.w * 0.58, cy = PITCH.y + PITCH.h * 0.5;
    game.debug.placeBall(cx, cy);
    game.debug.placePlayer('home', 10, cx - 24, cy + 6);
    game.debug.placePlayer('away', 8, cx + 44, cy - 30);
    game.debug.placePlayer('home', 8, cx - 130, cy - 90);
    game.debug.placePlayer('away', 4, cx + 150, cy + 110);
    game.debug.placePlayer('home', 4, cx - 260, cy + 120);
    st.moveTarget = null;
    return true;
  }
  if (shot === 'goal') {
    game.debug.forceScreen('play');
    game.debug.setElapsed(61.2); // clock 45:54
    game.debug.setScore(1, 0);
    game.debug.kickoff();
    // Ball already in the right-hand net, striker wheeling away.
    game.debug.placeBall(PITCH.x + PITCH.w + 20, PITCH.y + PITCH.h / 2 - 10);
    game.debug.placePlayer('home', 10, PITCH.x + PITCH.w - 120, PITCH.y + PITCH.h / 2 - 60);
    game.debug.placePlayer('home', 8, PITCH.x + PITCH.w - 220, PITCH.y + PITCH.h / 2 + 80);
    game.debug.placePlayer('away', 1, PITCH.x + PITCH.w - 40, PITCH.y + PITCH.h / 2 + 40);
    game.debug.forceScreen('goal');
    st.goalScorer = 'home';
    st.goalTimer = 3;
    return true;
  }
  if (shot === 'fulltime') {
    game.debug.setScore(3, 1);
    game.debug.setElapsed(120);
    game.debug.forceScreen('fulltime');
    st.stats.shots = 11;
    st.stats.shotsOnTarget = 7;
    return true;
  }
  return false;
}
