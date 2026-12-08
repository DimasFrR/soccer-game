// Tasik Strikers — keyboard + mouse input state.
// WASD / arrows move, Space kicks (shoot toward goal / pass), Shift sprints,
// M mutes, H help, R restarts at full time, Enter starts. Mouse click sets a
// move target for the controlled player and clicks buttons on menus.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set(); // edge-triggered, consumed by the game each frame
  let mouse = { x: 0, y: 0, clicked: false, down: false };

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'kick',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
    KeyM: 'mute', KeyH: 'help', KeyR: 'restart', Enter: 'start', Escape: 'esc',
  };

  function scale(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  }

  window.addEventListener('keydown', (e) => {
    const action = KEYMAP[e.code];
    if (!action) return;
    e.preventDefault();
    if (!keys.has(action)) pressed.add(action);
    keys.add(action);
  });
  window.addEventListener('keyup', (e) => {
    const action = KEYMAP[e.code];
    if (action) keys.delete(action);
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = scale(e);
    mouse = { x: p.x, y: p.y, clicked: true, down: true };
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    axis() {
      let x = 0, y = 0;
      if (keys.has('left')) x -= 1;
      if (keys.has('right')) x += 1;
      if (keys.has('up')) y -= 1;
      if (keys.has('down')) y += 1;
      if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
      return { x, y, active: x !== 0 || y !== 0 };
    },
    sprint() { return keys.has('sprint'); },
    // Returns true once per physical press; the game calls it every frame.
    wasPressed(action) {
      if (pressed.has(action)) { pressed.delete(action); return true; }
      return false;
    },
    // A mouse click this frame (game coordinates), or null. Consumed on read.
    takeClick() {
      if (!mouse.clicked) return null;
      mouse.clicked = false;
      return { x: mouse.x, y: mouse.y };
    },
    clearPressed() { pressed.clear(); },
  };
}
