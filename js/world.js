// ============ world.js — map generation, biomes, spatial grid ============
window.T = window.T || {};

T.world = (function () {
  const U = T.util;

  const W = 10000, H = 10000;
  const SHORE = 350;                       // ocean ring thickness
  // horizontal biome bands (top to bottom): snow / river / grass / river / desert
  const BANDS = {
    snowEnd: 3100,
    river1: [3100, 3450],
    grassEnd: 6650,
    river2: [6650, 7000],
  };

  function biomeAt(x, y) {
    if (x < SHORE || x > W - SHORE || y < SHORE || y > H - SHORE) return 'ocean';
    if (y < BANDS.snowEnd) return 'snow';
    if (y < BANDS.river1[1]) return 'river';
    if (y < BANDS.grassEnd) return 'grass';
    if (y < BANDS.river2[1]) return 'river';
    return 'desert';
  }
  function isWater(x, y) { const b = biomeAt(x, y); return b === 'river' || b === 'ocean'; }
  function isOcean(x, y) { return biomeAt(x, y) === 'ocean'; }

  const BIOME_COLORS = { grass: '#6fa14f', desert: '#d9b064', snow: '#d6cec2', river: '#4fa8d8', ocean: '#3f7391' };

  // ---------- spatial grid for static obstacles (nodes + buildings) ----------
  const CELL = 260;
  const grid = new Map(); // "cx,cy" -> array

  function cellKey(cx, cy) { return cx + ',' + cy; }
  function gridInsert(o) {
    const cx = Math.floor(o.x / CELL), cy = Math.floor(o.y / CELL);
    o._cx = cx; o._cy = cy;
    const k = cellKey(cx, cy);
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(o);
  }
  function gridRemove(o) {
    const k = cellKey(o._cx, o._cy);
    const arr = grid.get(k);
    if (arr) {
      const i = arr.indexOf(o);
      if (i >= 0) arr.splice(i, 1);
    }
  }
  // iterate objects with centers within r of (x,y) (approx by cells)
  function gridQuery(x, y, r, cb) {
    const c0x = Math.floor((x - r) / CELL), c1x = Math.floor((x + r) / CELL);
    const c0y = Math.floor((y - r) / CELL), c1y = Math.floor((y + r) / CELL);
    for (let cy = c0y; cy <= c1y; cy++) for (let cx = c0x; cx <= c1x; cx++) {
      const arr = grid.get(cellKey(cx, cy));
      if (arr) for (let i = arr.length - 1; i >= 0; i--) { if (cb(arr[i]) === false) return; }
    }
  }

  // ---------- resource nodes ----------
  // node: {id,kind,x,y,r(collision),drawR,sprite,spriteArgs,res,amt,shake,chest?}
  let nodes = [];

  const NODE_DEFS = {
    tree:     { sprite: 'tree',  res: 'wood',  amt: 1, r: 34 },
    snowtree: { sprite: 'tree',  res: 'wood',  amt: 1, r: 34 },
    cactus:   { sprite: 'cactus',res: 'food',  amt: 1, r: 36, hurt: 4 },
    bush:     { sprite: 'bush',  res: 'food',  amt: 1, r: 24 },
    rock:     { sprite: 'rock',  res: 'stone', amt: 1, r: 32 },
    goldrock: { sprite: 'goldrock', res: 'gold', amt: 2, r: 32 },
    log:      { sprite: 'log',   res: 'wood',  amt: 1, r: 30 },
    chest:    { sprite: 'chest', res: null,    amt: 0, r: 22, hp: 60 },
  };

  function addNode(kind, x, y, scale, spriteArgs) {
    const d = NODE_DEFS[kind];
    const n = {
      id: U.uid(), isNode: true, kind, x, y,
      scale: scale || 1,
      r: d.r * (scale || 1),
      sprite: d.sprite, spriteArgs: spriteArgs || [],
      res: d.res, amt: d.amt, hurt: d.hurt || 0,
      hp: d.hp || Infinity,
      shake: 0, rot: U.rand(0, Math.PI * 2),
    };
    nodes.push(n);
    gridInsert(n);
    return n;
  }

  function freeSpot(bx0, by0, bx1, by1, minGap, tries) {
    for (let t = 0; t < (tries || 24); t++) {
      const x = U.rand(bx0, bx1), y = U.rand(by0, by1);
      if (isWater(x, y)) continue;
      let ok = true;
      gridQuery(x, y, minGap, (o) => { if (U.dist(x, y, o.x, o.y) < minGap) { ok = false; return false; } });
      if (ok) return { x, y };
    }
    return null;
  }

  function scatter(kind, count, y0, y1, opts) {
    opts = opts || {};
    for (let i = 0; i < count; i++) {
      const p = freeSpot(SHORE + 60, y0, W - SHORE - 60, y1, opts.gap || 150);
      if (!p) continue;
      addNode(kind, p.x, p.y, opts.scale ? opts.scale() : 1, opts.args ? opts.args() : []);
    }
  }

  function gen() {
    nodes = [];
    grid.clear();

    const snow = [SHORE + 60, BANDS.snowEnd - 60];
    const grass = [BANDS.river1[1] + 60, BANDS.grassEnd - 60];
    const desert = [BANDS.river2[1] + 60, H - SHORE - 60];

    // grass biome
    scatter('tree', 210, grass[0], grass[1], { gap: 190, scale: () => U.rand(0.75, 1.35), args: () => ['grass', U.randInt(0, 2)] });
    scatter('rock', 80, grass[0], grass[1], { gap: 170, scale: () => U.rand(0.7, 1.1), args: () => ['grass'] });
    scatter('bush', 90, grass[0], grass[1], { gap: 150, scale: () => U.rand(0.8, 1.1), args: () => [false] });
    scatter('goldrock', 26, grass[0], grass[1], { gap: 260, scale: () => U.rand(0.8, 1) });

    // desert
    scatter('cactus', 110, desert[0], desert[1], { gap: 190, scale: () => U.rand(0.75, 1.2) });
    scatter('rock', 90, desert[0], desert[1], { gap: 170, scale: () => U.rand(0.7, 1.15), args: () => ['desert'] });
    scatter('log', 60, desert[0], desert[1], { gap: 200, scale: () => U.rand(0.8, 1.1) });
    scatter('goldrock', 30, desert[0], desert[1], { gap: 240, scale: () => U.rand(0.8, 1) });

    // snow
    scatter('snowtree', 150, snow[0], snow[1], { gap: 190, scale: () => U.rand(0.75, 1.3), args: () => ['snow', 0] });
    scatter('rock', 80, snow[0], snow[1], { gap: 170, scale: () => U.rand(0.7, 1.1), args: () => ['snow'] });
    scatter('bush', 55, snow[0], snow[1], { gap: 170, scale: () => U.rand(0.8, 1.05), args: () => [true] });
    scatter('goldrock', 26, snow[0], snow[1], { gap: 240, scale: () => U.rand(0.8, 1) });

    // golden apple chests, all biomes
    scatter('chest', 12, grass[0], grass[1], { gap: 500 });
    scatter('chest', 8, desert[0], desert[1], { gap: 500 });
    scatter('chest', 8, snow[0], snow[1], { gap: 500 });
  }

  function removeNode(n) {
    const i = nodes.indexOf(n);
    if (i >= 0) nodes.splice(i, 1);
    gridRemove(n);
  }

  // random land position inside a biome band
  function randPos(biome) {
    const ranges = {
      snow: [SHORE + 120, BANDS.snowEnd - 120],
      grass: [BANDS.river1[1] + 120, BANDS.grassEnd - 120],
      desert: [BANDS.river2[1] + 120, H - SHORE - 120],
    };
    const rg = ranges[biome] || ranges.grass;
    for (let t = 0; t < 40; t++) {
      const x = U.rand(SHORE + 120, W - SHORE - 120), y = U.rand(rg[0], rg[1]);
      let ok = !isWater(x, y);
      if (ok) gridQuery(x, y, 90, (o) => { if (U.dist(x, y, o.x, o.y) < o.r + 40) { ok = false; return false; } });
      if (ok) return { x, y };
    }
    return { x: W / 2, y: (rg[0] + rg[1]) / 2 };
  }

  // deterministic ground decorations for a cell (for render-time drawing)
  const DECO_CELL = 420;
  function decosForCell(cx, cy) {
    const out = [];
    const baseX = cx * DECO_CELL, baseY = cy * DECO_CELL;
    const n = Math.floor(U.hash2(cx, cy, 99) * 4); // 0..3 decos per cell
    for (let i = 0; i < n; i++) {
      const x = baseX + U.hash2(cx, cy, 7 + i * 13) * DECO_CELL;
      const y = baseY + U.hash2(cx, cy, 31 + i * 17) * DECO_CELL;
      const b = biomeAt(x, y);
      if (b === 'ocean' || b === 'river') continue;
      const roll = U.hash2(cx, cy, 51 + i * 23);
      let kind;
      if (b === 'grass') kind = roll < 0.75 ? 'leaf' : 'pebble';
      else if (b === 'desert') kind = roll < 0.7 ? 'deadbush' : 'pebble';
      else kind = roll < 0.5 ? 'snowflower' : 'crescent';
      const s = 0.5 + U.hash2(cx, cy, 71 + i * 29) * 1.1;
      const rot = U.hash2(cx, cy, 91 + i * 37) * Math.PI * 2;
      out.push({ x, y, kind, s, rot });
    }
    return out;
  }

  return {
    W, H, SHORE, BANDS, CELL, DECO_CELL,
    BIOME_COLORS,
    biomeAt, isWater, isOcean,
    gen, nodes: () => nodes, removeNode, addNode,
    gridInsert, gridRemove, gridQuery,
    randPos, decosForCell,
  };
})();
