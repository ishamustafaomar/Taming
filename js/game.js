// ============ game.js — core loop, combat, gathering, taming, rendering ============
window.T = window.T || {};

T.game = (function () {
  const U = T.util, D = T.data, WD = () => T.world;

  let canvas, ctx;
  let running = false;
  let lastT = 0;
  let time = 0;                 // in-game elapsed seconds
  const DAY_LEN = 240;

  const G = {
    players: [], animals: [], buildings: [], projectiles: [],
    texts: [], particles: [],
    player: null,
    serverName: 'Atlanta #1',
    cam: { x: 0, y: 0 },
    respawnQueue: [],
  };

  const input = {
    keys: {}, mx: 0, my: 0, lmb: false, shift: false,
  };

  // ---------------- setup ----------------
  function init(opts) {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    resize();

    T.world.gen();
    G.players.length = 0; G.animals.length = 0; G.buildings.length = 0;
    G.projectiles.length = 0; G.texts.length = 0; G.particles.length = 0;
    G.respawnQueue.length = 0;
    time = U.rand(20, 60);
    G.serverName = opts.server || 'Atlanta #1';

    // human player
    const p = new T.Player({ human: true, name: opts.name || 'unnamed', biome: 'grass' });
    p.hat = null; p.cosmetic = opts.cosmetic || null;
    G.player = p;
    G.players.push(p);
    G.cam.x = p.x; G.cam.y = p.y;

    // starting pet from the menu selection
    if (opts.pet && D.ANIMALS[opts.pet]) {
      const pet = new T.Animal(opts.pet, { baby: true, x: p.x + 60, y: p.y + 40 });
      adopt(p, pet, false);
      G.animals.push(pet);
    }

    // bots
    const names = D.BOT_NAMES.slice();
    for (let i = 0; i < 9; i++) {
      const ni = U.randInt(0, names.length - 1);
      const b = new T.Player({ human: false, name: names.splice(ni, 1)[0] });
      b.addXp(U.randInt(0, 1300));
      b.res.gold = U.randInt(0, 400); b.score = b.res.gold + U.randInt(0, 2500);
      b.res.wood = U.randInt(10, 80); b.res.stone = U.randInt(5, 50); b.res.food = U.randInt(5, 40);
      if (U.chance(0.4)) {
        const sp = U.pick(D.ANIMAL_KEYS);
        const pet = new T.Animal(sp, { baby: U.chance(0.5), x: b.x + 50, y: b.y + 40, level: U.randInt(1, 2) });
        adopt(b, pet, false);
        G.animals.push(pet);
      }
      G.players.push(b);
    }

    // wild animals
    const POP = { rabbit: 26, wolf: 18, bear: 8, bee: 14, camel: 10, scorpion: 14, snake: 12, penguin: 16, fox: 12, mammoth: 4 };
    for (const sp in POP) {
      for (let i = 0; i < POP[sp]; i++) spawnWild(sp);
    }

    bindInput();
    T.ui.enterGame();
    if (!running) { running = true; lastT = performance.now(); requestAnimationFrame(loop); }
  }

  function spawnWild(sp, nearX, nearY) {
    const baby = U.chance(0.32);
    const a = new T.Animal(sp, { baby, level: baby ? 1 : (U.chance(0.25) ? 2 : 1) });
    if (nearX != null) { a.x = nearX; a.y = nearY; }
    G.animals.push(a);
    return a;
  }

  function adopt(owner, pet, announce) {
    pet.owner = owner;
    pet.command = 'follow';
    pet.petName = pet.def.name;
    pet.sleeping = false;
    pet.target = null;
    owner.pets.push(pet);
    if (owner.human) {
      T.ui.refreshPetPanel();
      if (announce) {
        T.sfx.play('tame');
        T.ui.toast('You tamed a ' + pet.def.name + '!');
        T.ui.unlockPet(pet.species);
        challengeStat('tames', 1);
      }
    }
  }

  function stopGame() {
    running = false;
    unbindInput();
    input.keys = {};
    input.lmb = false;
    input.shift = false;
  }

  function exitToMenu() {
    stopGame();
    T.ui.exitGame();
  }

  // ---------------- input ----------------
  function onKeyDown(e) {
    if (e.repeat) return;
    const chatOpen = !document.getElementById('chatWrap').classList.contains('hidden');
    if (e.key === 'Enter') { T.ui.toggleChat(); return; }
    if (chatOpen) return;
    input.keys[e.key.toLowerCase()] = true;
    if (e.key === 'Shift') input.shift = true;
    const n = parseInt(e.key);
    if (n >= 1 && n <= 7) selectSlot(n - 1);
    if (e.key.toLowerCase() === 'q') castAllSkills();
    if (e.key.toLowerCase() === 'f') {
      const a = nearestTamable();
      if (a) tryTame(G.player, a);
    }
  }
  function onKeyUp(e) {
    input.keys[e.key.toLowerCase()] = false;
    if (e.key === 'Shift') input.shift = false;
  }
  function onMouseMove(e) { input.mx = e.clientX; input.my = e.clientY; }
  function onMouseDown(e) {
    if (e.target !== canvas) return;
    if (e.button === 0) { input.lmb = true; humanAct(); }
    if (e.button === 2) petMoveOrder();
  }
  function onMouseUp(e) { if (e.button === 0) input.lmb = false; }
  function onCtx(e) { e.preventDefault(); }

  function bindInput() {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('contextmenu', onCtx);
    window.addEventListener('resize', resize);
  }
  function unbindInput() {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('mouseup', onMouseUp);
    window.removeEventListener('contextmenu', onCtx);
  }

  function resize() {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function viewScale() { return Math.max(canvas.width / 1650, canvas.height / 930); }
  function screenToWorld(sx, sy) {
    const s = viewScale();
    return { x: G.cam.x + (sx - canvas.width / 2) / s, y: G.cam.y + (sy - canvas.height / 2) / s };
  }

  function selectSlot(i) {
    const p = G.player;
    const items = hotbarItems(p);
    if (i >= items.length) return;
    const key = items[i] === 'tool' ? p.tool : items[i];
    if (D.ITEMS[key].unlockAge > p.age) { T.sfx.play('deny'); return; }
    p.slot = i;
    T.sfx.play('click');
    T.ui.updateHotbarSel();
  }

  function hotbarItems() { return D.HOTBAR; }

  // ---------------- human actions ----------------
  function humanAct() {
    const p = G.player;
    if (!p || p.dead) return;
    const key = p.heldItem();
    const def = D.ITEMS[key];
    if (p.attackCd > 0) return;

    if (def.kind === 'food') {
      if (p.res.food <= 0) { p.attackCd = 0.35; T.sfx.play('deny'); return; }
      p.attackCd = 0.35;
      p.res.food--;
      const heal = def.heal * (p.hasEffect('chef') ? 2 : 1);
      p.hp = Math.min(p.maxHp, p.hp + heal);
      p.food = Math.min(100, p.food + 30);
      addText(p.x, p.y - 46, '+' + heal, '#8fd44a');
      T.sfx.play('eat');
      T.ui.updateHUD();
      return;
    }
    if (def.kind === 'build') {
      const w = screenToWorld(input.mx, input.my);
      const ang = U.angleTo(p.x, p.y, w.x, w.y);
      const d = p.r + def.br + 8;
      placeBuilding(p, key, p.x + Math.cos(ang) * d, p.y + Math.sin(ang) * d, true);
      return;
    }
    if (def.kind === 'ranged') {
      if (p.res.food <= 0) { p.attackCd = def.cd; T.sfx.play('deny'); return; }
      p.attackCd = def.cd;
      p.res.food--;
      G.projectiles.push(new T.Projectile(p, p.x + Math.cos(p.angle) * 34, p.y + Math.sin(p.angle) * 34, p.angle, 'apple'));
      T.sfx.play('shoot');
      T.ui.updateHUD();
      return;
    }
    // melee tool
    p.attackCd = def.cd;
    playerSwing(p);
  }

  // start the swing animation; damage resolves mid-swing
  function playerSwing(p) {
    p.swingT = 0.26;
    p.swingHitDone = false;
    if (p === G.player) T.sfx.play('swing');
  }

  function resolveSwing(p) {
    const toolKey = p.human ? (p.heldItem() === p.tool ? p.tool : p.tool) : p.tool;
    const def = D.ITEMS[toolKey] || D.ITEMS.hand;
    const range = def.range;
    let gathered = false, hitSomething = false, nodesHit = 0;

    // static targets: nodes & buildings
    WD().gridQuery(p.x, p.y, range + 80, (o) => {
      const d = U.dist(p.x, p.y, o.x, o.y);
      if (d > range + o.r) return;
      const ang = U.angleTo(p.x, p.y, o.x, o.y);
      if (Math.abs(U.angleDiff(p.angle, ang)) > 1.15) return;

      if (o.isNode) {
        if (nodesHit >= 2) return;
        nodesHit++;
        o.shake = 0.25;
        if (o.kind === 'chest') {
          o.hp -= def.dmg;
          burst(o.x, o.y, '#e0a83a', 6);
          if (p === G.player) T.sfx.play('hit');
          if (o.hp <= 0) {
            o._removed = true; WD().removeNode(o);
            burst(o.x, o.y, '#f2c94c', 16);
            if (p.human) {
              const ga = U.randInt(12, 32);
              T.ui.addGA(ga);
              addText(o.x, o.y - 30, '+' + ga + ' golden apples', '#ffd95e');
              T.sfx.play('chest');
            } else p.addRes('gold', 30);
          }
          hitSomething = true;
          return;
        }
        if (o.res) {
          let amt = o.amt * (def.gather || 1);
          if (p.hasEffect('gather') && U.chance(0.25)) amt++;
          if (p.hasEffect('miner') && (o.res === 'stone' || o.res === 'gold')) amt++;
          p.addRes(o.res, amt);
          p.addXp(amt);
          if (o.hurt && !p.hasEffect('armor')) p.damage(o.hurt, null);
          if (p === G.player) {
            T.sfx.play(o.res === 'wood' ? 'chop' : o.res === 'stone' ? 'rock' : o.res === 'gold' ? 'gold' : 'collect');
            T.ui.updateHUD();
          }
          const cols = { wood: '#a8743a', stone: '#c2b7a3', food: '#e05a4a', gold: '#f2c94c' };
          addText(o.x, o.y - o.r - 8, '+' + amt, cols[o.res]);
          burst(o.x, o.y - 10, cols[o.res], 5);
          gathered = true;
        }
        return;
      }
      if (o.isBuilding && !o.dead) {
        if (o.owner === p) return; // don't smash your own walls by accident
        o.damage(def.dmg, p);
        hitSomething = true;
        if (p === G.player) T.sfx.play('hit');
      }
    });

    // dynamic targets: animals & players
    for (const e of combatants()) {
      if (e === p || e.dead) continue;
      if (e.isAnimal && e.owner === p) continue;
      const d = U.dist(p.x, p.y, e.x, e.y);
      if (d > range + e.r) continue;
      const ang = U.angleTo(p.x, p.y, e.x, e.y);
      if (Math.abs(U.angleDiff(p.angle, ang)) > 1.05) continue;
      let dmg = def.dmg;
      if (p.hasEffect('rage')) dmg *= 1.2;
      e.damage(dmg, p, null);
      hitSomething = true;
      if (p.hasEffect('leech')) p.hp = Math.min(p.maxHp, p.hp + dmg * 0.15);
      // knockback
      const kb = 18;
      tryMove(e, e.x + Math.cos(ang) * kb, e.y + Math.sin(ang) * kb);
      if (p === G.player) T.sfx.play('hit');
    }
    if (!gathered && !hitSomething && p === G.player) { /* whiff */ }
  }

  // ---------------- building ----------------
  function placeBuilding(p, kind, x, y, feedback) {
    const def = D.ITEMS[kind];
    // afford?
    for (const r in def.cost) if ((p.res[r] || 0) < def.cost[r]) { if (feedback) { p.attackCd = 0.3; T.sfx.play('deny'); T.ui.toast('Not enough resources'); } return false; }
    // valid ground?
    if (WD().isWater(x, y)) { if (feedback) { p.attackCd = 0.3; T.sfx.play('deny'); } return false; }
    let blocked = false;
    WD().gridQuery(x, y, 140, (o) => {
      if (U.dist(x, y, o.x, o.y) < o.r + def.br - 4) { blocked = true; return false; }
    });
    for (const e of combatants()) {
      if (e !== p && !e.dead && U.dist(x, y, e.x, e.y) < e.r + def.br - 6) { blocked = true; break; }
    }
    if (blocked) { if (feedback) { p.attackCd = 0.3; T.sfx.play('deny'); } return false; }

    for (const r in def.cost) p.res[r] -= def.cost[r];
    const b = new T.Building(kind, p, x, y);
    G.buildings.push(b);
    WD().gridInsert(b);
    if (kind === 'windmill') p.windmills++;
    if (p === G.player) { T.sfx.play('place'); T.ui.updateHUD(); }
    p.attackCd = 0.3;
    return true;
  }

  // ---------------- taming ----------------
  const MAX_PETS = 3;
  function nearestTamable() {
    const p = G.player;
    if (!p || p.dead || p.pets.length >= MAX_PETS) return null;
    for (const a of G.animals) {
      if (a.dead || a.owner || !a.baby || !a.sleeping) continue;
      if (U.dist(p.x, p.y, a.x, a.y) < 85) return a;
    }
    return null;
  }

  function tryTame(p, a) {
    if (!a || a.dead || a.owner || p.pets.length >= MAX_PETS) return false;
    let chance = a.def.tame + a.tameBoost;
    if (p.hasEffect('tamer')) chance += 0.15;
    const ok = U.chance(chance);
    if (ok) {
      adopt(p, a, true);
      burst(a.x, a.y, '#f2a8d0', 14);
    } else {
      a.sleeping = false;
      a.tameBoost = 0;
      a.bFlee = p; a.stateT = U.rand(2, 4);
      if (p.human) { T.sfx.play('fail'); addText(a.x, a.y - 40, 'It ran away!', '#f2ead9'); }
    }
    if (p.human) T.ui.hidePaw();
    return ok;
  }

  // ---------------- pet commands ----------------
  function selectedPet() {
    const p = G.player;
    if (!p.pets.length) return null;
    p.selectedPet = Math.min(p.selectedPet, p.pets.length - 1);
    return p.pets[p.selectedPet];
  }
  function petCommand(cmd) {
    const pet = selectedPet();
    if (!pet) return;
    if (cmd === 'skill') { T.ai.castSkill(pet); T.sfx.play('pet'); return; }
    pet.command = cmd;
    if (cmd === 'stop') pet.target = null;
    if (cmd === 'attack') pet.target = null; // re-acquire
    T.sfx.play('pet');
    T.ui.refreshPetPanel();
  }
  function petMoveOrder() {
    const p = G.player;
    if (!p || !p.pets.length) return;
    const w = screenToWorld(input.mx, input.my);
    const targets = input.shift ? p.pets : [selectedPet()].filter(Boolean);
    for (const pet of targets) {
      pet.command = 'move';
      pet.moveTarget = { x: w.x, y: w.y };
      pet.target = null;
    }
    addText(w.x, w.y, '⬇', '#fff');
    T.sfx.play('pet');
  }
  function castAllSkills() {
    for (const pet of G.player.pets) T.ai.castSkill(pet);
  }

  // ---------------- movement & collisions ----------------
  function tryMove(e, nx, ny) {
    const S = WD().SHORE;
    nx = U.clamp(nx, S + e.r, WD().W - S - e.r);
    ny = U.clamp(ny, S + e.r, WD().H - S - e.r);

    // axis-separated collision against static objects
    const collide = (px, py) => {
      let hit = null;
      WD().gridQuery(px, py, 120, (o) => {
        if (o.dead || o._removed) return;
        if (o.isNode && (o.kind === 'bush')) return;         // bushes are walkable
        if (o.isBuilding && !o.blocks(e)) return;
        const rr = o.r + e.r * 0.8;
        if (U.dist2(px, py, o.x, o.y) < rr * rr) { hit = o; return false; }
      });
      return hit;
    };

    let hx = collide(nx, e.y);
    if (!hx) e.x = nx;
    let hy = collide(e.x, ny);
    if (!hy) e.y = ny;

    // spike contact damage
    const h = hx || hy;
    if (h && h.isBuilding && h.kind === 'spike' && h.owner !== e && !(e.isAnimal && e.owner === h.owner)) {
      const last = h.spikeCd.get(e.id) || 0;
      if (time - last > 0.8) {
        h.spikeCd.set(e.id, time);
        e.damage(D.ITEMS.spike.dmg, h.owner);
      }
    }
  }

  function combatants() {
    // players + animals (buildings handled separately)
    return G.players.concat(G.animals);
  }

  // ---------------- FX ----------------
  function addText(x, y, txt, color) {
    if (G.texts.length > 80) G.texts.shift();
    G.texts.push(new T.FloatText(x, y, txt, color));
  }
  function burst(x, y, color, n) {
    for (let i = 0; i < (n || 8); i++) {
      if (G.particles.length > 220) break;
      G.particles.push(new T.Particle(x, y, color));
    }
  }

  // ---------------- death hooks ----------------
  function onPlayerDeath(p) {
    if (p.human) {
      T.sfx.play('death');
      T.ui.showDeath(p);
    }
  }
  function onAnimalDeath(a) {
    burst(a.x, a.y, '#e05a4a', 10);
    if (!a.owner) G.respawnQueue.push({ sp: a.species, t: U.rand(20, 45) });
  }
  function onBuildingDeath(b) {
    burst(b.x, b.y, '#a8743a', 12);
    WD().gridRemove(b);
  }

  // ---------------- challenges bridge ----------------
  function challengeStat(stat, n, absolute) {
    T.ui.challengeStat(stat, n, absolute);
  }

  // ---------------- update ----------------
  function update(dt) {
    time += dt;
    const p = G.player;

    // human movement & aim
    if (p && !p.dead) {
      let dx = 0, dy = 0;
      if (input.keys['w'] || input.keys['arrowup']) dy--;
      if (input.keys['s'] || input.keys['arrowdown']) dy++;
      if (input.keys['a'] || input.keys['arrowleft']) dx--;
      if (input.keys['d'] || input.keys['arrowright']) dx++;
      if (dx || dy) {
        const l = Math.hypot(dx, dy);
        const sp = 205 * p.speedMult() * (p._slowT > 0 ? 0.6 : 1);
        tryMove(p, p.x + (dx / l) * sp * dt, p.y + (dy / l) * sp * dt);
        p.walk = (p.walk || 0) + sp * dt;
      }
      const w = screenToWorld(input.mx, input.my);
      p.angle = U.angleTo(p.x, p.y, w.x, w.y);
      if (input.lmb && p.attackCd <= 0) humanAct();

      // paw button visibility
      const tamable = nearestTamable();
      if (tamable) T.ui.showPaw(); else T.ui.hidePaw();
    }

    // all players common ticks
    for (const pl of G.players) {
      if (pl.dead) {
        if (!pl.human) {
          pl.respawnT -= dt;
          if (pl.respawnT <= 0) pl.respawn();
        }
        continue;
      }
      pl.attackCd = Math.max(0, pl.attackCd - dt);
      if (pl._slowT) pl._slowT = Math.max(0, pl._slowT - dt);
      if (pl.swingT > 0) {
        pl.swingT -= dt;
        if (!pl.swingHitDone && pl.swingT <= 0.13) { pl.swingHitDone = true; resolveSwing(pl); }
      }
      // hunger / regen / poison
      pl.food = Math.max(0, pl.food - dt * 0.45);
      if (pl.food <= 0) {
        // starvation ticks once per second (damage() clamps to a 1 HP minimum per call)
        pl._starveTick = (pl._starveTick || 0) - dt;
        if (pl._starveTick <= 0) { pl._starveTick = 1; pl.damage(2, null); }
      }
      else if (pl.food > 55 && pl.hp < pl.maxHp) pl.hp = Math.min(pl.maxHp, pl.hp + dt * 2.4);
      if (pl.hasEffect('regen')) pl.hp = Math.min(pl.maxHp, pl.hp + dt * 2);
      if (pl.poisonT > 0) {
        pl.poisonT -= dt;
        pl._poisonTick = (pl._poisonTick || 0) - dt;
        if (pl._poisonTick <= 0) { pl._poisonTick = 1; pl.damage(4, pl.poisonSrc); }
      }
      if (pl.hurtFlash > 0) pl.hurtFlash -= dt;
      if (pl.chatT > 0) { pl.chatT -= dt; if (pl.chatT <= 0) pl.chatMsg = null; }
      if (!pl.human) T.ai.updateBot(pl, dt);
    }

    // animals
    for (const a of G.animals) {
      if (!a.dead) {
        T.ai.updateAnimal(a, dt);
        if (a.hurtFlash > 0) a.hurtFlash -= dt;
      }
    }
    // cleanup dead animals
    for (let i = G.animals.length - 1; i >= 0; i--) if (G.animals[i].dead) G.animals.splice(i, 1);
    for (let i = G.buildings.length - 1; i >= 0; i--) if (G.buildings[i].dead) G.buildings.splice(i, 1);

    // respawn queue
    for (let i = G.respawnQueue.length - 1; i >= 0; i--) {
      const q = G.respawnQueue[i];
      q.t -= dt;
      if (q.t <= 0) { spawnWild(q.sp); G.respawnQueue.splice(i, 1); }
    }

    // node hit-shake decay (dt-based so it's refresh-rate independent)
    for (const n of WD().nodes()) if (n.shake > 0) n.shake -= dt;

    // buildings: windmills generate gold
    for (const b of G.buildings) {
      if (b.kind === 'windmill') {
        b.bladeRot += dt * 1.6;
        b.gpT += dt;
        if (b.gpT >= 5) {
          b.gpT = 0;
          if (b.owner && !b.owner.dead) {
            const gp = (D.ITEMS[b.kind] && D.ITEMS[b.kind].gp) || 1;
            b.owner.addRes('gold', gp);
            if (b.owner === G.player) { addText(b.x, b.y - 40, '+' + gp, '#f2c94c'); T.ui.updateHUD(); }
          }
        }
      }
      if (b.shake > 0) b.shake -= dt;
    }

    // projectiles
    for (const pr of G.projectiles) {
      pr.life -= dt;
      if (pr.life <= 0) { pr.dead = true; continue; }
      pr.x += pr.vx * dt; pr.y += pr.vy * dt;
      // hit static
      let hitObj = null;
      WD().gridQuery(pr.x, pr.y, 90, (o) => {
        if (o._removed || o.dead) return;
        if (o.isNode && o.kind === 'bush') return;
        if (U.dist(pr.x, pr.y, o.x, o.y) < o.r) { hitObj = o; return false; }
      });
      if (hitObj) {
        pr.dead = true;
        if (hitObj.isBuilding && hitObj.owner !== pr.owner) hitObj.damage(pr.dmg, pr.owner);
        burst(pr.x, pr.y, '#e05a4a', 4);
        continue;
      }
      for (const e of combatants()) {
        if (e === pr.owner || e.dead) continue;
        if (e.isAnimal && e.owner === pr.owner) continue;
        if (U.dist(pr.x, pr.y, e.x, e.y) < e.r + 8) {
          pr.dead = true;
          if (e.isAnimal && e.baby && !e.owner) {
            // apple snack: easier to tame
            e.tameBoost = Math.min(0.3, e.tameBoost + 0.15);
            addText(e.x, e.y - e.r - 12, 'yum! (+tame)', '#f2a8d0');
            burst(e.x, e.y, '#f2a8d0', 6);
          } else {
            e.damage(pr.dmg, pr.owner);
          }
          break;
        }
      }
    }
    for (let i = G.projectiles.length - 1; i >= 0; i--) if (G.projectiles[i].dead) G.projectiles.splice(i, 1);

    // fx
    for (let i = G.texts.length - 1; i >= 0; i--) {
      const t = G.texts[i];
      t.t -= dt; t.y -= 34 * dt;
      if (t.t <= 0) G.texts.splice(i, 1);
    }
    for (let i = G.particles.length - 1; i >= 0; i--) {
      const pt = G.particles[i];
      pt.t -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      pt.vx *= 0.9; pt.vy *= 0.9;
      if (pt.t <= 0) G.particles.splice(i, 1);
    }

    // camera
    if (p) {
      G.cam.x = U.lerp(G.cam.x || p.x, p.x, Math.min(1, dt * 6));
      G.cam.y = U.lerp(G.cam.y || p.y, p.y, Math.min(1, dt * 6));
    }

    // HUD refresh (cheap parts every frame, heavier at interval)
    T.ui.tick(dt);
  }

  // ---------------- render ----------------
  function nightFactor() {
    const c = (time % DAY_LEN) / DAY_LEN;      // 0..1
    // day 0..0.55, dusk, night, dawn
    if (c < 0.5) return 0;
    if (c < 0.6) return (c - 0.5) / 0.1;
    if (c < 0.9) return 1;
    return 1 - (c - 0.9) / 0.1;
  }

  function render() {
    const p = G.player;
    const s = viewScale();
    const w = canvas.width, h = canvas.height;
    const halfW = w / 2 / s, halfH = h / 2 / s;
    const vx0 = G.cam.x - halfW, vy0 = G.cam.y - halfH, vx1 = G.cam.x + halfW, vy1 = G.cam.y + halfH;

    ctx.save();
    ctx.scale(s, s);
    ctx.translate(-vx0, -vy0);

    // ---- ground bands ----
    const B = WD().BANDS, S = WD().SHORE, C = WD().BIOME_COLORS;
    ctx.fillStyle = C.ocean; ctx.fillRect(vx0, vy0, vx1 - vx0, vy1 - vy0);
    const landX0 = Math.max(vx0, S), landX1 = Math.min(vx1, WD().W - S);
    const bands = [
      [S, B.snowEnd, C.snow], [B.river1[0], B.river1[1], C.river],
      [B.river1[1], B.grassEnd, C.grass], [B.river2[0], B.river2[1], C.river],
      [B.river2[1], WD().H - S, C.desert],
    ];
    for (const [y0, y1, col] of bands) {
      const a = Math.max(vy0, y0), b = Math.min(vy1, y1);
      if (a < b && landX0 < landX1) { ctx.fillStyle = col; ctx.fillRect(landX0, a, landX1 - landX0, b - a); }
    }
    // soft band edges
    ctx.lineWidth = 14; ctx.strokeStyle = 'rgba(0,0,0,0.10)';
    for (const yy of [B.snowEnd, B.river1[1], B.grassEnd, B.river2[1]]) {
      if (yy > vy0 - 20 && yy < vy1 + 20 && landX0 < landX1) {
        ctx.beginPath(); ctx.moveTo(landX0, yy); ctx.lineTo(landX1, yy); ctx.stroke();
      }
    }
    // water waves (animated arcs)
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    const waveCell = 300;
    for (let cy = Math.floor(vy0 / waveCell); cy <= Math.floor(vy1 / waveCell); cy++) {
      for (let cx = Math.floor(vx0 / waveCell); cx <= Math.floor(vx1 / waveCell); cx++) {
        const wx = cx * waveCell + U.hash2(cx, cy, 3) * waveCell;
        const wy = cy * waveCell + U.hash2(cx, cy, 5) * waveCell;
        if (!WD().isWater(wx, wy)) continue;
        const ph = (time * 0.7 + U.hash2(cx, cy, 9) * 6) % 3;
        if (ph > 1.6) continue;
        ctx.globalAlpha = 0.35 * (1 - Math.abs(ph - 0.8));
        ctx.beginPath(); ctx.arc(wx, wy, 18 + ph * 10, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    // ground decos
    const DC = WD().DECO_CELL;
    for (let cy = Math.floor(vy0 / DC); cy <= Math.floor(vy1 / DC); cy++) {
      for (let cx = Math.floor(vx0 / DC); cx <= Math.floor(vx1 / DC); cx++) {
        for (const d of WD().decosForCell(cx, cy)) {
          const spr = T.assets.get('deco', d.kind);
          const sz = 140 * d.s;
          ctx.save();
          ctx.translate(d.x, d.y); ctx.rotate(d.rot);
          ctx.drawImage(spr, -sz / 2, -sz / 2, sz, sz);
          ctx.restore();
        }
      }
    }

    // ---- placement ghost ----
    if (p && !p.dead) {
      const key = p.heldItem();
      const def = D.ITEMS[key];
      if (def && def.kind === 'build') {
        const d = p.r + def.br + 8;
        const gx = p.x + Math.cos(p.angle) * d, gy = p.y + Math.sin(p.angle) * d;
        const spr = T.assets.get(key === 'windmill' ? 'windmillBase' : key);
        ctx.globalAlpha = 0.45;
        ctx.drawImage(spr, gx - def.br, gy - def.br, def.br * 2, def.br * 2);
        ctx.globalAlpha = 1;
      }
    }

    // ---- world objects, y-sorted ----
    const drawables = [];
    WD().gridQuery(G.cam.x, G.cam.y, Math.max(halfW, halfH) + 260, (o) => {
      if (o._removed || o.dead) return;
      if (o.x < vx0 - 200 || o.x > vx1 + 200 || o.y < vy0 - 200 || o.y > vy1 + 200) return;
      drawables.push(o);
    });
    for (const a of G.animals) if (!a.dead && a.x > vx0 - 200 && a.x < vx1 + 200 && a.y > vy0 - 200 && a.y < vy1 + 200) drawables.push(a);
    for (const pl of G.players) if (!pl.dead && pl.x > vx0 - 200 && pl.x < vx1 + 200 && pl.y > vy0 - 200 && pl.y < vy1 + 200) drawables.push(pl);
    drawables.sort((a, b) => a.y - b.y);

    for (const o of drawables) {
      if (o.isNode) drawNode(o);
      else if (o.isBuilding) drawBuilding(o);
      else if (o.isAnimal) drawAnimal(o);
      else if (o.isPlayer) drawPlayer(o);
    }

    // projectiles
    for (const pr of G.projectiles) {
      const spr = T.assets.get('proj:' + pr.kind);
      ctx.drawImage(spr, pr.x - 14, pr.y - 14, 28, 28);
    }
    // particles
    for (const pt of G.particles) {
      ctx.globalAlpha = Math.min(1, pt.t * 3);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // floating text
    ctx.textAlign = 'center';
    for (const t of G.texts) {
      ctx.globalAlpha = Math.min(1, t.t * 2);
      ctx.font = '800 22px "Baloo 2", "Trebuchet MS", sans-serif';
      ctx.lineWidth = 5; ctx.strokeStyle = '#33291e';
      ctx.strokeText(t.txt, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.txt, t.x, t.y);
      ctx.globalAlpha = 1;
    }

    ctx.restore();

    // ---- night overlay ----
    const nf = nightFactor();
    if (nf > 0.02 && p) {
      const px = (p.x - vx0) * s, py = (p.y - vy0) * s;
      const grad = ctx.createRadialGradient(px, py, 120 * s, px, py, 520 * s);
      grad.addColorStop(0, 'rgba(8,10,30,0)');
      grad.addColorStop(1, 'rgba(8,10,30,' + (0.55 * nf).toFixed(3) + ')');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
  }

  function drawNode(o) {
    let spr;
    if (o.sprite === 'tree') spr = T.assets.get('tree', o.spriteArgs[0] || 'grass', o.spriteArgs[1] || 0);
    else if (o.sprite === 'rock') spr = T.assets.get('rock', o.spriteArgs[0] || 'grass');
    else if (o.sprite === 'bush') spr = T.assets.get('bush', o.spriteArgs[0] || false);
    else spr = T.assets.get(o.sprite);
    if (!spr) return;
    const base = Math.max(spr.width, spr.height);
    const sz = (o.kind === 'tree' || o.kind === 'snowtree') ? o.r * 5 : (o.kind === 'cactus' ? o.r * 3.4 : o.r * 3.1);
    const k = sz / base;
    let shake = 0;
    if (o.shake > 0) shake = Math.sin(o.shake * 60) * 4 * o.shake;
    ctx.save();
    ctx.translate(o.x + shake, o.y);
    if (o.kind === 'log') ctx.rotate(o.rot);
    else if (o.kind === 'rock' || o.kind === 'goldrock') ctx.rotate(o.rot * 0.3);
    ctx.drawImage(spr, -spr.width * k / 2, -spr.height * k / 2, spr.width * k, spr.height * k);
    ctx.restore();
    if (o.kind === 'chest' && o.hp < 60) drawBar(o.x, o.y + o.r + 12, 50, o.hp / 60, '#f2c94c');
  }

  function drawBuilding(b) {
    const shake = b.shake > 0 ? Math.sin(b.shake * 50) * 3 : 0;
    const sz = b.r * 2.15;
    ctx.save();
    ctx.translate(b.x + shake, b.y);
    if (b.kind === 'windmill') {
      ctx.drawImage(T.assets.get('windmillBase'), -sz / 2, -sz / 2, sz, sz);
      ctx.rotate(b.bladeRot);
      const bs = sz * 1.5;
      ctx.drawImage(T.assets.get('windmillBlades'), -bs / 2, -bs / 2, bs, bs);
    } else {
      ctx.rotate(b.kind === 'spike' ? b.rot * 0.2 : 0);
      ctx.drawImage(T.assets.get(b.kind), -sz / 2, -sz / 2, sz, sz);
    }
    ctx.restore();
    if (b.hp < b.maxHp) drawBar(b.x, b.y + b.r + 12, 54, b.hp / b.maxHp, '#a8d95a');
  }

  function drawAnimal(a) {
    const spr = T.assets.get('animal', a.species, a.baby, a.sleeping);
    if (!spr) return;
    const lm = D.LEVEL_MULT[a.level].s;
    // baby shrink is already baked into the sprite raster — don't apply it twice
    const k = (a.def.r * 3.2 * lm) / spr.width * (a.species === 'mammoth' ? 1.35 : 1);
    const bob = 1 + Math.sin((a.walk || 0) * 0.09) * 0.035;
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.angle);
    ctx.scale(k * bob, k / bob);
    if (a.hurtFlash > 0) { ctx.filter = 'brightness(1.6)'; }
    ctx.drawImage(spr, -spr.width / 2, -spr.height / 2);
    ctx.filter = 'none';
    ctx.restore();

    // sleeping zzz
    if (a.sleeping) {
      ctx.font = '800 20px "Baloo 2", sans-serif';
      ctx.textAlign = 'center';
      const t = time * 2;
      ctx.lineWidth = 4; ctx.strokeStyle = '#33291e'; ctx.fillStyle = '#fff';
      for (let i = 0; i < 2; i++) {
        const yy = a.y - a.r - 14 - i * 16 - (t % 1) * 8;
        ctx.globalAlpha = 0.9 - i * 0.3;
        ctx.strokeText('z', a.x + 10 + i * 8, yy);
        ctx.fillText('z', a.x + 10 + i * 8, yy);
      }
      ctx.globalAlpha = 1;
    }
    // pet name + level
    if (a.owner) {
      drawName(a.x, a.y - a.r - 16, a.displayName() + ' ⭐' + a.level, a.owner === G.player ? '#ffe27a' : '#fff');
    }
    if (a.hp < a.maxHp) drawBar(a.x, a.y + a.r + 12, Math.max(40, a.r * 1.6), a.hp / a.maxHp, '#a8d95a');
  }

  function drawPlayer(pl) {
    const r = pl.r;
    ctx.save();
    ctx.translate(pl.x, pl.y);

    // wings behind
    if (pl.wingItem) {
      ctx.save();
      ctx.rotate(pl.angle + Math.PI); // wings trail behind aim
      const wspr = T.assets.get('wing', pl.wingItem);
      const flap = 1 + Math.sin(time * 6) * 0.06;
      ctx.drawImage(wspr, -60 * flap, -60 * flap, 120 * flap, 120 * flap);
      ctx.restore();
    }

    ctx.rotate(pl.angle);
    // swing: right hand lunges forward
    const prog = pl.swingT > 0 ? 1 - Math.abs(pl.swingT - 0.13) / 0.13 : 0;
    const handSpr = T.assets.get('hand');
    // body
    const bodySpr = T.assets.get('playerBody', pl.skin);
    if (pl.hurtFlash > 0) ctx.filter = 'brightness(1.6)';
    ctx.drawImage(bodySpr, -48, -48);
    ctx.filter = 'none';
    // hands
    const hd = r + 2;
    const lh = { x: Math.cos(-0.62) * hd, y: Math.sin(-0.62) * hd };
    const rh = { x: Math.cos(0.62) * hd + prog * 24, y: Math.sin(0.62) * hd - prog * 10 };
    ctx.drawImage(handSpr, lh.x - 16, lh.y - 16);
    // held tool in right hand
    const held = pl.heldItem ? pl.heldItem() : pl.tool;
    const toolSpr = ['axe', 'sword', 'goldaxe', 'goldsword', 'slingshot'].includes(held) ? T.assets.get('held', held) : null;
    ctx.drawImage(handSpr, rh.x - 16, rh.y - 16);
    if (toolSpr) {
      ctx.save();
      ctx.translate(rh.x + 10, rh.y + 4);
      ctx.rotate(0.5 + prog * 0.6);
      ctx.drawImage(toolSpr, -30, -30);
      ctx.restore();
    }
    // hat (cosmetic overrides shop hat visually)
    const hatId = pl.cosmetic || pl.hat;
    if (hatId) {
      const hs = T.assets.get('hat', hatId);
      ctx.drawImage(hs, -32, -32);
    }
    ctx.restore();

    // name & bars
    drawName(pl.x, pl.y - r - 22, pl.name, pl === G.player ? '#fff' : '#f2ead9');
    if (pl.hp < pl.maxHp) drawBar(pl.x, pl.y + r + 14, 60, Math.max(0, pl.hp / pl.maxHp), pl === G.player ? '#8fd44a' : '#e05a4a');
    // chat bubble
    if (pl.chatMsg) {
      ctx.font = '700 17px "Baloo 2", sans-serif';
      const tw = ctx.measureText(pl.chatMsg).width + 20;
      const bx = pl.x, by = pl.y - r - 52;
      ctx.fillStyle = 'rgba(247,236,212,0.95)';
      ctx.strokeStyle = '#33291e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(bx - tw / 2, by - 16, tw, 30, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3a2e1f'; ctx.textAlign = 'center';
      ctx.fillText(pl.chatMsg, bx, by + 5);
    }
  }

  function drawName(x, y, txt, color) {
    ctx.font = '800 19px "Baloo 2", "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4.5; ctx.strokeStyle = '#33291e';
    ctx.strokeText(txt, x, y);
    ctx.fillStyle = color; ctx.fillText(txt, x, y);
  }

  function drawBar(x, y, w, ratio, color) {
    ctx.fillStyle = 'rgba(40,30,20,0.8)';
    ctx.strokeStyle = '#33291e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(x - w / 2 - 2, y - 6, w + 4, 12, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = color;
    const ww = Math.max(0, w * U.clamp(ratio, 0, 1));
    if (ww > 1) { ctx.beginPath(); ctx.roundRect(x - w / 2, y - 4, ww, 8, 4); ctx.fill(); }
  }

  // ---------------- loop ----------------
  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  return {
    // state
    get players() { return G.players; },
    get animals() { return G.animals; },
    get buildings() { return G.buildings; },
    get player() { return G.player; },
    get serverName() { return G.serverName; },
    get time() { return time; },
    combatants,
    // lifecycle
    init, exitToMenu, stopGame,
    // actions
    tryMove, playerSwing, placeBuilding, tryTame, nearestTamable,
    petCommand, petMoveOrder, castAllSkills, selectedPet, selectSlot, hotbarItems,
    // fx & hooks
    addText, burst, challengeStat,
    onPlayerDeath, onAnimalDeath, onBuildingDeath,
    screenToWorld, nightFactor,
  };
})();
