# Tasik Strikers — a soccer game (make.fun entry)

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/DimasFrR/soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/DimasFrR/soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Build-only entry for **"Make the best soccer game"**
(`best-soccer-game-20261207-1600`, $100, 50 paid places).
Deadline Tue 8 Dec 2026 23:00 WIB; blind rounds: R1 05:00 WIB (already
past at build time), **R2 11:00 WIB**, R3 17:00 WIB.

## The game

Original 5-a-side arcade soccer, 100% offline, all art drawn in code,
all sound synthesized with WebAudio. **Tasik Strikers** (blue, you) take
on **Cipedes Rovers** (red, AI) in the Tasikmalaya derby — a full
90-minute match in 2 real minutes.

- **Full match flow**: kickoff countdown → play → goal celebration →
  conceding team kicks off again → full-time whistle → win / lose /
  draw screen with final score and a Play Again button.
- **Scoreboard + match clock**: team names, live score, shots and
  shots-on-target, and a clock that runs 00:00 → 90:00 over the match.
- **Player controls**: WASD / arrow keys to run (Shift to sprint),
  Space near the ball to shoot in the final third or pass upfield
  elsewhere, click the pitch to run there. Control auto-switches to the
  Striker nearest the ball.
- **AI opponent**: the nearest Rover chases the ball, the rest hold a
  shifted formation, keepers track the ball along their line and rush
  out for slow balls, and the AI shoots in the final third or passes.
- **Physics**: ball friction, wall and post bounces, dribble-push,
  goal-mouth detection, net back-wall, player separation.
- **Sound**: referee whistles, kick thumps, goal roar, full-time
  fanfare, and a quiet looping crowd bed. M mutes, H shows help.

## Layout

- `game/` — the playable game (`index.html` + `src/*.js` ES modules, no
  build step, no network requests).
- `screenshots/` — the 4 verified renders (title, kickoff, goal,
  full-time win).
- `main.ts` — the hand-in program (copies game/ + screenshots/ to
  /output and writes dossier.json with the vendored make.fun library).
- `vendor/makefun-game.ts` — the kit's copy, unchanged.
- `serve.ts` — tiny static server for local play (`node serve.ts`).
- `shots.json` — the 4 staged `?shot=` scenes.
- `test/playwright-test.mjs` — the full-match verifier.
- `.makefun/owner.json` — payout wallet
  `DZPGiPLGba6y122cHV93GMDQuoMWScFHYpVFAnKA3fd1`.

## Verification (8 Dec 2026)

- Playwright (headless Chromium) played a **full match end-to-end with
  real keyboard input**: title → KICK OFF click → countdown → move with
  arrow keys → click-to-move → Space kick → scripted goal → celebration
  → kickoff again → full time at 90:00 → R restarts. **38/38 checks
  passed**: goal scored 1-0, result `win`, score reset on restart,
  AI players move, help/mute work, 0 console errors, 0 page errors,
  0 failed requests, 0 external requests.
- One render bug found by visually checking the screenshots and fixed:
  the bottom hint bar was narrower than its text; it is now 780px wide.
- `main.ts` run twice: byte-identical dossier.json output.

## Status

BUILD COMPLETE, NOT submitted. Parent's steps: user creates the GitHub
repo `DimasFrR/soccer-game` (web UI), bundle transcripts,
`makefun check`, submit before the **R2 cutoff Tue 8 Dec 11:00 WIB**
(fallback R3 17:00 WIB).
