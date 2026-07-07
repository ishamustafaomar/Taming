// ============ util.js — shared helpers ============
window.T = window.T || {};

T.util = (function () {
  const TAU = Math.PI * 2;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function randInt(a, b) { return Math.floor(rand(a, b + 1)); }
  function chance(p) { return Math.random() < p; }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function dist(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; return Math.hypot(dx, dy); }
  function dist2(ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; return dx * dx + dy * dy; }
  function angleTo(ax, ay, bx, by) { return Math.atan2(by - ay, bx - ax); }

  // shortest signed angle difference a->b
  function angleDiff(a, b) {
    let d = (b - a) % TAU;
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    return d;
  }

  // deterministic 2d hash -> [0,1)
  function hash2(x, y, seed) {
    let h = (x * 374761393 + y * 668265263 + (seed || 0) * 1274126177) | 0;
    h = (h ^ (h >> 13)) | 0;
    h = Math.imul(h, 1274126177);
    h = (h ^ (h >> 16)) >>> 0;
    return h / 4294967296;
  }

  // mulberry32 seeded PRNG
  function seededRand(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  let _uid = 1;
  function uid() { return _uid++; }

  // 1234 -> "1.2k", 1534999 -> "1.5m"
  function fmt(n) {
    n = Math.floor(n);
    if (n >= 1e6) return (Math.floor(n / 1e5) / 10) + 'm';
    if (n >= 1e3) return (Math.floor(n / 100) / 10) + 'k';
    return '' + n;
  }

  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    if (h > 0) return h + 'h ' + m + 'min ' + s + 's';
    if (m > 0) return m + 'min ' + s + 's';
    return s + 's';
  }

  function el(tag, cls, parent) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  }

  return { TAU, rand, randInt, chance, pick, clamp, lerp, dist, dist2, angleTo, angleDiff, hash2, seededRand, uid, fmt, fmtTime, el };
})();
