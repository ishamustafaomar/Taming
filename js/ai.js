// ============ ai.js — animal behaviour, pet commands, bot players ============
window.T = window.T || {};

T.ai = (function () {
  const U = T.util, D = T.data;

  const PET_SKILLS = {
    heal:  { cd: 14, use: (pet) => { const o = pet.owner; if (!o) return; const amt = 25 + pet.level * 10; o.hp = Math.min(o.maxHp, o.hp + amt); T.game.addText(o.x, o.y - 46, '+' + amt, '#8fd44a'); T.game.burst(o.x, o.y, '#8fd44a', 8); } },
    fire:  { cd: 10, use: (pet) => aoe(pet, 130, pet.dmg * 1.6, '#f2833a') },
    frost: { cd: 10, use: (pet) => aoe(pet, 130, pet.dmg * 1.2, '#8fd8e8', (e) => { e._slowT = 2.5; }) },
    venom: { cd: 12, use: (pet) => aoe(pet, 120, pet.dmg * 0.8, '#9c5ac9', (e) => { if (e.isPlayer || e.isAnimal) { e.poisonT = 3; e.poisonSrc = pet; } }) },
    slam:  { cd: 12, use: (pet) => aoe(pet, 150, pet.dmg * 1.8, '#c2b7a3') },
    dash:  { cd: 8,  use: (pet) => { pet._dashT = 0.35; T.game.burst(pet.x, pet.y, '#fff', 6); } },
  };

  function aoe(pet, radius, dmg, color, extra) {
    T.game.burst(pet.x, pet.y, color, 14);
    T.sfx.play('hit');
    for (const e of T.game.combatants()) {
      if (e === pet || e.dead) continue;
      if (isAlly(pet, e)) continue;
      if (U.dist(pet.x, pet.y, e.x, e.y) < radius + (e.r || 20)) {
        e.damage(dmg, pet, pet.def.type);
        if (extra) extra(e);
      }
    }
  }

  function isAlly(a, b) {
    const ownerOf = (e) => e.isAnimal && e.owner ? e.owner : e;
    return ownerOf(a) === ownerOf(b);
  }

  function castSkill(pet) {
    if (!pet || pet.dead || pet.skillCd > 0) return false;
    const sk = PET_SKILLS[pet.def.skill];
    if (!sk) return false;
    pet.skillCd = sk.cd;
    sk.use(pet);
    return true;
  }

  // -------- shared steering --------
  function moveToward(e, tx, ty, speed, dt) {
    const d = U.dist(e.x, e.y, tx, ty);
    if (d < 2) return true;
    const a = U.angleTo(e.x, e.y, tx, ty);
    e.angle += U.angleDiff(e.angle, a) * Math.min(1, dt * 10);
    let sp = speed;
    const b = T.world.biomeAt(e.x, e.y);
    // players' callers already include the river penalty via speedMult()
    if (b === 'river' && !e.isPlayer) sp *= 0.55;
    if (e._slowT > 0) sp *= 0.6;
    if (e._dashT > 0) sp *= 2.6;
    const nx = e.x + Math.cos(a) * sp * dt;
    const ny = e.y + Math.sin(a) * sp * dt;
    T.game.tryMove(e, nx, ny);
    e.walk = (e.walk || 0) + sp * dt;
    return d < 30;
  }

  // ================= ANIMALS =================
  function updateAnimal(a, dt) {
    if (a.dead) return;
    a.attackCd = Math.max(0, a.attackCd - dt);
    a.skillCd = Math.max(0, a.skillCd - dt);
    if (a._slowT) a._slowT = Math.max(0, a._slowT - dt);
    if (a._dashT) a._dashT = Math.max(0, a._dashT - dt);
    if (a.poisonT > 0) {
      a.poisonT -= dt;
      a._poisonTick = (a._poisonTick || 0) - dt;
      if (a._poisonTick <= 0) { a._poisonTick = 1; a.damage(4, a.poisonSrc, 'poison'); }
    }

    if (a.owner) return updatePet(a, dt);

    // --- wild ---
    if (a.sleeping) {
      a.sleepT -= dt;
      if (a.sleepT <= 0) a.sleeping = false;
      return;
    }
    // flee
    if (a.bFlee && !a.bFlee.dead) {
      a.stateT -= dt;
      const ang = U.angleTo(a.bFlee.x, a.bFlee.y, a.x, a.y);
      moveToward(a, a.x + Math.cos(ang) * 200, a.y + Math.sin(ang) * 200, a.speed * 1.15, dt);
      if (a.stateT <= 0 || U.dist(a.x, a.y, a.bFlee.x, a.bFlee.y) > 700) a.bFlee = null;
      return;
    }
    // fight
    if (a.target && !a.target.dead) {
      const d = U.dist(a.x, a.y, a.target.x, a.target.y);
      if (d > 850) { a.target = null; }
      else if (d > a.r + a.target.r + 12) moveToward(a, a.target.x, a.target.y, a.speed, dt);
      else if (a.attackCd <= 0) {
        a.attackCd = 1.1;
        a.target.damage(a.dmg, a, a.def.type);
      }
      if (a.target) return;
    }
    // aggressive: look for prey nearby
    if (!a.def.passive && !a.baby) {
      a._scanT = (a._scanT || 0) - dt;
      if (a._scanT <= 0) {
        a._scanT = 0.8;
        let best = null, bd = 320;
        for (const p of T.game.players) {
          if (p.dead) continue;
          const d = U.dist(a.x, a.y, p.x, p.y);
          if (d < bd) { bd = d; best = p; }
        }
        if (best) a.target = best;
      }
    }
    // wander / idle / (babies nap)
    a.stateT -= dt;
    if (a.stateT <= 0) {
      if (a.baby && U.chance(0.35)) {
        a.sleeping = true;
        a.sleepT = U.rand(7, 14);
        a.stateT = U.rand(2, 5);
        return;
      }
      if (U.chance(0.55)) {
        const range = 320;
        const home = a.def.biome;
        let dest = null;
        for (let i = 0; i < 6; i++) {
          const dx = a.x + U.rand(-range, range), dy = a.y + U.rand(-range, range);
          if (T.world.biomeAt(dx, dy) === home) { dest = { x: dx, y: dy }; break; }
        }
        a.wanderDest = dest;
      } else a.wanderDest = null;
      a.stateT = U.rand(1.5, 4.5);
    }
    if (a.wanderDest) {
      if (moveToward(a, a.wanderDest.x, a.wanderDest.y, a.speed * 0.5, dt)) a.wanderDest = null;
    }
  }

  // -------- pets --------
  function updatePet(p, dt) {
    const o = p.owner;
    if (!o || o.dead) { p.owner = null; return; }
    const cmd = p.command || 'follow';

    // stop = stand ground, only heal-over-time
    if (cmd === 'stop') return;

    // explicit move order
    if (cmd === 'move' && p.moveTarget) {
      if (moveToward(p, p.moveTarget.x, p.moveTarget.y, p.speed, dt)) { p.command = 'follow'; p.moveTarget = null; }
      return;
    }

    // drop targets that died or became allies (e.g. the owner tamed them mid-chase)
    if (p.target && (p.target.dead || isAlly(p, p.target))) p.target = null;

    // fight current target
    if ((cmd === 'attack' || cmd === 'defend' || cmd === 'follow') && p.target && !p.target.dead) {
      const t = p.target;
      const d = U.dist(p.x, p.y, t.x, t.y);
      if (d > 900 || U.dist(o.x, o.y, p.x, p.y) > 1100) { p.target = null; }
      else if (d > p.r + t.r + 12) { moveToward(p, t.x, t.y, p.speed * 1.1, dt); return; }
      else {
        if (p.attackCd <= 0) {
          p.attackCd = 1.0;
          t.damage(p.dmg, p, p.def.type);
        }
        // auto-cast skill in combat sometimes
        if (p.skillCd <= 0 && U.chance(dt * 0.3)) castSkill(p);
        return;
      }
    }
    // attack command with no target: pick nearest enemy near owner
    if (cmd === 'attack' && (!p.target || p.target.dead)) {
      let best = null, bd = 600;
      for (const e of T.game.combatants()) {
        if (e.dead || isAlly(p, e)) continue;
        const d = U.dist(o.x, o.y, e.x, e.y);
        if (d < bd) { bd = d; best = e; }
      }
      p.target = best;
    }
    // follow formation
    const idx = o.pets.indexOf(p);
    const ang = (idx / Math.max(1, o.pets.length)) * Math.PI * 2 + Math.PI * 0.75;
    const fx = o.x + Math.cos(ang) * 85, fy = o.y + Math.sin(ang) * 85;
    if (U.dist(p.x, p.y, fx, fy) > 40) moveToward(p, fx, fy, p.speed * 1.25, dt);
  }

  // ================= BOTS =================
  function updateBot(b, dt) {
    if (b.dead) return;
    const brain = b.bot;
    brain.t -= dt;
    brain.chatCd -= dt;
    b.attackCd = Math.max(0, b.attackCd - dt);

    // eat when hurt
    if (b.hp < b.maxHp * 0.5 && b.res.food > 0 && U.chance(dt * 2)) {
      b.res.food--;
      b.hp = Math.min(b.maxHp, b.hp + 24);
    }

    // random chat
    if (brain.chatCd <= 0) {
      brain.chatCd = U.rand(45, 160);
      if (U.chance(0.6)) { b.chatMsg = U.pick(D.BOT_CHAT); b.chatT = 4; }
    }

    // threat response
    if (b.lastAttackerT > 0) {
      b.lastAttackerT -= dt;
      const th = b.lastAttacker;
      if (th && !th.dead && U.dist(b.x, b.y, th.x, th.y) < 500) {
        const myPow = b.hp + b.pets.length * 60 + b.age * 15;
        const thPow = th.hp + (th.pets ? th.pets.length * 60 : 0) + (th.age || 1) * 15;
        if (myPow > thPow * (1.3 - brain.aggro * 0.5)) {
          brain.state = 'fight'; brain.target = th;
        } else {
          brain.state = 'flee'; brain.target = th; brain.t = U.rand(2, 4);
        }
      }
    }

    switch (brain.state) {
      case 'flee': {
        const th = brain.target;
        if (!th || th.dead || brain.t <= 0 || U.dist(b.x, b.y, th.x, th.y) > 700) { brain.state = 'idle'; break; }
        const ang = U.angleTo(th.x, th.y, b.x, b.y);
        moveToward(b, b.x + Math.cos(ang) * 300, b.y + Math.sin(ang) * 300, 205 * b.speedMult(), dt);
        break;
      }
      case 'fight': {
        const t = brain.target;
        if (!t || t.dead) { brain.state = 'idle'; break; }
        const d = U.dist(b.x, b.y, t.x, t.y);
        if (d > 800) { brain.state = 'idle'; break; }
        b.angle = U.angleTo(b.x, b.y, t.x, t.y);
        for (const p of b.pets) if (!p.target) p.target = t;
        const def = D.ITEMS[b.tool];
        if (d > def.range + t.r) moveToward(b, t.x, t.y, 205 * b.speedMult(), dt);
        else if (b.attackCd <= 0) { b.attackCd = def.cd; T.game.playerSwing(b); }
        break;
      }
      case 'gather': {
        const n = brain.node;
        if (!n || n._removed) { brain.state = 'idle'; break; }
        const d = U.dist(b.x, b.y, n.x, n.y);
        const def = D.ITEMS[b.tool];
        b.angle = U.angleTo(b.x, b.y, n.x, n.y);
        if (d > def.range + n.r - 10) moveToward(b, n.x, n.y, 205 * b.speedMult(), dt);
        else if (b.attackCd <= 0) {
          b.attackCd = def.cd;
          T.game.playerSwing(b);
          if (U.chance(0.06)) brain.state = 'idle';
        }
        if (brain.t <= 0) brain.state = 'idle';
        break;
      }
      case 'tame': {
        const a = brain.target;
        if (!a || a.dead || !a.sleeping || a.owner) { brain.state = 'idle'; break; }
        const d = U.dist(b.x, b.y, a.x, a.y);
        if (d > 60) moveToward(b, a.x, a.y, 160 * b.speedMult(), dt);
        else { T.game.tryTame(b, a); brain.state = 'idle'; brain.t = 1; }
        break;
      }
      case 'hunt': {
        const a = brain.target;
        if (!a || a.dead || a.owner) { brain.state = 'idle'; break; }
        const d = U.dist(b.x, b.y, a.x, a.y);
        const def = D.ITEMS[b.tool];
        b.angle = U.angleTo(b.x, b.y, a.x, a.y);
        for (const p of b.pets) if (!p.target) p.target = a;
        if (d > def.range + a.r) moveToward(b, a.x, a.y, 205 * b.speedMult(), dt);
        else if (b.attackCd <= 0) { b.attackCd = def.cd; T.game.playerSwing(b); }
        if (b.hp < b.maxHp * 0.3) { brain.state = 'flee'; brain.target = a; brain.t = 3; }
        break;
      }
      default: { // idle: pick a new plan
        if (brain.t > 0) {
          if (brain.dest) moveToward(b, brain.dest.x, brain.dest.y, 150 * b.speedMult(), dt);
          break;
        }
        brain.t = U.rand(4, 10);
        // maybe place a windmill
        brain.buildCd -= 1;
        if (b.age >= 5 && b.windmills < 2 && b.res.wood >= 30 && b.res.stone >= 12 && U.chance(0.3)) {
          if (T.game.placeBuilding(b, 'windmill', b.x + U.rand(-60, 60), b.y + U.rand(-60, 60))) break;
        }
        const roll = Math.random();
        // tame a nearby sleeping baby
        if (roll < 0.12 && b.pets.length < 2) {
          let baby = null;
          for (const a of T.game.animals) {
            if (a.baby && a.sleeping && !a.owner && !a.dead && U.dist(b.x, b.y, a.x, a.y) < 600) { baby = a; break; }
          }
          if (baby) { brain.state = 'tame'; brain.target = baby; break; }
        }
        // hunt an animal
        if (roll < 0.3) {
          let prey = null, bd = 700;
          for (const a of T.game.animals) {
            if (a.dead || a.owner || a.baby) continue;
            if (a.def.hp > b.hp * 1.6) continue;
            const d = U.dist(b.x, b.y, a.x, a.y);
            if (d < bd) { bd = d; prey = a; }
          }
          if (prey) { brain.state = 'hunt'; brain.target = prey; break; }
        }
        // gather what we lack
        const want = b.res.wood < 40 ? 'wood' : b.res.stone < 30 ? 'stone' : (b.res.food < 15 ? 'food' : (U.chance(0.4) ? 'gold' : U.pick(['wood', 'stone', 'food'])));
        let node = null, bd = 900;
        T.world.gridQuery(b.x, b.y, 900, (o) => {
          if (!o.isNode || !o.res) return;
          if (o.res !== want && !(want === 'gold' && o.kind === 'goldrock')) return;
          const d = U.dist(b.x, b.y, o.x, o.y);
          if (d < bd) { bd = d; node = o; }
        });
        if (node) { brain.state = 'gather'; brain.node = node; brain.t = U.rand(6, 14); }
        else {
          const p = T.world.randPos(U.pick(['grass', 'grass', 'desert', 'snow']));
          brain.dest = p; brain.t = U.rand(3, 6);
        }
      }
    }
  }

  return { updateAnimal, updateBot, castSkill, moveToward, isAlly, PET_SKILLS };
})();
