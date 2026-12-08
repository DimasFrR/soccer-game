// Tasik Strikers — synthesized sound effects (WebAudio, no audio files).
// Every sound is built from oscillators and filtered noise, so the game
// loads zero audio assets and plays fully offline.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let crowd = null; // looping crowd-bed gain node

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type = 'sine', vol = 0.15, when = 0, slideTo = null) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol = 0.2, freq = 1200, when = 0) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime + when;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 0.7;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(c.destination);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      if (crowd) crowd.gain.value = muted ? 0 : 0.035;
      return muted;
    },
    isMuted() { return muted; },
    click() { tone(660, 0.07, 'triangle', 0.12); },
    kick() { tone(140, 0.12, 'sine', 0.35, 0, 55); noise(0.08, 0.12, 500); },
    bounce() { tone(200, 0.06, 'sine', 0.1, 0, 120); },
    whistle(long = false) {
      // A referee whistle: two or three sharp blasts.
      const blasts = long ? [0, 0.35, 0.7] : [0];
      for (const t of blasts) tone(2350, 0.28, 'square', 0.07, t);
      for (const t of blasts) tone(2480, 0.28, 'square', 0.05, t);
    },
    goal() {
      // Crowd roar + rising cheer notes.
      noise(1.4, 0.3, 900);
      noise(1.1, 0.2, 1800, 0.1);
      tone(523, 0.18, 'triangle', 0.14, 0.05);
      tone(659, 0.18, 'triangle', 0.14, 0.2);
      tone(784, 0.3, 'triangle', 0.16, 0.35);
    },
    fullTime() {
      tone(523, 0.22, 'triangle', 0.14);
      tone(659, 0.22, 'triangle', 0.14, 0.22);
      tone(784, 0.45, 'triangle', 0.16, 0.44);
    },
    startCrowd() {
      const c = ensure();
      if (!c || crowd) return;
      const len = c.sampleRate * 2;
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      crowd = c.createGain();
      crowd.gain.value = muted ? 0 : 0.035;
      src.connect(filter).connect(crowd).connect(c.destination);
      src.start();
    },
  };
}
