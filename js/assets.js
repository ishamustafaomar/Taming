// ============ assets.js — procedural sprites (100% original, drawn in code) ============
window.T = window.T || {};

T.assets = (function () {
  const O = '#33291e';          // universal outline ink
  const cache = new Map();

  function mk(w, h, fn) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.lineJoin = 'round'; x.lineCap = 'round';
    fn(x, w, h);
    return c;
  }

  // ---------- shape helpers ----------
  function circle(x, cx, cy, r, fill, lw) {
    x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2);
    if (fill) { x.fillStyle = fill; x.fill(); }
    if (lw) { x.lineWidth = lw; x.strokeStyle = O; x.stroke(); }
  }
  function ell(x, cx, cy, rx, ry, rot, fill, lw) {
    x.beginPath(); x.ellipse(cx, cy, rx, ry, rot || 0, 0, Math.PI * 2);
    if (fill) { x.fillStyle = fill; x.fill(); }
    if (lw) { x.lineWidth = lw; x.strokeStyle = O; x.stroke(); }
  }
  function poly(x, pts, fill, lw, close) {
    x.beginPath(); x.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]);
    if (close !== false) x.closePath();
    if (fill) { x.fillStyle = fill; x.fill(); }
    if (lw) { x.lineWidth = lw; x.strokeStyle = O; x.stroke(); }
  }
  function rrect(x, cx, cy, w, h, r, fill, lw) {
    x.beginPath();
    x.roundRect(cx - w / 2, cy - h / 2, w, h, r);
    if (fill) { x.fillStyle = fill; x.fill(); }
    if (lw) { x.lineWidth = lw; x.strokeStyle = O; x.stroke(); }
  }
  // rounded star (soft cartoon star / leaf canopy)
  function star(x, cx, cy, rO, rI, n, rot, fill, lw) {
    x.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const r = (i % 2 === 0) ? rO : rI;
      const a = rot + (i * Math.PI) / n;
      const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
    }
    x.closePath();
    if (fill) { x.fillStyle = fill; x.fill(); }
    if (lw) { x.lineWidth = lw; x.strokeStyle = O; x.stroke(); }
  }
  function jaggedRock(x, cx, cy, r, fill, lw, seed) {
    const rnd = T.util.seededRand(seed || 7);
    x.beginPath();
    const n = 7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rnd() * 0.4;
      const rr = r * (0.82 + rnd() * 0.3);
      const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
      if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
    }
    x.closePath();
    if (fill) { x.fillStyle = fill; x.fill(); }
    if (lw) { x.lineWidth = lw; x.strokeStyle = O; x.stroke(); }
  }
  function eyes(x, ex, ey, gap, r, closed, lw) {
    lw = lw || 2.5;
    for (const s of [-1, 1]) {
      if (closed) {
        x.beginPath(); x.moveTo(ex - r, ey + s * gap); x.quadraticCurveTo(ex, ey + s * gap + 2, ex + r, ey + s * gap);
        x.lineWidth = lw; x.strokeStyle = O; x.stroke();
      } else {
        circle(x, ex, ey + s * gap, r, '#fff', lw * 0.9);
        circle(x, ex + r * 0.25, ey + s * gap, r * 0.42, O);
      }
    }
  }

  // ================= PLAYER =================
  function playerBody(x, w, h, skin) {
    const c = w / 2;
    circle(x, c, c, 30, skin, 6);
    eyes(x, c + 16, c, 10, 5.5, false, 3);
  }

  // ================= ANIMALS (all face +x/right) =================
  const A = {}; // species painters: fn(x, cx, cy, s, opt {baby, sleep})

  A.rabbit = (x, cx, cy, s, o) => {
    const body = '#d9bb8f', inner = '#f2b8c6';
    // ears sweep back
    for (const sg of [-1, 1]) {
      ell(x, cx - 16 * s, cy + sg * 9 * s, 17 * s, 6.5 * s, sg * 0.22, body, 4.5 * s);
      ell(x, cx - 18 * s, cy + sg * 9 * s, 10 * s, 3 * s, sg * 0.22, inner);
    }
    circle(x, cx - 22 * s, cy, 6.5 * s, '#f2ead9', 3.5 * s);          // tail
    ell(x, cx, cy, 20 * s, 16 * s, 0, body, 5 * s);                    // body
    circle(x, cx + 14 * s, cy, 12.5 * s, body, 4.5 * s);               // head
    eyes(x, cx + 18 * s, cy, 6 * s, 3.2 * s, o.sleep, 2.4 * s);
    circle(x, cx + 26 * s, cy, 2.2 * s, '#e8938f');                    // nose
  };

  A.wolf = (x, cx, cy, s, o) => {
    const fur = '#8a7566', dark = '#6f5d50';
    ell(x, cx - 24 * s, cy, 13 * s, 6 * s, 0.15, dark, 4.5 * s);       // tail
    ell(x, cx, cy, 22 * s, 17 * s, 0, fur, 5 * s);                     // body
    for (const sg of [-1, 1])                                          // ears
      poly(x, [[cx + 8 * s, cy + sg * 13 * s], [cx + 22 * s, cy + sg * 20 * s], [cx + 19 * s, cy + sg * 6 * s]], dark, 4 * s);
    circle(x, cx + 15 * s, cy, 14 * s, fur, 4.5 * s);                  // head
    ell(x, cx + 26 * s, cy, 7 * s, 5.5 * s, 0, dark, 3.5 * s);         // snout
    circle(x, cx + 31 * s, cy, 2.4 * s, O);                            // nose
    eyes(x, cx + 16 * s, cy, 7.5 * s, 3.2 * s, o.sleep, 2.4 * s);
  };

  A.bear = (x, cx, cy, s, o) => {
    const fur = '#8a6a4a', muz = '#c9a87a';
    ell(x, cx, cy, 27 * s, 21 * s, 0, fur, 5.5 * s);
    for (const sg of [-1, 1]) circle(x, cx + 12 * s, cy + sg * 17 * s, 7 * s, fur, 4 * s); // ears
    circle(x, cx + 17 * s, cy, 16 * s, fur, 5 * s);
    ell(x, cx + 28 * s, cy, 7.5 * s, 6 * s, 0, muz, 3.5 * s);
    circle(x, cx + 33 * s, cy, 2.6 * s, O);
    eyes(x, cx + 18 * s, cy, 8 * s, 3.4 * s, o.sleep, 2.6 * s);
    circle(x, cx - 24 * s, cy, 5 * s, muz, 3 * s);                     // stub tail
  };

  A.bee = (x, cx, cy, s, o) => {
    const yl = '#f2d13d';
    for (const sg of [-1, 1]) { x.globalAlpha = 0.75; ell(x, cx - 4 * s, cy + sg * 15 * s, 12 * s, 7 * s, sg * 0.5, '#cfe8f2', 3.5 * s); x.globalAlpha = 1; }
    ell(x, cx, cy, 16 * s, 12.5 * s, 0, yl, 4.5 * s);
    x.save(); x.beginPath(); x.ellipse(cx, cy, 16 * s, 12.5 * s, 0, 0, Math.PI * 2); x.clip();
    x.fillStyle = '#4a3a28';
    x.fillRect(cx - 12 * s, cy - 14 * s, 6 * s, 28 * s);
    x.fillRect(cx - 1 * s, cy - 14 * s, 6 * s, 28 * s);
    x.restore();
    x.lineWidth = 4.5 * s; x.strokeStyle = O; x.beginPath(); x.ellipse(cx, cy, 16 * s, 12.5 * s, 0, 0, Math.PI * 2); x.stroke();
    poly(x, [[cx - 15 * s, cy - 3 * s], [cx - 24 * s, cy], [cx - 15 * s, cy + 3 * s]], '#4a3a28', 3 * s); // stinger
    circle(x, cx + 12 * s, cy, 9 * s, yl, 4 * s);
    eyes(x, cx + 15 * s, cy, 5 * s, 2.8 * s, o.sleep, 2.2 * s);
  };

  A.camel = (x, cx, cy, s, o) => {
    const tan = '#d9b06a', dark = '#b8905a';
    ell(x, cx - 26 * s, cy, 8 * s, 3 * s, 0.2, dark, 3.5 * s);         // tail
    ell(x, cx, cy, 26 * s, 18 * s, 0, tan, 5 * s);
    circle(x, cx - 7 * s, cy, 9 * s, dark, 3.5 * s);                   // humps (top-down)
    circle(x, cx + 6 * s, cy, 9 * s, dark, 3.5 * s);
    ell(x, cx + 24 * s, cy, 10 * s, 7 * s, 0, tan, 4 * s);             // head
    eyes(x, cx + 26 * s, cy, 5.5 * s, 2.8 * s, o.sleep, 2.2 * s);
    circle(x, cx + 32 * s, cy, 2 * s, O);
  };

  A.scorpion = (x, cx, cy, s, o) => {
    const red = '#a34a3a', dark = '#7a3226';
    // legs
    x.lineWidth = 3.5 * s; x.strokeStyle = O;
    for (let i = -1; i <= 1; i++) for (const sg of [-1, 1]) {
      x.beginPath(); x.moveTo(cx + i * 8 * s, cy + sg * 10 * s); x.lineTo(cx + i * 8 * s + 4 * s, cy + sg * 19 * s); x.stroke();
    }
    // tail segments curling back
    circle(x, cx - 18 * s, cy, 8 * s, red, 4 * s);
    circle(x, cx - 27 * s, cy - 5 * s, 6.5 * s, red, 3.5 * s);
    circle(x, cx - 32 * s, cy - 12 * s, 5.5 * s, dark, 3.5 * s);       // stinger ball
    ell(x, cx, cy, 17 * s, 12 * s, 0, red, 4.5 * s);                   // body
    // claws
    for (const sg of [-1, 1]) {
      ell(x, cx + 16 * s, cy + sg * 12 * s, 9 * s, 6.5 * s, sg * 0.4, dark, 3.5 * s);
      circle(x, cx + 22 * s, cy + sg * 15 * s, 4 * s, red, 3 * s);
    }
    circle(x, cx + 12 * s, cy, 9 * s, red, 4 * s);                     // head
    eyes(x, cx + 15 * s, cy, 4.5 * s, 2.6 * s, o.sleep, 2 * s);
  };

  A.snake = (x, cx, cy, s, o) => {
    const grn = '#7db34a';
    x.lineWidth = 13 * s; x.strokeStyle = O;
    x.beginPath(); x.moveTo(cx - 26 * s, cy + 8 * s);
    x.quadraticCurveTo(cx - 12 * s, cy - 14 * s, cx, cy);
    x.quadraticCurveTo(cx + 8 * s, cy + 10 * s, cx + 16 * s, cy + 2 * s); x.stroke();
    x.lineWidth = 8 * s; x.strokeStyle = grn;
    x.beginPath(); x.moveTo(cx - 26 * s, cy + 8 * s);
    x.quadraticCurveTo(cx - 12 * s, cy - 14 * s, cx, cy);
    x.quadraticCurveTo(cx + 8 * s, cy + 10 * s, cx + 16 * s, cy + 2 * s); x.stroke();
    // tongue
    x.lineWidth = 2.5 * s; x.strokeStyle = '#e05a4a';
    x.beginPath(); x.moveTo(cx + 26 * s, cy); x.lineTo(cx + 33 * s, cy); x.stroke();
    circle(x, cx + 18 * s, cy, 9.5 * s, grn, 4 * s);                   // head
    eyes(x, cx + 21 * s, cy, 5 * s, 2.6 * s, o.sleep, 2 * s);
  };

  A.penguin = (x, cx, cy, s, o) => {
    const slate = '#40506a';
    for (const sg of [-1, 1]) ell(x, cx - 2 * s, cy + sg * 16 * s, 10 * s, 4.5 * s, sg * 0.35, slate, 3.5 * s); // flippers
    ell(x, cx, cy, 19 * s, 15 * s, 0, slate, 4.5 * s);
    ell(x, cx + 6 * s, cy, 11 * s, 9 * s, 0, '#f2f2ea', 0);            // belly
    circle(x, cx + 15 * s, cy, 11 * s, slate, 4 * s);                  // head
    poly(x, [[cx + 24 * s, cy - 3 * s], [cx + 32 * s, cy], [cx + 24 * s, cy + 3 * s]], '#f2a83a', 3 * s); // beak
    eyes(x, cx + 17 * s, cy, 6 * s, 3 * s, o.sleep, 2.2 * s);
  };

  A.fox = (x, cx, cy, s, o) => {
    const fur = '#e8e6ef', shade = '#c8c6d6';
    ell(x, cx - 24 * s, cy, 15 * s, 7.5 * s, 0.12, fur, 4.5 * s);      // fluffy tail
    circle(x, cx - 34 * s, cy + 3 * s, 5 * s, shade, 3 * s);           // tail tip
    ell(x, cx, cy, 21 * s, 15.5 * s, 0, fur, 5 * s);
    for (const sg of [-1, 1])
      poly(x, [[cx + 7 * s, cy + sg * 12 * s], [cx + 20 * s, cy + sg * 19 * s], [cx + 18 * s, cy + sg * 6 * s]], shade, 4 * s);
    circle(x, cx + 14 * s, cy, 13 * s, fur, 4.5 * s);
    ell(x, cx + 25 * s, cy, 6 * s, 4.5 * s, 0, shade, 3 * s);
    circle(x, cx + 29 * s, cy, 2.2 * s, O);
    eyes(x, cx + 15 * s, cy, 7 * s, 3 * s, o.sleep, 2.2 * s);
  };

  A.mammoth = (x, cx, cy, s, o) => {
    const fur = '#8a6242', dark = '#6f4e34';
    ell(x, cx, cy, 30 * s, 24 * s, 0, fur, 6 * s);
    for (const sg of [-1, 1]) circle(x, cx + 14 * s, cy + sg * 19 * s, 8 * s, dark, 4 * s); // ears
    circle(x, cx + 20 * s, cy, 17 * s, fur, 5 * s);                    // head
    // tusks
    x.lineWidth = 6.5 * s; x.strokeStyle = O;
    for (const sg of [-1, 1]) { x.beginPath(); x.moveTo(cx + 28 * s, cy + sg * 9 * s); x.quadraticCurveTo(cx + 44 * s, cy + sg * 14 * s, cx + 46 * s, cy + sg * 2 * s); x.stroke(); }
    x.lineWidth = 3.5 * s; x.strokeStyle = '#f2ead9';
    for (const sg of [-1, 1]) { x.beginPath(); x.moveTo(cx + 28 * s, cy + sg * 9 * s); x.quadraticCurveTo(cx + 44 * s, cy + sg * 14 * s, cx + 46 * s, cy + sg * 2 * s); x.stroke(); }
    // trunk
    x.lineWidth = 9 * s; x.strokeStyle = O; x.beginPath(); x.moveTo(cx + 32 * s, cy); x.quadraticCurveTo(cx + 44 * s, cy, cx + 48 * s, cy + 8 * s); x.stroke();
    x.lineWidth = 5 * s; x.strokeStyle = fur; x.beginPath(); x.moveTo(cx + 32 * s, cy); x.quadraticCurveTo(cx + 44 * s, cy, cx + 48 * s, cy + 8 * s); x.stroke();
    eyes(x, cx + 21 * s, cy, 8 * s, 3.4 * s, o.sleep, 2.6 * s);
  };

  // ================= RESOURCE NODES =================
  function treeGrass(x, w, h, v) {
    const c = w / 2, r = w / 2 - 8;
    const n = 6 + (v || 0);              // 6/7/8 canopy lobes per variant
    const rot = 0.3 + (v || 0) * 0.45;
    star(x, c, c, r, r * 0.62, n, rot, '#5d8f38', 6);
    star(x, c, c, r * 0.68, r * 0.44, n, rot + 0.45, '#79ad46', 0);
    star(x, c, c, r * 0.34, r * 0.2, n, rot, '#8fc257', 0);
  }
  function treeSnow(x, w, h) {
    const c = w / 2, r = w / 2 - 8;
    star(x, c, c, r, r * 0.6, 8, 0.2, '#e9e7df', 6);
    star(x, c, c, r * 0.66, r * 0.42, 8, 0.6, '#f7f6f0', 0);
    star(x, c, c, r * 0.32, r * 0.2, 8, 0.2, '#cfe0cf', 0);
  }
  function cactus(x, w, h) {
    const c = w / 2, r = w / 2 - 12;
    // spikes
    x.lineWidth = 4; x.strokeStyle = O;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      x.beginPath(); x.moveTo(c + Math.cos(a) * r * 0.9, c + Math.sin(a) * r * 0.9);
      x.lineTo(c + Math.cos(a) * (r + 10), c + Math.sin(a) * (r + 10)); x.stroke();
    }
    circle(x, c, c, r, '#8fa83a', 6);
    circle(x, c, c, r * 0.62, '#a3bd4a');
    // ridges
    x.lineWidth = 3; x.strokeStyle = '#779030';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      x.beginPath(); x.moveTo(c + Math.cos(a) * r * 0.25, c + Math.sin(a) * r * 0.25);
      x.lineTo(c + Math.cos(a) * r * 0.85, c + Math.sin(a) * r * 0.85); x.stroke();
    }
    // flower
    star(x, c + r * 0.45, c - r * 0.45, 9, 4.5, 5, 0.4, '#f2a8d0', 3);
    circle(x, c + r * 0.45, c - r * 0.45, 3, '#f2d13d');
  }
  function bush(x, w, h, snow) {
    const c = w / 2;
    const g1 = snow ? '#dfe8d8' : '#5d9038', g2 = snow ? '#f0f5ea' : '#79ad46';
    circle(x, c - 12, c + 6, 16, g1, 5);
    circle(x, c + 12, c + 6, 16, g1, 5);
    circle(x, c, c - 6, 18, g2, 5);
    const berry = snow ? '#7db3e8' : '#e05a4a';
    circle(x, c - 10, c + 2, 4.5, berry, 2.5);
    circle(x, c + 9, c - 6, 4.5, berry, 2.5);
    circle(x, c + 2, c + 10, 4.5, berry, 2.5);
  }
  function rock(x, w, h, biome) {
    const c = w / 2, r = w / 2 - 8;
    const cols = { grass: ['#a89c88', '#c2b7a3'], desert: ['#c9a06a', '#dbb47e'], snow: ['#c2c8cc', '#dde2e5'] };
    const [base, lite] = cols[biome] || cols.grass;
    jaggedRock(x, c, c, r, base, 6, biome === 'desert' ? 11 : biome === 'snow' ? 21 : 5);
    jaggedRock(x, c - r * 0.12, c - r * 0.12, r * 0.55, lite, 0, 31);
    if (biome === 'desert') { // swirl mark
      x.lineWidth = 3.5; x.strokeStyle = '#b58c56';
      x.beginPath(); x.arc(c, c, r * 0.3, 0.4, 4.2); x.stroke();
    }
    if (biome === 'snow') { circle(x, c - r * 0.3, c - r * 0.3, r * 0.22, '#f4f6f7'); }
  }
  function goldRock(x, w, h) {
    rock(x, w, h, 'grass');
    const c = w / 2, r = w / 2 - 8;
    circle(x, c - r * 0.3, c + r * 0.15, r * 0.2, '#f2c94c', 3.5);
    circle(x, c + r * 0.3, c - r * 0.25, r * 0.16, '#f2c94c', 3.5);
    circle(x, c + r * 0.15, c + r * 0.35, r * 0.13, '#ffd95e', 3);
  }
  function logSprite(x, w, h) {
    const c = h / 2;
    rrect(x, w / 2 + 6, c, w - 34, 30, 14, '#8a5a36', 5.5);
    circle(x, 22, c, 15, '#a8743a', 5);
    circle(x, 22, c, 8, '#c9925a', 3);
    x.lineWidth = 3; x.strokeStyle = '#6f4526';
    x.beginPath(); x.moveTo(40, c - 6); x.lineTo(w - 20, c - 6); x.stroke();
    x.beginPath(); x.moveTo(40, c + 7); x.lineTo(w - 24, c + 7); x.stroke();
  }
  function chestSprite(x, w, h) {
    const c = w / 2;
    rrect(x, c, c + 2, 52, 40, 8, '#c9902e', 5.5);
    rrect(x, c, c - 12, 56, 16, 7, '#e0a83a', 5);
    rrect(x, c, c + 4, 10, 14, 3, '#f2d13d', 4);
    circle(x, c, c + 4, 3, O);
  }

  // ================= BUILDINGS =================
  function wall(x, w, h) {
    const c = w / 2, r = c - 6;
    circle(x, c, c, r, '#8a5a36', 6);
    x.lineWidth = 4; x.strokeStyle = '#6f4526';
    for (const dx of [-r * 0.45, 0, r * 0.45]) {
      x.beginPath(); x.moveTo(c + dx, c - r * 0.75); x.lineTo(c + dx, c + r * 0.75); x.stroke();
    }
    circle(x, c, c, r * 0.5, '#a8743a', 4);
  }
  function door(x, w, h) {
    const c = w / 2, r = c - 6;
    circle(x, c, c, r, '#a8743a', 6);
    x.lineWidth = 4; x.strokeStyle = '#8a5a36';
    for (const dy of [-r * 0.4, 0, r * 0.4]) {
      x.beginPath(); x.moveTo(c - r * 0.7, c + dy); x.lineTo(c + r * 0.7, c + dy); x.stroke();
    }
    circle(x, c + r * 0.4, c, 4.5, '#f2d13d', 3);
  }
  function spike(x, w, h) {
    const c = w / 2, r = c - 16;
    star(x, c, c, r + 14, r * 0.72, 8, 0, '#c2b7a3', 5);
    circle(x, c, c, r * 0.8, '#8a5a36', 5);
    circle(x, c, c, r * 0.42, '#a8743a', 3.5);
  }
  function windmillBase(x, w, h) {
    const c = w / 2, r = c - 6;
    circle(x, c, c, r, '#a8743a', 6);
    circle(x, c, c, r * 0.62, '#c9925a', 4);
    circle(x, c, c, r * 0.2, '#6f4526', 3.5);
  }
  function windmillBlades(x, w, h) {
    const c = w / 2;
    x.save(); x.translate(c, c);
    for (let i = 0; i < 4; i++) {
      x.rotate(Math.PI / 2 * (i ? 1 : 0));
      rrect(x, 0, -w * 0.3, 13, w * 0.42, 6, '#d9b98f', 4.5);
    }
    x.restore();
    circle(x, c, c, 7, '#6f4526', 3.5);
  }

  // ================= SMALL ICONS =================
  const I = {};
  I.hand = (x, w) => { // white glove
    const c = w / 2;
    ell(x, c + 2, c + 3, w * 0.26, w * 0.3, -0.25, '#f5f1e6', 4.5);
    for (let i = -1; i <= 1; i++) ell(x, c + 2 + i * 8, c - w * 0.2, 5.5, 10, i * 0.18, '#f5f1e6', 3.5);
    ell(x, c - w * 0.22, c + 6, 6, 10, 0.7, '#f5f1e6', 3.5);           // thumb
    rrect(x, c + 1, c + w * 0.3, w * 0.4, 9, 4, '#e0d8c4', 3.5);       // cuff
  };
  I.apple = (x, w) => {
    const c = w / 2;
    circle(x, c, c + 3, w * 0.3, '#e05a4a', 4.5);
    ell(x, c + 6, c - w * 0.26, 8, 4.5, -0.6, '#79ad46', 3);           // leaf
    x.lineWidth = 3.5; x.strokeStyle = O; x.beginPath(); x.moveTo(c, c - w * 0.2); x.lineTo(c, c - w * 0.3); x.stroke();
    circle(x, c - 6, c - 2, 4, '#f2938a');                              // shine
  };
  I.ga = (x, w) => { // golden apple
    const c = w / 2;
    circle(x, c, c + 3, w * 0.3, '#f2c94c', 4.5);
    ell(x, c + 6, c - w * 0.26, 8, 4.5, -0.6, '#79ad46', 3);
    x.lineWidth = 3.5; x.strokeStyle = O; x.beginPath(); x.moveTo(c, c - w * 0.2); x.lineTo(c, c - w * 0.3); x.stroke();
    circle(x, c - 6, c - 2, 4, '#ffe89a');
    star(x, c + 9, c + 9, 5, 2, 4, 0.3, '#fff');
  };
  I.wood = (x, w) => {
    const c = w / 2;
    rrect(x, c, c - 6, w * 0.62, 13, 6, '#8a5a36', 4);
    rrect(x, c, c + 8, w * 0.62, 13, 6, '#a8743a', 4);
    circle(x, c - w * 0.31 + 2, c + 8, 6, '#c9925a', 2.5);
  };
  I.stone = (x, w) => {
    const c = w / 2;
    jaggedRock(x, c - 6, c + 4, w * 0.24, '#a89c88', 4, 3);
    jaggedRock(x, c + 8, c - 4, w * 0.18, '#c2b7a3', 3.5, 9);
  };
  I.goldres = (x, w) => {
    const c = w / 2;
    ell(x, c, c + 6, w * 0.3, w * 0.14, 0, '#e0a83a', 4);
    ell(x, c, c - 2, w * 0.26, w * 0.13, 0, '#f2c94c', 4);
    star(x, c + 8, c - 8, 5, 2, 4, 0, '#fff');
  };
  I.skull = (x, w) => {
    const c = w / 2;
    circle(x, c, c - 3, w * 0.28, '#f2ead9', 4);
    rrect(x, c, c + w * 0.2, w * 0.3, w * 0.16, 4, '#f2ead9', 4);
    circle(x, c - 6, c - 4, 4.5, O); circle(x, c + 6, c - 4, 4.5, O);
    x.lineWidth = 2.5; x.strokeStyle = O;
    x.beginPath(); x.moveTo(c - 3, c + w * 0.13); x.lineTo(c - 3, c + w * 0.24); x.stroke();
    x.beginPath(); x.moveTo(c + 3, c + w * 0.13); x.lineTo(c + 3, c + w * 0.24); x.stroke();
  };
  I.paw = (x, w) => {
    const c = w / 2;
    ell(x, c, c + 7, w * 0.22, w * 0.18, 0, '#fff', 4);
    for (let i = -1; i <= 1; i++) circle(x, c + i * w * 0.18, c - w * 0.14 + Math.abs(i) * 5, w * 0.09, '#fff', 3.5);
  };
  I.axe = (x, w, gold) => {
    const c = w / 2;
    x.save(); x.translate(c, c); x.rotate(0.7);
    rrect(x, 0, 8, 8, w * 0.62, 4, '#a8743a', 4);
    poly(x, [[-4, -w * 0.3], [-w * 0.28, -w * 0.16], [-w * 0.24, 2], [-4, -6]], gold ? '#f2c94c' : '#b8bcc2', 4);
    x.restore();
  };
  I.sword = (x, w, gold) => {
    const c = w / 2;
    x.save(); x.translate(c, c); x.rotate(0.75);
    poly(x, [[-4, -w * 0.36], [4, -w * 0.36], [3, w * 0.14], [-3, w * 0.14]], gold ? '#f2c94c' : '#ccd2d8', 4);
    rrect(x, 0, w * 0.18, w * 0.3, 7, 3, '#8a5a36', 3.5);
    rrect(x, 0, w * 0.28, 8, w * 0.16, 3, '#a8743a', 3.5);
    x.restore();
  };
  I.slingshot = (x, w) => {
    const c = w / 2;
    x.lineWidth = 8; x.strokeStyle = O;
    x.beginPath(); x.moveTo(c, c + w * 0.32); x.lineTo(c, c); x.moveTo(c, c); x.lineTo(c - w * 0.2, c - w * 0.26); x.moveTo(c, c); x.lineTo(c + w * 0.2, c - w * 0.26); x.stroke();
    x.lineWidth = 4.5; x.strokeStyle = '#a8743a';
    x.beginPath(); x.moveTo(c, c + w * 0.32); x.lineTo(c, c); x.moveTo(c, c); x.lineTo(c - w * 0.2, c - w * 0.26); x.moveTo(c, c); x.lineTo(c + w * 0.2, c - w * 0.26); x.stroke();
    x.lineWidth = 3; x.strokeStyle = '#e05a4a';
    x.beginPath(); x.moveTo(c - w * 0.2, c - w * 0.26); x.quadraticCurveTo(c, c - w * 0.1, c + w * 0.2, c - w * 0.26); x.stroke();
  };
  I.shield = (x, w) => {
    const c = w / 2;
    poly(x, [[c, c - w * 0.32], [c + w * 0.26, c - w * 0.2], [c + w * 0.24, c + w * 0.1], [c, c + w * 0.34], [c - w * 0.24, c + w * 0.1], [c - w * 0.26, c - w * 0.2]], '#e8b64f', 4.5);
    poly(x, [[c, c - w * 0.2], [c + w * 0.15, c - w * 0.12], [c + w * 0.14, c + w * 0.06], [c, c + w * 0.2], [c - w * 0.14, c + w * 0.06], [c - w * 0.15, c - w * 0.12]], '#f7ecd4', 3);
  };
  I.swords = (x, w) => {
    const c = w / 2;
    for (const sg of [-1, 1]) {
      x.save(); x.translate(c, c); x.rotate(sg * 0.6);
      poly(x, [[-3, -w * 0.32], [3, -w * 0.32], [2.5, w * 0.12], [-2.5, w * 0.12]], '#ccd2d8', 3.5);
      rrect(x, 0, w * 0.16, w * 0.22, 5.5, 2.5, '#8a5a36', 3);
      x.restore();
    }
  };
  I.stop = (x, w) => { I.hand(x, w); x.lineWidth = 5; x.strokeStyle = '#e05a4a'; x.beginPath(); x.arc(w / 2, w / 2, w * 0.4, 0, Math.PI * 2); x.stroke(); };
  I.move = (x, w) => {
    const c = w / 2;
    x.lineWidth = 6; x.strokeStyle = '#f7ecd4';
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      x.save(); x.translate(c, c); x.rotate(a);
      x.beginPath(); x.moveTo(0, -6); x.lineTo(0, -w * 0.3); x.stroke();
      poly(x, [[-6, -w * 0.28], [6, -w * 0.28], [0, -w * 0.4]], '#f7ecd4', 3);
      x.restore();
    }
    circle(x, c, c, 5, '#f7ecd4', 3);
  };
  I.skill = (x, w) => {
    const c = w / 2;
    x.lineWidth = 7; x.strokeStyle = '#f2833a';
    x.beginPath(); x.arc(c, c, w * 0.26, 0.3, 4.5); x.stroke();
    x.lineWidth = 4; x.strokeStyle = '#ffd95e';
    x.beginPath(); x.arc(c, c, w * 0.14, 2.2, 6.6); x.stroke();
    star(x, c + w * 0.22, c - w * 0.22, 7, 3, 4, 0.2, '#fff', 2.5);
  };

  // type badge symbols
  function badgeSymbol(x, w, sym) {
    const c = w / 2; x.fillStyle = '#fff'; x.strokeStyle = '#fff';
    switch (sym) {
      case 'leaf': ell(x, c, c, w * 0.24, w * 0.14, -0.7, '#fff'); break;
      case 'flame':
        x.beginPath(); x.moveTo(c, c - w * 0.26);
        x.quadraticCurveTo(c + w * 0.24, c, c, c + w * 0.24);
        x.quadraticCurveTo(c - w * 0.24, c, c, c - w * 0.26); x.fill(); break;
      case 'drop':
        x.beginPath(); x.moveTo(c, c - w * 0.26);
        x.quadraticCurveTo(c + w * 0.2, c + w * 0.05, c, c + w * 0.22);
        x.quadraticCurveTo(c - w * 0.2, c + w * 0.05, c, c - w * 0.26); x.fill(); break;
      case 'snow':
        x.lineWidth = 3.5;
        for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; x.beginPath(); x.moveTo(c - Math.cos(a) * w * 0.24, c - Math.sin(a) * w * 0.24); x.lineTo(c + Math.cos(a) * w * 0.24, c + Math.sin(a) * w * 0.24); x.stroke(); } break;
      case 'bolt': poly(x, [[c + 3, c - w * 0.26], [c - w * 0.14, c + 2], [c - 1, c + 2], [c - 3, c + w * 0.26], [c + w * 0.14, c - 2], [c + 1, c - 2]], '#fff'); break;
      case 'star': star(x, c, c, w * 0.26, w * 0.12, 5, -Math.PI / 2, '#fff'); break;
      case 'rock': jaggedRock(x, c, c, w * 0.22, '#fff', 0, 4); break;
      case 'fist': rrect(x, c, c, w * 0.36, w * 0.3, 5, '#fff'); break;
      case 'bug': circle(x, c, c, w * 0.18, '#fff'); x.lineWidth = 2.5; for (const sg of [-1, 1]) { x.beginPath(); x.moveTo(c + sg * w * 0.15, c - w * 0.1); x.lineTo(c + sg * w * 0.26, c - w * 0.24); x.stroke(); } break;
      case 'skullx': circle(x, c, c - 2, w * 0.16, '#fff'); rrect(x, c, c + w * 0.12, w * 0.18, w * 0.1, 2, '#fff'); break;
      case 'ghost':
        x.beginPath(); x.arc(c, c - 2, w * 0.18, Math.PI, 0);
        x.lineTo(c + w * 0.18, c + w * 0.16); x.lineTo(c + w * 0.08, c + w * 0.08); x.lineTo(c, c + w * 0.16); x.lineTo(c - w * 0.08, c + w * 0.08); x.lineTo(c - w * 0.18, c + w * 0.16);
        x.closePath(); x.fill(); break;
      case 'dragon': poly(x, [[c - w * 0.2, c - w * 0.2], [c + w * 0.26, c], [c - w * 0.2, c + w * 0.2], [c - w * 0.06, c]], '#fff'); break;
      case 'wing':
        x.beginPath(); x.moveTo(c - w * 0.22, c + w * 0.12);
        x.quadraticCurveTo(c - w * 0.1, c - w * 0.26, c + w * 0.24, c - w * 0.16);
        x.quadraticCurveTo(c + w * 0.05, c - w * 0.02, c + w * 0.02, c + w * 0.16);
        x.closePath(); x.fill(); break;
      case 'fossil': x.lineWidth = 3.5; x.beginPath(); x.arc(c, c, w * 0.2, 0, 4.6); x.arc(c, c, w * 0.1, 4.6, 8.4); x.stroke(); break;
      default: star(x, c, c, w * 0.24, w * 0.11, 5, -Math.PI / 2, '#fff');
    }
  }

  // ================= HATS / COSMETICS (drawn on 64px canvas, worn ~centered) =================
  const HAT = {};
  HAT.straw = (x, c) => { ell(x, c, c, 26, 22, 0, '#e8c84f', 4.5); circle(x, c, c, 14, '#f2d97a', 3.5); };
  HAT.chef  = (x, c) => { circle(x, c - 8, c - 6, 12, '#f7f5ec', 4); circle(x, c + 8, c - 6, 12, '#f7f5ec', 4); rrect(x, c, c + 8, 32, 16, 5, '#f7f5ec', 4); };
  HAT.miner = (x, c) => { circle(x, c, c, 20, '#f2c94c', 4.5); circle(x, c + 12, c, 6, '#cfe8f2', 3.5); };
  HAT.winter= (x, c) => { circle(x, c, c, 19, '#4f8fe8', 4.5); rrect(x, c - 10, c, 12, 30, 6, '#3a6ab8', 3.5); circle(x, c + 14, c, 7, '#f7f5ec', 3.5); };
  HAT.knight= (x, c) => { circle(x, c, c, 20, '#b8bcc2', 4.5); rrect(x, c + 10, c, 14, 8, 3, '#8a9098', 3); circle(x, c, c, 8, '#8a9098', 3); };
  HAT.bull  = (x, c) => { circle(x, c, c, 16, '#8a6a4a', 4); for (const sg of [-1, 1]) { x.lineWidth = 5; x.strokeStyle = O; x.beginPath(); x.moveTo(c - 4, c + sg * 14); x.quadraticCurveTo(c + 16, c + sg * 22, c + 22, c + sg * 10); x.stroke(); x.lineWidth = 2.5; x.strokeStyle = '#f2ead9'; x.beginPath(); x.moveTo(c - 4, c + sg * 14); x.quadraticCurveTo(c + 16, c + sg * 22, c + 22, c + sg * 10); x.stroke(); } };
  HAT.tamer = (x, c) => { circle(x, c, c, 18, '#7db32e', 4.5); I.paw && ell(x, c, c, 8, 7, 0, '#fff', 2.5); };
  HAT.crown = (x, c) => { star(x, c, c, 20, 10, 5, 0, '#f2c94c', 4); circle(x, c, c, 7, '#e05a4a', 3); };
  // cosmetics
  HAT.leafhat = (x, c) => { ell(x, c, c, 20, 16, 0, '#79ad46', 4.5); ell(x, c + 8, c, 10, 5, -0.5, '#8fc257', 3); };
  HAT.flower  = (x, c) => { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; circle(x, c + Math.cos(a) * 15, c + Math.sin(a) * 15, 7, ['#f2a8d0', '#f2d13d', '#cfe8f2'][i % 3], 3); } circle(x, c, c, 8, '#f7f5ec', 3); };
  HAT.bandana = (x, c) => { rrect(x, c, c, 34, 14, 6, '#e05a4a', 4); rrect(x, c - 14, c + 12, 8, 14, 3, '#e05a4a', 3); };
  HAT.acorn   = (x, c) => { circle(x, c, c, 16, '#a8743a', 4.5); rrect(x, c, c - 14, 22, 10, 4, '#6f4526', 3.5); rrect(x, c, c + 16, 6, 8, 3, '#6f4526', 3); };
  HAT.party   = (x, c) => { poly(x, [[c - 12, c + 16], [c + 12, c + 16], [c, c - 20]], '#9a6ae8', 4); circle(x, c, c - 18, 6, '#f2d13d', 3); };
  HAT.tophat  = (x, c) => { ell(x, c, c + 10, 24, 8, 0, '#3a3a42', 4); rrect(x, c, c - 4, 28, 26, 4, '#3a3a42', 4); rrect(x, c, c + 5, 28, 7, 2, '#e05a4a', 0); };
  HAT.pirate  = (x, c) => { ell(x, c, c, 26, 14, 0, '#3a3a42', 4.5); I.skull && circle(x, c, c, 7, '#f2ead9', 2.5); };
  HAT.ninja   = (x, c) => { rrect(x, c, c, 36, 12, 5, '#3a3a42', 4); rrect(x, c - 16, c + 10, 6, 16, 3, '#3a3a42', 3); };
  HAT.viking  = (x, c) => { circle(x, c, c, 17, '#8a9098', 4.5); for (const sg of [-1, 1]) { poly(x, [[c - 2, c + sg * 14], [c + 10, c + sg * 26], [c + 14, c + sg * 12]], '#f2ead9', 3.5); } };
  HAT.wizard  = (x, c) => { ell(x, c, c + 8, 24, 9, 0, '#4f5ac9', 4); poly(x, [[c - 12, c + 8], [c + 12, c + 8], [c + 2, c - 24]], '#4f5ac9', 4); star(x, c, c - 2, 5, 2, 5, 0, '#f2d13d'); };
  HAT.cowboy  = (x, c) => { ell(x, c, c + 6, 26, 12, 0, '#a8743a', 4.5); ell(x, c, c - 4, 14, 10, 0, '#8a5a36', 4); };
  HAT.halo    = (x, c) => { x.lineWidth = 6; x.strokeStyle = O; x.beginPath(); x.ellipse(c, c, 18, 8, 0, 0, Math.PI * 2); x.stroke(); x.lineWidth = 3.5; x.strokeStyle = '#ffd95e'; x.beginPath(); x.ellipse(c, c, 18, 8, 0, 0, Math.PI * 2); x.stroke(); };
  HAT.dragonh = (x, c) => { circle(x, c, c, 18, '#c94a3a', 4.5); poly(x, [[c - 4, c - 16], [c + 6, c - 26], [c + 10, c - 12]], '#f2c94c', 3); poly(x, [[c - 4, c + 16], [c + 6, c + 26], [c + 10, c + 12]], '#f2c94c', 3); eyes(x, c + 8, c, 7, 3, false, 2); };
  HAT.phones  = (x, c) => { x.lineWidth = 6; x.strokeStyle = O; x.beginPath(); x.arc(c, c, 17, -2.4, 2.4); x.stroke(); x.lineWidth = 3.5; x.strokeStyle = '#5fc7e8'; x.beginPath(); x.arc(c, c, 17, -2.4, 2.4); x.stroke(); for (const sg of [-1, 1]) ell(x, c - 4, c + sg * 15, 8, 10, 0, '#3a3a42', 3.5); };
  HAT.notecap = (x, c) => { circle(x, c, c, 17, '#5fc7e8', 4.5); x.lineWidth = 3.5; x.strokeStyle = O; x.beginPath(); x.moveTo(c + 4, c - 8); x.lineTo(c + 4, c + 4); x.stroke(); circle(x, c + 1, c + 5, 4, O); };
  HAT.rainbow = (x, c) => { const cols = ['#e05a4a', '#f2a83a', '#f2d13d', '#79ad46', '#4f8fe8', '#9a6ae8']; for (let i = 0; i < 6; i++) { x.lineWidth = 4; x.strokeStyle = cols[i]; x.beginPath(); x.arc(c, c + 10, 22 - i * 3.2, Math.PI, 0); x.stroke(); } };

  // wings (drawn as a pair, canvas 120x120, worn behind body)
  const WING = {};
  function wingPair(x, c, col, edge) {
    for (const sg of [-1, 1]) {
      x.save(); x.translate(c, c); x.scale(1, sg);
      x.beginPath();
      x.moveTo(-6, -10);
      x.quadraticCurveTo(-46, -44, -54, -14);
      x.quadraticCurveTo(-40, -12, -36, -4);
      x.closePath();
      x.fillStyle = col; x.fill();
      x.lineWidth = 5; x.strokeStyle = edge || O; x.stroke();
      x.restore();
    }
  }
  WING.feather = (x, w) => wingPair(x, w / 2, '#f5f1e6');
  WING.bat     = (x, w) => wingPair(x, w / 2, '#5a4a7a');
  WING.fairyw  = (x, w) => { x.globalAlpha = 0.8; wingPair(x, w / 2, '#bfeef2'); x.globalAlpha = 1; };
  WING.dragonw = (x, w) => wingPair(x, w / 2, '#c94a3a');

  // ================= GROUND DECOS =================
  function decoLeaf(x, w) { x.globalAlpha = 0.5; star(x, w / 2, w / 2, w * 0.45, w * 0.16, 4, 0.4, '#83b356'); x.globalAlpha = 1; }
  function decoDeadbush(x, w) {
    const c = w / 2; x.lineWidth = 6; x.strokeStyle = '#c46a3a';
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + 0.3;
      x.beginPath(); x.moveTo(c, c);
      x.quadraticCurveTo(c + Math.cos(a + 0.4) * w * 0.26, c + Math.sin(a + 0.4) * w * 0.26, c + Math.cos(a) * w * 0.44, c + Math.sin(a) * w * 0.44);
      x.stroke();
    }
  }
  function decoSnowflower(x, w) { x.globalAlpha = 0.85; star(x, w / 2, w / 2, w * 0.4, w * 0.15, 4, 0.2, '#f2f2ea'); x.globalAlpha = 1; }
  function decoCrescent(x, w) {
    const c = w / 2; x.globalAlpha = 0.45; x.fillStyle = '#e5e0d5';
    x.beginPath(); x.arc(c, c, w * 0.4, 0, Math.PI * 2); x.fill();
    x.globalCompositeOperation = 'destination-out';
    x.beginPath(); x.arc(c + w * 0.18, c - w * 0.1, w * 0.36, 0, Math.PI * 2); x.fill();
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
  }
  function decoPebble(x, w) { x.globalAlpha = 0.6; circle(x, w * 0.4, w * 0.5, w * 0.16, '#9c9284'); circle(x, w * 0.62, w * 0.42, w * 0.11, '#8c8274'); x.globalAlpha = 1; }

  // ================= BUILDER REGISTRY =================
  const builders = {
    playerBody: (skin) => mk(96, 96, (x, w, h) => playerBody(x, w, h, skin || '#f2a56a')),
    hand: () => mk(32, 32, (x) => circle(x, 16, 16, 10.5, '#f2a56a', 4.5)),
    animal: (species, baby, sleep) => {
      const size = species === 'mammoth' ? 150 : 110;
      return mk(size, size, (x, w, h) => {
        const s = baby ? 0.62 : 1;
        A[species] && A[species](x, w / 2, h / 2, s, { baby, sleep });
      });
    },
    tree: (biome, v) => mk(200, 200, (x, w, h) => biome === 'snow' ? treeSnow(x, w, h) : treeGrass(x, w, h, v)),
    cactus: () => mk(150, 150, cactus),
    bush: (snow) => mk(110, 110, (x, w, h) => bush(x, w, h, snow)),
    rock: (biome) => mk(140, 140, (x, w, h) => rock(x, w, h, biome)),
    goldrock: () => mk(140, 140, goldRock),
    log: () => mk(170, 80, logSprite),
    chest: () => mk(90, 90, chestSprite),
    wall: () => mk(90, 90, wall),
    door: () => mk(90, 90, door),
    spike: () => mk(110, 110, spike),
    windmillBase: () => mk(100, 100, windmillBase),
    windmillBlades: () => mk(150, 150, windmillBlades),
    'proj:apple': () => mk(30, 30, (x) => { circle(x, 15, 15, 9, '#e05a4a', 3.5); ell(x, 18, 6, 5, 3, -0.5, '#79ad46', 2); }),
    'proj:pebble': () => mk(22, 22, (x) => circle(x, 11, 11, 7, '#a89c88', 3)),
    badge: (type) => mk(44, 44, (x, w) => {
      const t = T.data.TYPES[type] || T.data.TYPES.normal;
      rrect(x, w / 2, w / 2, w - 8, w - 8, 10, t.color, 4);
      badgeSymbol(x, w, t.symbol);
    }),
    hat: (id) => mk(64, 64, (x, w) => { (HAT[id] || HAT.leafhat)(x, w / 2); }),
    wing: (id) => mk(120, 120, (x, w) => { (WING[id] || WING.feather)(x, w); }),
    chestart: (id) => mk(100, 100, (x, w) => {
      const pal = { wooden: ['#a8743a', '#c9925a'], stone: ['#8a8268', '#aaa284'], golden: ['#c9a13a', '#f2c94c'], special: ['#c94a6a', '#e8843a'], music: ['#5a4a8a', '#8a6ae8'] }[id] || ['#a8743a', '#c9925a'];
      const c = w / 2;
      rrect(x, c, c + 6, 62, 44, 9, pal[0], 5.5);
      rrect(x, c, c - 12, 68, 20, 8, pal[1], 5);
      rrect(x, c, c + 6, 12, 16, 3, '#f2d13d', 4);
      if (id === 'music') { x.lineWidth = 4; x.strokeStyle = '#5fc7e8'; x.beginPath(); x.moveTo(c + 18, c - 4); x.lineTo(c + 18, c + 14); x.stroke(); circle(x, c + 14, c + 15, 5, '#5fc7e8'); }
      if (id === 'special') star(x, c - 20, c - 10, 8, 3.5, 5, 0.3, '#fff');
    }),
    deco: (kind) => {
      const fns = { leaf: decoLeaf, deadbush: decoDeadbush, snowflower: decoSnowflower, crescent: decoCrescent, pebble: decoPebble };
      return mk(140, 140, (x, w) => (fns[kind] || decoLeaf)(x, w));
    },
    icon: (name) => mk(64, 64, (x, w) => {
      const map = {
        hand: I.hand, apple: I.apple, ga: I.ga, wood: I.wood, stone: I.stone, goldres: I.goldres,
        skull: I.skull, paw: I.paw, slingshot: I.slingshot,
        axe: (xx, ww) => I.axe(xx, ww, false), goldaxe: (xx, ww) => I.axe(xx, ww, true),
        sword: (xx, ww) => I.sword(xx, ww, false), goldsword: (xx, ww) => I.sword(xx, ww, true),
        defend: I.shield, attack: I.swords, stop: I.stop, move: I.move, skill: I.skill,
      };
      if (map[name]) { map[name](x, w); return; }
      // building icons reuse the building sprites
      const b = { wall: 'wall', door: 'door', spike: 'spike', windmill: 'windmillBase' }[name];
      if (b) {
        const spr = get(b);
        x.drawImage(spr, 6, 6, w - 12, w - 12);
        if (name === 'windmill') { const bl = get('windmillBlades'); x.drawImage(bl, 2, 2, w - 4, w - 4); }
      }
    }),
    held: (name) => mk(60, 60, (x, w) => {
      const map = { axe: () => I.axe(x, w), goldaxe: () => I.axe(x, w, true), sword: () => I.sword(x, w), goldsword: () => I.sword(x, w, true), slingshot: () => I.slingshot(x, w) };
      if (map[name]) map[name]();
    }),
  };

  function get(name, ...args) {
    const key = name + '|' + args.join('|');
    if (!cache.has(key)) {
      const b = builders[name];
      if (!b) return null;
      cache.set(key, b(...args));
    }
    return cache.get(key);
  }

  // canvas element clone for DOM use
  function spriteEl(name, ...args) {
    const src = get(name, ...args);
    const c = document.createElement('canvas');
    c.width = src.width; c.height = src.height;
    c.getContext('2d').drawImage(src, 0, 0);
    return c;
  }

  return { get, spriteEl, O };
})();
