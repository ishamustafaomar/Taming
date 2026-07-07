// ============ ui.js — menu, HUD, modals, persistence ============
window.T = window.T || {};

T.ui = (function () {
  const U = T.util, D = T.data;
  const $ = (id) => document.getElementById(id);

  // ---------------- persistence ----------------
  const SAVE_KEY = 'taming_fan_remake_save';
  let save = {
    name: '', tag: U.randInt(1000000, 9999999), petIdx: 0,
    ga: 180, owned: [], cosmetic: null,
    unlockedPets: null,
    challenges: { date: '', progress: {}, claimed: {} },
    lastDaily: '', bestScores: [], level: 1, levelXp: 0,
    sound: true, serverIdx: 0,
  };
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) Object.assign(save, JSON.parse(raw));
    } catch (e) {}
    if (!save.unlockedPets) save.unlockedPets = D.ANIMAL_KEYS.filter(k => D.ANIMALS[k].unlocked);
    T.sfx.setEnabled(save.sound !== false);
  }
  function store() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }

  function unlockPet(key) {
    if (!save.unlockedPets.includes(key)) {
      save.unlockedPets.push(key);
      store();
      toast(T.data.ANIMALS[key].name + ' unlocked in the Tamodex!');
    }
  }

  function addGA(n) {
    save.ga += n;
    store();
    updateGA();
  }
  function updateGA() { $('gaCount').textContent = save.ga; }

  // ---------------- challenges ----------------
  function todayStr() { return new Date().toDateString(); }
  function ensureChallenges() {
    if (save.challenges.date !== todayStr()) {
      save.challenges = { date: todayStr(), progress: {}, claimed: {} };
      store();
    }
  }
  function challengeStat(stat, n, absolute) {
    ensureChallenges();
    const pr = save.challenges.progress;
    for (const c of D.CHALLENGES) {
      if (c.stat !== stat) continue;
      pr[c.id] = absolute ? Math.max(pr[c.id] || 0, n) : (pr[c.id] || 0) + n;
    }
    store();
  }
  function challengesDone() {
    ensureChallenges();
    let done = 0;
    for (const c of D.CHALLENGES) if ((save.challenges.progress[c.id] || 0) >= c.goal) done++;
    return done;
  }
  function secsToMidnight() {
    const now = new Date();
    const mid = new Date(now); mid.setHours(24, 0, 0, 0);
    return (mid - now) / 1000;
  }

  // ---------------- menu ----------------
  let serverList = [];
  function buildServerList() {
    serverList = [];
    for (const s of D.SERVERS) {
      for (let i = 1; i <= s.n; i++) {
        serverList.push({ name: s.region + ' #' + i, players: U.randInt(8, 42), ping: U.randInt(20, 180) });
      }
    }
  }

  function petKeys() { return save.unlockedPets; }
  function currentPet() {
    const keys = petKeys();
    save.petIdx = ((save.petIdx % keys.length) + keys.length) % keys.length;
    return keys[save.petIdx];
  }

  function refreshPetSelect() {
    const key = currentPet();
    const def = D.ANIMALS[key];
    $('petSelectName').textContent = def.name;
    const icon = $('petSelectIcon'); icon.innerHTML = '';
    icon.appendChild(T.assets.spriteEl('animal', key, true, false));
    const badge = $('petSelectBadge'); badge.innerHTML = '';
    badge.appendChild(T.assets.spriteEl('badge', def.type));
  }

  function refreshProfile() {
    const name = save.name || 'Guest';
    $('profileName').textContent = name + '#' + save.tag;
    $('profileLevel').textContent = save.level;
    $('profileXpFill').style.width = Math.min(100, (save.levelXp % 100)) + '%';
    const av = $('profileAvatar'); av.innerHTML = '';
    av.appendChild(T.assets.spriteEl('playerBody', '#f2a56a'));
  }

  function refreshServerBtn() {
    const sv = serverList[save.serverIdx % serverList.length];
    $('serverName').textContent = sv.name.replace(' ', '');
    $('mmServer').textContent = sv.name;
  }

  function refreshChallengeBtn() {
    $('challengeCount').textContent = challengesDone() + '/' + D.CHALLENGES.length;
    $('challengeTimer').textContent = U.fmtTime(secsToMidnight());
  }

  function paintMenuBg() {
    const c = $('menuBg');
    c.width = window.innerWidth; c.height = window.innerHeight;
    const x = c.getContext('2d');
    // layered ocean blues
    const g = x.createLinearGradient(0, 0, 0, c.height);
    g.addColorStop(0, '#3f7391'); g.addColorStop(1, '#2f5a75');
    x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
    x.globalAlpha = 0.12; x.fillStyle = '#fff';
    const rnd = U.seededRand(42);
    for (let i = 0; i < 12; i++) {
      x.beginPath();
      x.ellipse(rnd() * c.width, rnd() * c.height, 120 + rnd() * 260, 40 + rnd() * 80, rnd() * 3, 0, Math.PI * 2);
      x.fill();
    }
    x.globalAlpha = 1;
    // starfish + tentacle doodles along the bottom
    for (let i = 0; i < 7; i++) {
      const sx = rnd() * c.width, sy = c.height - 20 - rnd() * 90, r = 18 + rnd() * 26;
      x.save(); x.translate(sx, sy); x.rotate(rnd() * 3);
      x.lineWidth = 6; x.strokeStyle = '#33291e';
      x.fillStyle = ['#e8843a', '#e05a4a', '#f2a83a'][i % 3];
      starPath(x, 0, 0, r, r * 0.45, 5); x.fill(); x.stroke();
      x.restore();
    }
    // big friendly tentacle bottom-right
    x.save(); x.translate(c.width - 120, c.height + 30);
    x.lineWidth = 8; x.strokeStyle = '#33291e'; x.fillStyle = '#c9662e';
    x.beginPath();
    x.moveTo(-70, 40); x.quadraticCurveTo(-90, -120, 10, -150); x.quadraticCurveTo(110, -120, 90, 40); x.closePath();
    x.fill(); x.stroke();
    x.fillStyle = '#e8843a';
    for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(-30 + i * 25, -50 - (i % 2) * 34, 12, 0, Math.PI * 2); x.fill(); x.lineWidth = 4; x.stroke(); }
    x.restore();
  }
  function starPath(x, cx, cy, rO, rI, n) {
    x.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 === 0 ? rO : rI;
      const a = -Math.PI / 2 + (i * Math.PI) / n;
      const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
    }
    x.closePath();
  }

  function bindMenu() {
    loadSave();
    buildServerList();
    paintMenuBg();
    window.addEventListener('resize', paintMenuBg);

    $('usernameInput').value = save.name || '';
    $('usernameInput').addEventListener('input', () => { save.name = $('usernameInput').value; store(); refreshProfile(); });

    $('gaIcon').appendChild(T.assets.spriteEl('icon', 'ga'));
    updateGA(); refreshProfile(); refreshPetSelect(); refreshServerBtn(); refreshChallengeBtn();
    setInterval(refreshChallengeBtn, 1000);

    $('petSelectBtn').addEventListener('click', () => { openTamodex(); T.sfx.play('click'); });
    $('playBtn').addEventListener('click', startGame);
    $('usernameInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') startGame(); });

    $('serverBtn').addEventListener('click', openServers);
    $('shopBtn').addEventListener('click', () => openShop('chests'));
    $('gaPlusBtn').addEventListener('click', () => openShop('apples'));
    $('cosmeticsBtn').addEventListener('click', openCosmetics);
    $('challengesBtn').addEventListener('click', openChallenges);
    $('newsBtn').addEventListener('click', openNews);
    $('helpBtn').addEventListener('click', openHelp);
    $('menuSettingsBtn').addEventListener('click', openSettings);
    $('leaderboardBtn').addEventListener('click', openScores);
    $('inviteBtn').addEventListener('click', () => {
      try { navigator.clipboard.writeText(location.href); } catch (e) {}
      toast('Link copied — send it to a friend!');
    });
    $('referralBtn').addEventListener('click', () => toast('Referrals are decorative in the fan remake :)'));
    $('changelogBtn').addEventListener('click', openNews);
    $('partnersLink').addEventListener('click', () => toast(D.PARTNER_NOTE));
    $('policyLink').addEventListener('click', () => toast('No tracking, no accounts — everything stays in your browser.'));
    $('homeBtn').addEventListener('click', () => T.sfx.play('click'));
    $('alsoPlayBox').textContent = 'MORE .IO FUN';
    $('claimBtn').addEventListener('click', claimDaily);
    $('menuSoundBtn').addEventListener('click', () => {
      save.sound = !save.sound; store();
      T.sfx.setEnabled(save.sound);
      $('menuSoundBtn').textContent = save.sound ? '🔊' : '🔇';
      T.sfx.play('click');
    });
    $('menuSoundBtn').textContent = save.sound ? '🔊' : '🔇';
    $('modalClose').addEventListener('click', closeModal);
    $('modalOverlay').addEventListener('click', (e) => { if (e.target === $('modalOverlay')) closeModal(); });

    // death screen
    $('respawnBtn').addEventListener('click', () => {
      T.game.player.respawn();
      $('deathScreen').classList.add('hidden');
      buildHotbar(); refreshPetPanel(); updateHUD();
      T.sfx.play('click');
    });
    $('exitBtn').addEventListener('click', () => {
      $('deathScreen').classList.add('hidden');
      T.game.exitToMenu();
    });

    buildHUDStatic();
  }

  function claimDaily() {
    if (save.lastDaily === todayStr()) { toast('Already claimed today — come back tomorrow!'); T.sfx.play('deny'); return; }
    save.lastDaily = todayStr();
    const amt = 100;
    addGA(amt);
    save.levelXp += 20; if (save.levelXp >= 100) { save.levelXp -= 100; save.level++; }
    store(); refreshProfile();
    toast('+' + amt + ' golden apples!');
    T.sfx.play('chest');
  }

  function startGame() {
    const name = ($('usernameInput').value || '').trim() || 'unnamed';
    save.name = name; store();
    T.sfx.play('click');
    const sv = serverList[save.serverIdx % serverList.length];
    T.game.init({ name, pet: currentPet(), server: sv.name, cosmetic: save.cosmetic });
  }

  function enterGame() {
    $('menu').classList.add('hidden');
    $('gameCanvas').classList.remove('hidden');
    $('hud').classList.remove('hidden');
    $('deathScreen').classList.add('hidden');
    // always start with the chat closed, whatever state the last session ended in
    $('chatWrap').classList.add('hidden');
    $('chatInput').value = '';
    $('chatInput').blur();
    lastLbSig = '';
    $('mmServer').textContent = T.game.serverName;
    buildHotbar(); refreshPetPanel(); updateHUD(); updateLeaderboard();
  }
  function exitGame() {
    $('menu').classList.remove('hidden');
    $('gameCanvas').classList.add('hidden');
    $('hud').classList.add('hidden');
    refreshChallengeBtn(); updateGA(); refreshProfile();
    // record score
    const p = T.game.player;
    if (p) {
      save.bestScores.push({ score: p.score, date: todayStr() });
      save.bestScores.sort((a, b) => b.score - a.score);
      save.bestScores = save.bestScores.slice(0, 10);
      store();
    }
  }

  // ---------------- HUD ----------------
  const CMD_LIST = [
    { id: 'defend', icon: 'defend', tip: 'Defend' },
    { id: 'attack', icon: 'attack', tip: 'Attack' },
    { id: 'stop', icon: 'stop', tip: 'Stop' },
    { id: 'follow', icon: 'move', tip: 'Follow' },
    { id: 'skill', icon: 'skill', tip: 'Skill (Q)' },
  ];

  function buildHUDStatic() {
    // command bar
    const bar = $('cmdBar'); bar.innerHTML = '';
    for (const c of CMD_LIST) {
      const b = U.el('button', 'cmd-btn', bar);
      b.title = c.tip; b.dataset.cmd = c.id;
      b.appendChild(T.assets.spriteEl('icon', c.icon));
      b.addEventListener('click', () => { T.game.petCommand(c.id); markCmd(); });
    }
    // top right icons
    const ib = $('iconBar'); ib.innerHTML = '';
    const mkBtn = (label, canvasIcon, fn) => {
      const b = U.el('button', 'hud-icon-btn', ib);
      if (canvasIcon) b.appendChild(T.assets.spriteEl('icon', canvasIcon));
      else b.textContent = label;
      b.addEventListener('click', fn);
      return b;
    };
    mkBtn('🏪', null, () => openGoldShop());
    mkBtn('🏆', null, () => openChallenges());
    mkBtn(null, 'paw', () => openTamodex());
    mkBtn('⚙️', null, () => openSettings());
    const sb = mkBtn(save.sound ? '🔊' : '🔇', null, () => {
      save.sound = !save.sound; store(); T.sfx.setEnabled(save.sound);
      sb.textContent = save.sound ? '🔊' : '🔇';
    });
    mkBtn('⛶', null, () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen().catch(() => {});
    });
    // skull
    $('skullIcon').innerHTML = '';
    $('skullIcon').appendChild(T.assets.spriteEl('icon', 'skull'));
    // resources
    const rp = $('resPanel'); rp.innerHTML = '';
    const resDefs = [['food', 'apple'], ['stone', 'stone'], ['wood', 'wood'], ['gold', 'goldres']];
    for (const [key, icon] of resDefs) {
      const row = U.el('div', 'res-row' + (key === 'gold' ? ' gold-row' : ''), rp);
      row.appendChild(T.assets.spriteEl('icon', icon));
      const span = U.el('span', '', row);
      span.id = 'res-' + key;
      span.textContent = '0';
    }
    // biome strip on minimap
    const bb = $('mmBiomeBar'); bb.innerHTML = '';
    for (const col of ['#d6cec2', '#6fa14f', '#d9b064']) {
      const d = U.el('div', '', bb); d.style.background = col;
    }
    // paw button
    $('pawBtn').innerHTML = '';
    $('pawBtn').appendChild(T.assets.spriteEl('icon', 'paw'));
    $('pawBtn').addEventListener('click', () => {
      const a = T.game.nearestTamable();
      if (a) T.game.tryTame(T.game.player, a);
    });
    // minimap buttons
    $('mmLeaveBtn').addEventListener('click', () => T.game.exitToMenu());
    $('mmAlertBtn').addEventListener('click', () => toast('All quiet on the server.'));
    $('mmMapBtn').addEventListener('click', () => toast('You are the orange dot!'));
    // chat
    $('chatInput').addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') {
        const v = $('chatInput').value.trim();
        if (v) { T.game.player.chatMsg = v; T.game.player.chatT = 4; }
        toggleChat();
      }
      if (e.key === 'Escape') toggleChat();
    });
  }

  function toggleChat() {
    const w = $('chatWrap');
    if (w.classList.contains('hidden')) {
      w.classList.remove('hidden');
      $('chatInput').value = '';
      $('chatInput').focus();
    } else {
      w.classList.add('hidden');
      $('chatInput').blur();
    }
  }

  function markCmd() {
    const pet = T.game.selectedPet();
    for (const b of document.querySelectorAll('.cmd-btn')) {
      b.classList.toggle('active', !!pet && b.dataset.cmd === pet.command);
    }
  }

  function buildHotbar() {
    const p = T.game.player;
    if (!p) return;
    const hb = $('hotbar'); hb.innerHTML = '';
    const items = T.game.hotbarItems(p);
    items.forEach((key, i) => {
      const realKey = key === 'tool' ? p.tool : key;
      const def = D.ITEMS[realKey];
      const slot = U.el('div', 'slot', hb);
      slot.dataset.idx = i;
      const iconKey = def.icon;
      slot.appendChild(T.assets.spriteEl('icon', iconKey));
      if (def.unlockAge > p.age) slot.classList.add('locked');
      if (def.cost) {
        const c = U.el('div', 'slot-cost', slot);
        c.textContent = Object.entries(def.cost).map(([k, v]) => v).join('/');
      }
      slot.addEventListener('click', () => T.game.selectSlot(i));
      slot.title = def.name;
    });
    updateHotbarSel();
  }
  function updateHotbarSel() {
    const p = T.game.player;
    for (const s of document.querySelectorAll('#hotbar .slot')) {
      s.classList.toggle('selected', +s.dataset.idx === p.slot);
    }
  }

  function refreshPetPanel() {
    const p = T.game.player;
    if (!p) return;
    const panel = $('petPanel'); panel.innerHTML = '';
    p.pets.forEach((pet, i) => {
      const card = U.el('div', 'pet-card' + (i === p.selectedPet ? ' selected' : ''), panel);
      const portrait = U.el('div', 'pet-portrait', card);
      portrait.appendChild(T.assets.spriteEl('animal', pet.species, pet.baby, false));
      const hp = U.el('div', 'pet-hp', card);
      const f = U.el('div', '', hp);
      f.style.width = Math.max(0, (pet.hp / pet.maxHp) * 100) + '%';
      const lvl = U.el('div', 'pet-lvl', card);
      lvl.textContent = 'Lv' + pet.level;
      card.addEventListener('click', () => { p.selectedPet = i; refreshPetPanel(); markCmd(); });
      card.addEventListener('dblclick', () => {
        const name = prompt('Name your ' + pet.def.name + ':', pet.petName || pet.def.name);
        if (name) { pet.petName = name.slice(0, 14); refreshPetPanel(); }
      });
    });
    $('cmdBar').classList.toggle('no-pets', p.pets.length === 0);
    markCmd();
  }

  function updateHUD() {
    const p = T.game.player;
    if (!p) return;
    for (const k of ['food', 'wood', 'stone', 'gold']) {
      const el = $('res-' + k);
      if (el) el.textContent = U.fmt(k === 'gold' ? p.res.gold : p.res[k]);
    }
    $('hpFill').style.width = Math.max(0, (p.hp / p.maxHp) * 100) + '%';
    $('foodFill').style.width = Math.max(0, p.food) + '%';
    $('ageLabel').textContent = 'Age ' + p.age;
    const cur = D.AGE_XP[p.age], next = D.AGE_XP[Math.min(D.MAX_AGE, p.age + 1)];
    const ratio = p.age >= D.MAX_AGE ? 1 : (p.xp - cur) / (next - cur);
    $('ageFill').style.width = U.clamp(ratio * 100, 0, 100) + '%';
    $('skullCount').textContent = p.kills;
  }

  function showPaw() { $('pawBtn').classList.remove('hidden'); }
  function hidePaw() { $('pawBtn').classList.add('hidden'); }

  let lbT = 0, hudT = 0;
  function tick(dt) {
    lbT -= dt; hudT -= dt;
    if (hudT <= 0) { hudT = 0.25; updateHUD(); refreshPetHp(); }
    if (lbT <= 0) { lbT = 0.6; updateLeaderboard(); drawMinimap(); }
  }
  function refreshPetHp() {
    const p = T.game.player;
    if (!p) return;
    const cards = document.querySelectorAll('#petPanel .pet-card');
    if (cards.length !== p.pets.length) { refreshPetPanel(); return; }
    p.pets.forEach((pet, i) => {
      const bar = cards[i].querySelector('.pet-hp div');
      if (bar) bar.style.width = Math.max(0, (pet.hp / pet.maxHp) * 100) + '%';
    });
  }

  let lastLbSig = '';
  function updateLeaderboard() {
    const lb = $('leaderboard');
    const players = T.game.players.slice().sort((a, b) => b.score - a.score);
    const me = T.game.player;
    // skip the DOM rebuild when the standings haven't changed
    const sig = players.slice(0, 10)
      .map(p => p.name + '|' + p.score + '|' + (p.pets.length ? p.pets[0].def.type : 'normal'))
      .join(';') + '#' + players.indexOf(me);
    if (sig === lastLbSig) return;
    lastLbSig = sig;
    lb.innerHTML = '';
    players.slice(0, 10).forEach((p, i) => {
      const row = U.el('div', 'lb-row' + (p === me ? ' me' : ''), lb);
      const badge = U.el('span', 'lb-badge', row);
      const petType = p.pets.length ? p.pets[0].def.type : 'normal';
      badge.appendChild(T.assets.spriteEl('badge', petType));
      const name = U.el('span', '', row);
      name.textContent = (i + 1) + '. ' + p.name;
      const sc = U.el('span', 'lb-score', row);
      sc.textContent = U.fmt(p.score);
    });
    if (players.indexOf(me) >= 10) {
      const row = U.el('div', 'lb-row me', lb);
      row.textContent = (players.indexOf(me) + 1) + '. ' + me.name + '  ' + U.fmt(me.score);
    }
  }

  function drawMinimap() {
    const c = $('minimap');
    const x = c.getContext('2d');
    const W = T.world.W, H = T.world.H, B = T.world.BANDS, S = T.world.SHORE;
    const k = c.width / W;
    x.fillStyle = T.world.BIOME_COLORS.ocean; x.fillRect(0, 0, c.width, c.height);
    const bands = [
      [S, B.snowEnd, T.world.BIOME_COLORS.snow],
      [B.river1[0], B.river1[1], T.world.BIOME_COLORS.river],
      [B.river1[1], B.grassEnd, T.world.BIOME_COLORS.grass],
      [B.river2[0], B.river2[1], T.world.BIOME_COLORS.river],
      [B.river2[1], H - S, T.world.BIOME_COLORS.desert],
    ];
    for (const [y0, y1, col] of bands) {
      x.fillStyle = col;
      x.fillRect(S * k, y0 * k, (W - 2 * S) * k, (y1 - y0) * k);
    }
    const p = T.game.player;
    if (p) {
      // pets
      x.fillStyle = '#fff';
      for (const pet of p.pets) { x.beginPath(); x.arc(pet.x * k, pet.y * k, 2, 0, Math.PI * 2); x.fill(); }
      // me
      x.fillStyle = '#ff8a3a';
      x.strokeStyle = '#33291e'; x.lineWidth = 1.5;
      x.beginPath(); x.arc(p.x * k, p.y * k, 4, 0, Math.PI * 2); x.fill(); x.stroke();
    }
  }

  function showDeath(p) {
    $('deathScreen').classList.remove('hidden');
    $('deathStats').innerHTML =
      'You reached <b>Age ' + p.age + '</b> with <b>' + U.fmt(p.score) + '</b> gold.<br>' +
      'Skulls collected: <b>' + p.kills + '</b>';
  }

  function toast(msg) {
    const t = U.el('div', 'toast', $('toasts') || document.body);
    t.textContent = msg;
    setTimeout(() => t.remove(), 3200);
  }

  // ---------------- modals ----------------
  function openModal(title) {
    $('modalOverlay').classList.remove('hidden');
    $('modalTitle').textContent = title;
    const body = $('modalBody');
    body.innerHTML = '';
    return body;
  }
  function closeModal() { $('modalOverlay').classList.add('hidden'); T.sfx.play('click'); }

  // ---- shop (menu: golden-apple chests) ----
  function openShop(tab) {
    const body = openModal('SHOP');
    const tabs = U.el('div', 'shop-tabs', body);
    const content = U.el('div', '', body);
    const TABS = [
      { id: 'chests', label: '🧰 CHESTS' },
      { id: 'event', label: '🎵 EVENT' },
      { id: 'apples', label: '🍎 GOLDEN APPLES' },
      { id: 'vip', label: '👑 VIP' },
    ];
    let active = tab || 'chests';
    const draw = () => {
      content.innerHTML = '';
      tabs.innerHTML = '';
      for (const t of TABS) {
        const b = U.el('button', 'shop-tab' + (t.id === active ? ' active' : ''), tabs);
        b.textContent = t.label;
        b.addEventListener('click', () => { active = t.id; draw(); T.sfx.play('click'); });
      }
      if (active === 'chests') drawChests(content, D.CHESTS.filter(ch => !ch.event));
      else if (active === 'event') {
        drawChests(content, D.CHESTS.filter(ch => ch.event));
        const note = U.el('div', 'event-note', content);
        const end = secsToMidnight() + 15 * 86400;
        note.innerHTML = 'Once unlocked, cosmetics stay that way.<br>This offer will end in <b>' + Math.floor(end / 86400) + ' days ' + Math.floor((end % 86400) / 3600) + ' hours</b>';
      }
      else if (active === 'apples') {
        const div = U.el('div', 'help-body', content);
        div.innerHTML = '<h3>Golden Apples</h3>Golden apples are the premium currency. In this fan remake there is nothing to buy with real money — earn them from chests in the world, the daily reward, and challenges. 🍏';
        const b = U.el('button', 'buy-btn', div);
        b.textContent = 'Claim daily reward';
        b.addEventListener('click', claimDaily);
      }
      else {
        const div = U.el('div', 'help-body', content);
        div.innerHTML = '<h3>VIP</h3>In the original game VIP is a paid subscription with exclusive perks. Here, everyone is a VIP. Enjoy! 👑';
      }
    };
    draw();
  }

  function drawChests(root, chests) {
    const grid = U.el('div', 'chest-grid', root);
    for (const ch of chests) {
      const card = U.el('div', 'chest-card', grid);
      card.style.background = ch.bg;
      U.el('small', '', card).textContent = ch.desc;
      U.el('b', '', card).textContent = ch.name;
      const art = U.el('div', 'chest-art', card);
      art.appendChild(T.assets.spriteEl('chestart', ch.id));
      const buy = U.el('button', 'buy-btn', card);
      buy.appendChild(T.assets.spriteEl('icon', 'ga'));
      const t = U.el('span', '', buy); t.textContent = ch.price;
      buy.disabled = save.ga < ch.price;
      buy.addEventListener('click', () => {
        if (save.ga < ch.price) { T.sfx.play('deny'); return; }
        save.ga -= ch.price;
        const got = rollChest(ch);
        store(); updateGA();
        T.sfx.play('chest');
        openChestResult(got, ch);
      });
    }
  }

  function rollChest(ch) {
    const maxIdx = D.RARITIES.indexOf(ch.maxRarity);
    let pool = D.COSMETICS.filter(c => D.RARITIES.indexOf(c.rarity) <= maxIdx);
    if (ch.pool === 'music') pool = pool.filter(c => c.music);
    if (ch.unique) {
      const unowned = pool.filter(c => !save.owned.includes(c.id));
      if (unowned.length) pool = unowned;
    }
    const basePool = pool;
    const got = [];
    for (let i = 0; i < ch.rolls; i++) {
      if (ch.unique && pool.length === 0) pool = basePool; // all distinct options exhausted
      // rarity-weighted roll
      const weights = pool.map(c => [8, 4, 2.2, 1.2, 0.6][D.RARITIES.indexOf(c.rarity)]);
      let sum = weights.reduce((a, b) => a + b, 0), r = Math.random() * sum, item = pool[0];
      for (let j = 0; j < pool.length; j++) { r -= weights[j]; if (r <= 0) { item = pool[j]; break; } }
      got.push(item);
      if (!save.owned.includes(item.id)) save.owned.push(item.id);
      if (ch.unique) pool = pool.filter(c => c.id !== item.id); // no repeats within one opening
    }
    return got;
  }

  function openChestResult(got, ch) {
    const body = openModal(ch.name);
    const grid = U.el('div', 'cos-grid', body);
    for (const c of got) {
      const card = U.el('div', 'cos-card', grid);
      card.appendChild(T.assets.spriteEl('hat', c.id));
      U.el('div', '', card).textContent = c.name;
      const r = U.el('span', 'cos-rarity r-' + c.rarity, card);
      r.textContent = c.rarity.toUpperCase();
    }
    const note = U.el('div', 'event-note', body);
    note.textContent = 'Added to your cosmetics!';
  }

  // ---- cosmetics ----
  function openCosmetics() {
    const body = openModal('COSMETICS');
    const grid = U.el('div', 'cos-grid', body);
    const none = U.el('div', 'cos-card' + (save.cosmetic === null ? ' equipped' : ''), grid);
    none.textContent = 'No hat';
    none.style.display = 'flex'; none.style.alignItems = 'center'; none.style.justifyContent = 'center'; none.style.minHeight = '110px';
    none.addEventListener('click', () => { save.cosmetic = null; store(); if (T.game.player) T.game.player.cosmetic = null; openCosmetics(); });
    for (const c of D.COSMETICS) {
      const owned = save.owned.includes(c.id);
      const card = U.el('div', 'cos-card' + (owned ? '' : ' locked') + (save.cosmetic === c.id ? ' equipped' : ''), grid);
      card.appendChild(T.assets.spriteEl('hat', c.id));
      U.el('div', '', card).textContent = c.name;
      const r = U.el('span', 'cos-rarity r-' + c.rarity, card);
      r.textContent = c.rarity.toUpperCase();
      if (owned) card.addEventListener('click', () => {
        save.cosmetic = c.id; store();
        if (T.game.player) T.game.player.cosmetic = c.id;
        T.sfx.play('buy');
        openCosmetics();
      });
    }
  }

  // ---- gold shop (in-game hats & wings) ----
  function openGoldShop() {
    const body = openModal('SHOP');
    const p = T.game.player;
    const info = U.el('div', 'event-note', body);
    info.textContent = 'Bought with gold. Kept until you leave the server.';
    const mkSection = (title, list, slotKey) => {
      const h = U.el('h3', '', body); h.textContent = title; h.style.color = '#ffe27a'; h.style.margin = '10px 0 6px';
      const grid = U.el('div', 'gshop-grid', body);
      for (const item of list) {
        const card = U.el('div', 'gshop-card', grid);
        card.appendChild(T.assets.spriteEl(slotKey === 'hat' ? 'hat' : 'wing', item.id));
        U.el('div', '', card).textContent = item.name;
        U.el('small', '', card).textContent = item.desc;
        const equipped = p && p[slotKey === 'hat' ? 'hat' : 'wingItem'] === item.id;
        const owned = p && (p._owned = p._owned || {})[item.id];
        const b = U.el('button', 'buy-btn', card);
        if (equipped) { b.textContent = 'Unequip'; }
        else if (owned) { b.textContent = 'Equip'; }
        else {
          b.appendChild(T.assets.spriteEl('icon', 'goldres'));
          const t = U.el('span', '', b); t.textContent = item.price;
          b.disabled = !p || p.res.gold < item.price;
        }
        b.addEventListener('click', () => {
          if (!p) return;
          const field = slotKey === 'hat' ? 'hat' : 'wingItem';
          if (equipped) { p[field] = null; }
          else if (owned) { p[field] = item.id; }
          else {
            if (p.res.gold < item.price) { T.sfx.play('deny'); return; }
            p.res.gold -= item.price;
            p._owned[item.id] = true;
            p[field] = item.id;
            T.sfx.play('buy');
          }
          updateHUD();
          openGoldShop();
        });
      }
    };
    mkSection('Hats', D.HATS, 'hat');
    mkSection('Wings', D.WINGS, 'wing');
  }

  // ---- challenges ----
  function openChallenges() {
    ensureChallenges();
    const body = openModal('CHALLENGES');
    const timer = U.el('div', 'event-note', body);
    timer.textContent = 'Resets in ' + U.fmtTime(secsToMidnight());
    for (const c of D.CHALLENGES) {
      const row = U.el('div', 'challenge-row', body);
      const info = U.el('div', 'ch-info', row);
      const prog = Math.min(c.goal, save.challenges.progress[c.id] || 0);
      info.innerHTML = '<b>' + c.name + '</b> — ' + c.desc + ' (' + Math.floor(prog) + '/' + c.goal + ')';
      const bar = U.el('div', 'ch-bar', info);
      const f = U.el('div', '', bar);
      f.style.width = (prog / c.goal * 100) + '%';
      const done = prog >= c.goal;
      const claimed = save.challenges.claimed[c.id];
      if (claimed) {
        U.el('span', 'done', row).textContent = '✓ claimed';
      } else if (done) {
        const b = U.el('button', 'buy-btn', row);
        b.textContent = 'Claim +' + c.reward;
        b.addEventListener('click', () => {
          save.challenges.claimed[c.id] = true;
          addGA(c.reward);
          T.sfx.play('chest');
          openChallenges();
          refreshChallengeBtn();
        });
      } else {
        const span = U.el('span', '', row);
        span.appendChild(T.assets.spriteEl('icon', 'ga')).style.width = '22px';
        span.append(' ' + c.reward);
      }
    }
  }

  // ---- tamodex ----
  function openTamodex() {
    const body = openModal('TAMODEX');
    const note = U.el('div', 'event-note', body);
    note.textContent = 'Choose the pet that spawns with you. Grayed-out pets must be tamed in the wild!';
    const grid = U.el('div', 'dex-grid', body);
    for (const key of D.ANIMAL_KEYS) {
      const def = D.ANIMALS[key];
      const unlocked = save.unlockedPets.includes(key);
      const card = U.el('div', 'dex-card' + (unlocked ? '' : ' locked') + (currentPet() === key ? ' selected' : ''), grid);
      const portrait = U.el('div', 'dex-portrait', card);
      portrait.appendChild(T.assets.spriteEl('animal', key, false, false));
      const nm = U.el('div', '', card);
      nm.textContent = def.name + ' ';
      const badge = U.el('span', 'dex-badge', nm);
      badge.appendChild(T.assets.spriteEl('badge', def.type));
      const st = U.el('div', 'dex-stats', card);
      st.innerHTML = '❤ ' + def.hp + ' &nbsp; ⚔ ' + def.dmg + '<br>Tame chance: ' + Math.round(def.tame * 100) + '%';
      if (unlocked) {
        card.addEventListener('click', () => {
          save.petIdx = save.unlockedPets.indexOf(key);
          store(); refreshPetSelect();
          T.sfx.play('click');
          openTamodex();
        });
      }
    }
  }

  // ---- servers ----
  function openServers() {
    const body = openModal('SERVERS');
    serverList.forEach((sv, i) => {
      const row = U.el('div', 'server-row' + (i === save.serverIdx ? ' current' : ''), body);
      row.innerHTML = '<b>' + sv.name + '</b> <span style="opacity:.7">' + sv.ping + 'ms</span>';
      const pl = U.el('span', 'sv-players', row);
      pl.textContent = sv.players + ' players';
      row.addEventListener('click', () => {
        save.serverIdx = i; store();
        refreshServerBtn(); closeModal(); T.sfx.play('click');
      });
    });
  }

  // ---- news / help / settings / scores ----
  function openNews() {
    const body = openModal('DAILY NEWS');
    for (const n of D.NEWS) {
      const item = U.el('div', 'news-item', body);
      item.innerHTML = '<b>' + n.title + '</b>' + n.body;
    }
  }

  function openHelp() {
    const body = openModal('HOW TO PLAY');
    const d = U.el('div', 'help-body', body);
    d.innerHTML =
      '<h3>Gathering</h3>Move with <span class="kbd">WASD</span>, aim with the mouse and hit things with <span class="kbd">LMB</span>. ' +
      'Trees give wood, rocks give stone, bushes and cacti give food, shiny rocks give gold. Your resource counters live at the bottom right. ' +
      'Gold is also your score — collect as much as you can!' +
      '<h3>Inventory & ages</h3>Your inventory sits at the bottom of the screen — press <span class="kbd">1</span>–<span class="kbd">7</span> or click an item to select it. ' +
      'The age bar above it fills as you gather and fight; each age unlocks new items like walls, doors, spikes, a slingshot and windmills (they make gold over time!).' +
      '<h3>Taming</h3>Baby animals sometimes nap. Sneak up to a sleeping baby and press the <b>paw button</b> (or <span class="kbd">F</span>) to try taming it. ' +
      'Every species has its own tame chance — a slingshot apple snack improves your odds. Tamed pets fight for you, level up to 3, and grow bigger and stronger!' +
      '<h3>Pet commands</h3>Use the buttons in the top-left corner: Defend, Attack, Stop, Follow and Skill. ' +
      '<span class="kbd">RMB</span> sends the selected pet somewhere, hold <span class="kbd">SHIFT</span> to move them all, and <span class="kbd">Q</span> casts every pet skill at once.' +
      '<h3>Types</h3>Every animal has a magical type — fire beats plant, water beats fire, and so on. Strong hits show golden numbers, weak ones gray.' +
      '<h3>Shop & golden apples</h3>The in-game shop (top-right) sells hats and wings for gold — gear lasts until you leave the server. ' +
      'Golden apples are the menu currency: crack open golden chests in the world, claim the daily reward, and finish challenges to earn them. Spend them on cosmetic chests in the menu shop!';
    const strip = U.el('div', 'icon-strip', d);
    for (const ic of ['hand', 'apple', 'wall', 'door', 'spike', 'windmill', 'slingshot']) strip.appendChild(T.assets.spriteEl('icon', ic));
  }

  function openSettings() {
    const body = openModal('SETTINGS');
    const mkToggle = (label, val, fn) => {
      const row = U.el('div', 'settings-row', body);
      U.el('span', '', row).textContent = label;
      const b = U.el('button', 'toggle-btn' + (val ? ' on' : ''), row);
      b.addEventListener('click', () => { const nv = !b.classList.contains('on'); b.classList.toggle('on', nv); fn(nv); });
    };
    mkToggle('Sound', save.sound, (v) => { save.sound = v; store(); T.sfx.setEnabled(v); });
    const keys = U.el('div', 'help-body', body);
    keys.innerHTML = '<h3>Controls</h3>' +
      '<span class="kbd">WASD</span> move &nbsp; <span class="kbd">LMB</span> hit / place &nbsp; <span class="kbd">RMB</span> move pet &nbsp; ' +
      '<span class="kbd">SHIFT+RMB</span> move all pets &nbsp; <span class="kbd">Q</span> pet skills &nbsp; <span class="kbd">F</span> tame &nbsp; ' +
      '<span class="kbd">1–7</span> inventory &nbsp; <span class="kbd">Enter</span> chat';
    const reset = U.el('button', 'buy-btn', body);
    reset.textContent = 'Reset save data';
    reset.style.marginTop = '12px';
    reset.addEventListener('click', () => {
      if (confirm('Delete all local progress?')) { localStorage.removeItem(SAVE_KEY); location.reload(); }
    });
  }

  function openScores() {
    const body = openModal('LEADERBOARD');
    const d = U.el('div', 'help-body', body);
    if (!save.bestScores.length) { d.innerHTML = '<h3>Your best scores</h3>No games played yet — press Play!'; return; }
    d.innerHTML = '<h3>Your best scores</h3>';
    save.bestScores.forEach((s, i) => {
      const row = U.el('div', 'news-item', body);
      row.innerHTML = '<b>#' + (i + 1) + ' — ' + U.fmt(s.score) + ' gold</b>' + s.date;
    });
  }

  return {
    bindMenu, enterGame, exitGame,
    buildHotbar, updateHotbarSel, refreshPetPanel, refreshPetHp, updateHUD, updateLeaderboard,
    showPaw, hidePaw, toast, tick, toggleChat, showDeath,
    challengeStat, addGA, unlockPet,
    openShop, openCosmetics, openChallenges, openTamodex, openHelp, openSettings,
  };
})();
