// ============ entities.js — players, animals, buildings, projectiles ============
window.T = window.T || {};

(function () {
  const U = T.util, D = T.data;

  // ---------------- Player (human or bot) ----------------
  class Player {
    constructor(opts) {
      opts = opts || {};
      this.id = U.uid();
      this.isPlayer = true;
      this.human = !!opts.human;
      this.name = opts.name || 'unnamed';
      this.skin = opts.skin || '#f2a56a';
      const pos = T.world.randPos(opts.biome || U.pick(['grass', 'grass', 'desert', 'snow']));
      this.x = pos.x; this.y = pos.y;
      this.vx = 0; this.vy = 0;
      this.angle = 0;
      this.r = 30;
      this.maxHp = 100; this.hp = 100;
      this.food = 100;                       // hunger 0-100
      this.res = { food: 20, wood: 20, stone: 20, gold: 0 };
      this.score = 0;                        // total gold earned (leaderboard)
      this.xp = 0; this.age = 0;
      this.slot = 0;                         // hotbar index
      this.tool = 'hand';
      this.swingT = 0;                       // >0 while swinging
      this.swingHitDone = false;
      this.attackCd = 0;
      this.hat = null; this.wingItem = null; // gold-shop gear ids
      this.cosmetic = null;                  // cosmetic hat id (visual)
      this.pets = [];
      this.selectedPet = 0;
      this.kills = 0;
      this.dead = false;
      this.respawnT = 0;
      this.chatMsg = null; this.chatT = 0;
      this.poisonT = 0; this.poisonSrc = null;
      this.hurtFlash = 0;
      this.lastAttacker = null; this.lastAttackerT = 0;
      this.windmills = 0;
      // bot brain
      this.bot = { state: 'idle', t: 0, target: null, node: null, dest: null, chatCd: U.rand(20, 90), buildCd: U.rand(30, 80), aggro: U.rand(0.15, 0.9) };
    }

    heldItem() {
      const key = T.game.hotbarItems(this)[this.slot] || 'tool';
      return key === 'tool' ? this.tool : key;
    }
    itemDef() { return D.ITEMS[this.heldItem()]; }

    hasEffect(e) {
      const hat = D.HATS.find(h => h.id === this.hat);
      const wing = D.WINGS.find(w => w.id === this.wingItem);
      if (hat && hat.effect === e) return true;
      if (wing && wing.effect === e) return true;
      if (hat && hat.effect === 'crown') return true;             // crown: a bit of everything
      if (wing && wing.effect === 'dragon' && (e === 'speed' || e === 'rage')) return true;
      return false;
    }

    speedMult() {
      let m = 1;
      const b = T.world.biomeAt(this.x, this.y);
      if ((b === 'snow' || b === 'river') && !this.hasEffect('warm')) m *= b === 'river' ? 0.55 : 0.8;
      if (this.hasEffect('speed')) m *= 1.1;
      return m;
    }

    addRes(type, n) {
      this.res[type] = (this.res[type] || 0) + n;
      if (type === 'gold') {
        this.score += n;
        if (this.human) T.game.challengeStat('gold', n);
      } else if (this.human) T.game.challengeStat(type, n);
    }

    addXp(n) {
      if (this.age >= D.MAX_AGE) return;
      this.xp += n;
      while (this.age < D.MAX_AGE && this.xp >= D.AGE_XP[this.age + 1]) {
        this.age++;
        // upgrade tool automatically to best unlocked (before the hotbar rebuild reads it)
        const prog = D.TOOL_PROGRESSION;
        for (let i = prog.length - 1; i >= 0; i--) {
          if (D.ITEMS[prog[i]].unlockAge <= this.age) { this.tool = prog[i]; break; }
        }
        if (this.human) {
          T.sfx.play('ageup');
          T.ui.toast('Age ' + this.age + ' — new items unlocked!');
          T.ui.buildHotbar();
          T.game.challengeStat('age', this.age, true);
        }
      }
    }

    damage(amount, src, atkType) {
      if (this.dead) return;
      let dmg = amount;
      if (this.hasEffect('armor')) dmg *= 0.75;
      dmg = Math.max(1, Math.round(dmg));
      this.hp -= dmg;
      this.hurtFlash = 0.25;
      if (src && src.isPlayer) { this.lastAttacker = src; this.lastAttackerT = 8; }
      if (src && src.isAnimal && src.owner) { this.lastAttacker = src.owner; this.lastAttackerT = 8; }
      T.game.addText(this.x, this.y - 40, '-' + dmg, '#e05a4a');
      if (this.human) T.sfx.play('hurt');
      // pets defend their owner
      for (const p of this.pets) {
        if (p.command === 'defend' && src && !src.dead && src !== p) p.target = src;
      }
      if (this.hp <= 0) this.die(src);
    }

    die(src) {
      if (this.dead) return;
      this.dead = true;
      this.respawnT = this.human ? Infinity : U.rand(4, 9);
      if (src && src.isAnimal && src.owner) src = src.owner;
      if (src && src.isPlayer && src !== this) {
        src.kills++;
        const loot = Math.floor(this.res.gold * 0.5);
        if (loot > 0) src.addRes('gold', loot);
        if (src.human) { T.game.challengeStat('kills', 1); T.game.addText(src.x, src.y - 60, '+' + loot + ' gold', '#ffd95e'); }
      }
      // pets released back to the wild
      for (const p of this.pets) { p.owner = null; p.command = null; p.target = null; }
      this.pets = [];
      T.game.onPlayerDeath(this);
    }

    respawn() {
      const pos = T.world.randPos(U.pick(['grass', 'grass', 'desert', 'snow']));
      this.x = pos.x; this.y = pos.y;
      this.hp = this.maxHp; this.food = 100;
      this.res = { food: 20, wood: 20, stone: 20, gold: 0 };
      this.kills = 0;
      this.dead = false;
      this.poisonT = 0;
      this.slot = 0;
      this.bot.state = 'idle'; this.bot.target = null; this.bot.node = null;
    }
  }

  // ---------------- Animal (wild or pet) ----------------
  class Animal {
    constructor(species, opts) {
      opts = opts || {};
      const def = D.ANIMALS[species];
      this.id = U.uid();
      this.isAnimal = true;
      this.species = species;
      this.def = def;
      this.baby = !!opts.baby;
      this.level = opts.level || 1;
      const pos = opts.x != null ? { x: opts.x, y: opts.y } : T.world.randPos(def.biome);
      this.x = pos.x; this.y = pos.y;
      this.angle = U.rand(0, Math.PI * 2);
      this.recalcStats();
      this.hp = this.maxHp;
      this.owner = null;                     // set when tamed
      this.petName = null;
      this.command = null;                   // follow(default)/defend/attack/stop/move
      this.moveTarget = null;
      this.target = null;
      this.attackCd = 0;
      this.skillCd = 0;
      this.dead = false;
      this.sleeping = false;
      this.sleepT = 0;
      this.stateT = U.rand(1, 4);
      this.wanderDest = null;
      this.tameBoost = 0;
      this.killXp = 0;
      this.hurtFlash = 0;
      this.walk = 0;
    }

    recalcStats() {
      const lm = D.LEVEL_MULT[this.level];
      const bm = this.baby ? 0.4 : 1;
      this.maxHp = Math.round(this.def.hp * lm.hp * bm);
      this.dmg = Math.round(this.def.dmg * lm.dmg * bm);
      this.speed = this.def.speed * (this.baby ? 0.9 : 1);
      this.r = this.def.r * lm.s * (this.baby ? 0.62 : 1);
    }

    displayName() {
      if (this.owner) return this.petName || this.def.name;
      return this.def.name;
    }

    gainKillXp(n) {
      if (!this.owner || this.level >= 3) return;
      this.killXp += n;
      if (this.killXp >= D.PET_LEVEL_XP[this.level]) {
        this.level++;
        const ratio = this.hp / this.maxHp;
        this.recalcStats();
        this.hp = Math.round(this.maxHp * ratio);
        if (this.owner.human) {
          T.sfx.play('ageup');
          T.ui.toast(this.displayName() + ' reached level ' + this.level + '!');
          T.ui.refreshPetPanel();
        }
      }
    }

    damage(amount, src, atkType) {
      if (this.dead) return;
      const mult = D.typeMult(atkType || (src && src.isAnimal ? src.def.type : null), this.def.type);
      const dmg = Math.max(1, Math.round(amount * mult));
      this.hp -= dmg;
      this.hurtFlash = 0.25;
      this.sleeping = false;
      const col = mult > 1 ? '#ffd95e' : (mult < 1 ? '#b9b1a2' : '#fff');
      T.game.addText(this.x, this.y - this.r - 14, '-' + dmg, col);
      // aggro / flee
      if (src && !this.owner) {
        if (this.def.flee || this.baby) {
          this.bFlee = src; this.stateT = U.rand(2.5, 4);
        } else {
          this.target = src;
        }
      }
      // pet: fight back, owner pets assist (never against same-owner allies)
      if (this.owner && src && src !== this.owner && !T.ai.isAlly(this, src)) {
        if (this.command !== 'stop') this.target = src;
        for (const p of this.owner.pets) if (p !== this && p.command === 'defend') p.target = src;
      }
      if (this.hp <= 0) this.die(src);
      else if (this.owner && this.owner.human) T.ui.refreshPetHp();
    }

    die(src) {
      if (this.dead) return;
      this.dead = true;
      if (src && src.isAnimal && src.owner) { src.gainKillXp(this.def.xp); src = src.owner; }
      if (src && src.isPlayer) {
        src.addXp(this.def.xp);
        src.addRes('gold', this.def.gold);
        for (const k in this.def.drops) src.addRes(k, this.def.drops[k]);
        if (src.human && !this.owner) T.game.challengeStat('hunts', 1);
        if (src.human) {
          T.game.addText(this.x, this.y, '+' + this.def.gold + ' gold', '#ffd95e');
          T.sfx.play('collect');
        }
      }
      if (this.owner) {
        const i = this.owner.pets.indexOf(this);
        if (i >= 0) {
          this.owner.pets.splice(i, 1);
          // keep the same pet selected when an earlier one dies
          if (this.owner.selectedPet > i) this.owner.selectedPet--;
          this.owner.selectedPet = Math.max(0, Math.min(this.owner.selectedPet, this.owner.pets.length - 1));
        }
        if (this.owner.human) { T.ui.toast(this.displayName() + ' has fallen...'); T.ui.refreshPetPanel(); }
      }
      T.game.onAnimalDeath(this);
    }
  }

  // ---------------- Building ----------------
  class Building {
    constructor(kind, owner, x, y) {
      const def = D.ITEMS[kind];
      this.id = U.uid();
      this.isBuilding = true;
      this.kind = kind;
      this.owner = owner;
      this.x = x; this.y = y;
      this.r = def.br;
      this.hp = def.hp; this.maxHp = def.hp;
      this.dead = false;
      this.rot = U.rand(0, Math.PI * 2);
      this.bladeRot = 0;
      this.gpT = 0;
      this.spikeCd = new Map();              // entity id -> cooldown
      this.shake = 0;
    }
    blocks(ent) {
      if (this.kind === 'door') return !(ent && (ent === this.owner || (ent.isAnimal && ent.owner === this.owner)));
      return true;
    }
    damage(amount, src) {
      if (this.dead) return;
      this.hp -= amount;
      this.shake = 0.2;
      T.game.addText(this.x, this.y - this.r - 8, '-' + Math.round(amount), '#c2b7a3');
      if (this.hp <= 0) {
        this.dead = true;
        if (this.owner) this.owner.windmills = Math.max(0, this.owner.windmills - (this.kind === 'windmill' ? 1 : 0));
        T.game.onBuildingDeath(this);
      }
    }
  }

  // ---------------- Projectile ----------------
  class Projectile {
    constructor(owner, x, y, angle, kind) {
      this.id = U.uid();
      this.owner = owner;
      this.x = x; this.y = y;
      this.kind = kind || 'apple';
      const sp = 640;
      this.vx = Math.cos(angle) * sp; this.vy = Math.sin(angle) * sp;
      this.life = 0.75;
      this.dmg = D.ITEMS.slingshot.dmg;
      this.dead = false;
    }
  }

  // ---------------- FX ----------------
  class FloatText {
    constructor(x, y, txt, color) {
      this.x = x + U.rand(-8, 8); this.y = y;
      this.txt = txt; this.color = color || '#fff';
      this.t = 1.1;
    }
  }
  class Particle {
    constructor(x, y, color) {
      this.x = x; this.y = y;
      const a = U.rand(0, Math.PI * 2), sp = U.rand(30, 130);
      this.vx = Math.cos(a) * sp; this.vy = Math.sin(a) * sp;
      this.r = U.rand(3, 7);
      this.color = color;
      this.t = U.rand(0.3, 0.6);
    }
  }

  T.Player = Player;
  T.Animal = Animal;
  T.Building = Building;
  T.Projectile = Projectile;
  T.FloatText = FloatText;
  T.Particle = Particle;
})();
