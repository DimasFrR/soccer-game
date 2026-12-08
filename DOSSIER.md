# Dossier — Tasik Strikers (make.fun best-soccer-game-20261207-1600)

## The game

**Tasik Strikers** — an original 5-a-side arcade soccer game. Tasik
Strikers (blue, you) vs Cipedes Rovers (red, AI) in the Tasikmalaya
derby: a full 90-minute match compressed into 2 real minutes, played on
a striped pitch with chalk markings, penalty boxes, corner arcs, and two
goals with nets.

## What it contains

- **A match that can end**: kickoff countdown (3-2-1) → live play →
  goal celebration with the scorer and the new score → the conceding
  team kicks off again → full-time whistle at 90:00 → a win / lose /
  draw screen with the final score, shot stats, and Play Again.
- **Scoreboard and clock**: team names and shorts (TSK / CIP), live
  score, shots and shots-on-target counters, and a match clock running
  00:00 → 90:00 over 120 real seconds.
- **Two teams of five**: goalkeeper + four outfielders each, numbered
  shirts (1, 3, 4, 8, 10), drawn in code — jersey, trim ring, head,
  number, and yellow gloves for the keepers.
- **Player controls**: WASD / arrows to run, Shift to sprint, Space
  near the ball to shoot (final third) or pass upfield (elsewhere),
  click the pitch to run there; control auto-switches to the Striker
  nearest the ball, with a pulsing ring and arrow over the controlled
  player.
- **AI opponent**: nearest Rover chases the ball, the rest hold a
  formation shifted toward play, keepers track the ball along their
  line and rush out for slow balls; the AI shoots in the final third
  or passes to a teammate.
- **Ball physics**: rolling friction, top/bottom wall and post bounces,
  goal-mouth detection (the ball must cross a full goal-depth past the
  line inside the mouth), net back-wall, dribble-push on contact, and
  player-vs-player separation.
- **Sound**: WebAudio synth — referee whistles, kick thumps, goal
  crowd roar, full-time fanfare, and a quiet looping crowd bed. Mutable.
- **Deterministic**: no randomness affects the rules; `?shot=` scenes
  stage title / kickoff / goal / full-time identically every run.

## Controls

WASD / Arrows: run · Shift: sprint · Space: shoot or pass · Click the
pitch: run there · M: mute · H: help · Enter: kick off · R: play again
at full time.

## Verification (8 Dec 2026, Playwright + headless Chromium)

- `test/playwright-test.mjs` played the **full match end-to-end with
  real keyboard and mouse input** (title → KICK OFF click → countdown →
  arrow-key movement → click-to-move → Space kick → scripted goal →
  celebration → kickoff again → full time → R restart):
  **38/38 checks passed**.
- Final state after the playthrough: screen `play` (new match), score
  **0-0** after the restart, clock **90:00** and result **win** at full
  time of the first match (1-0).
- **0 console errors, 0 page errors, 0 failed requests, 0 external
  network requests** (7 requests, all local).
- Screenshots are real renders of the game's own code, staged with
  `?shot=` (title, kickoff at 17:32, goal 1-0 at 45:54, full-time win
  3-1 at 90:00).
