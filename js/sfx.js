// ============ sfx.js — tiny procedural WebAudio sounds ============
window.T = window.T || {};

T.sfx = (function () {
  let ctx = null;
  let enabled = true;
  let master = null;

  function init() {
    if (ctx) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
    } catch (e) { ctx = null; }
  }

  function resume() { if (ctx && ctx.state === 'suspended') ctx.resume(); }

  function tone(freq, dur, type, vol, slide, delay) {
    if (!ctx || !enabled) return;
    const t0 = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    g.gain.setValueAtTime(vol || 0.2, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, freq) {
    if (!ctx || !enabled) return;
    const t0 = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = freq || 900;
    const g = ctx.createGain(); g.gain.value = vol || 0.25;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0);
  }

  const bank = {
    click:   () => tone(650, 0.06, 'square', 0.12, -200),
    hit:     () => { noise(0.08, 0.3, 700); tone(160, 0.07, 'triangle', 0.2, -60); },
    chop:    () => { noise(0.1, 0.3, 500); tone(120, 0.09, 'square', 0.15, -40); },
    rock:    () => { noise(0.07, 0.35, 1600); tone(90, 0.06, 'square', 0.12, -30); },
    collect: () => tone(880, 0.09, 'sine', 0.18, 320),
    gold:    () => { tone(1100, 0.08, 'sine', 0.15, 250); tone(1500, 0.09, 'sine', 0.12, 300, 0.06); },
    eat:     () => { noise(0.09, 0.25, 400); tone(300, 0.08, 'sine', 0.1, -120); },
    place:   () => { tone(220, 0.09, 'square', 0.16, -60); noise(0.05, 0.15, 600); },
    hurt:    () => tone(200, 0.14, 'sawtooth', 0.2, -110),
    death:   () => { tone(300, 0.4, 'sawtooth', 0.22, -240); noise(0.3, 0.2, 500); },
    tame:    () => { tone(660, 0.1, 'sine', 0.2, 0); tone(830, 0.1, 'sine', 0.2, 0, 0.1); tone(990, 0.16, 'sine', 0.22, 0, 0.2); },
    fail:    () => { tone(320, 0.14, 'square', 0.16, -80); tone(240, 0.2, 'square', 0.14, -60, 0.13); },
    ageup:   () => { tone(520, 0.09, 'square', 0.16); tone(660, 0.09, 'square', 0.16, 0, 0.09); tone(780, 0.14, 'square', 0.18, 0, 0.18); },
    chest:   () => { tone(500, 0.1, 'triangle', 0.2, 150); tone(750, 0.12, 'triangle', 0.2, 200, 0.1); tone(1000, 0.18, 'triangle', 0.22, 250, 0.22); },
    buy:     () => { tone(900, 0.07, 'sine', 0.18); tone(1200, 0.1, 'sine', 0.18, 0, 0.07); },
    shoot:   () => tone(500, 0.07, 'square', 0.12, -260),
    pet:     () => tone(740, 0.07, 'sine', 0.14, 120),
    swing:   () => noise(0.05, 0.12, 2400),
    deny:    () => tone(180, 0.12, 'square', 0.16, -40),
  };

  function play(name) {
    if (!enabled) return;
    init(); resume();
    if (bank[name]) { try { bank[name](); } catch (e) {} }
  }

  function setEnabled(b) { enabled = b; }
  function isEnabled() { return enabled; }

  return { init, play, setEnabled, isEnabled };
})();
