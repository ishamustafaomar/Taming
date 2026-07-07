// ============ data.js — game data (all original stats/content) ============
window.T = window.T || {};

T.data = (function () {

  // ---- elemental types & effectiveness ----
  const TYPES = {
    normal:   { color: '#b9b1a2', symbol: 'star' },
    rock:     { color: '#9c8f7c', symbol: 'rock' },
    water:    { color: '#4fa8e8', symbol: 'drop' },
    electric: { color: '#f2d13d', symbol: 'bolt' },
    plant:    { color: '#7db32e', symbol: 'leaf' },
    poison:   { color: '#9c5ac9', symbol: 'skullx' },
    insect:   { color: '#b0c93a', symbol: 'bug' },
    combat:   { color: '#d9663a', symbol: 'fist' },
    fire:     { color: '#f2833a', symbol: 'flame' },
    ice:      { color: '#8fd8e8', symbol: 'snow' },
    spectrum: { color: '#c9b8e8', symbol: 'ghost' },
    dragon:   { color: '#5a6ac9', symbol: 'dragon' },
    fairy:    { color: '#f2a8d0', symbol: 'wing' },
    ancient:  { color: '#8a6f4a', symbol: 'fossil' },
  };

  // attacker type -> list of defender types it is strong against
  const STRONG = {
    fire:     ['plant', 'ice', 'insect'],
    water:    ['fire', 'rock'],
    plant:    ['water', 'rock'],
    ice:      ['plant', 'dragon'],
    poison:   ['plant', 'fairy'],
    rock:     ['fire', 'insect'],
    electric: ['water', 'fairy'],
    insect:   ['plant', 'poison'],
    combat:   ['normal', 'rock', 'ice'],
    dragon:   ['dragon', 'spectrum'],
    fairy:    ['combat', 'dragon'],
    spectrum: ['spectrum', 'poison'],
    ancient:  ['normal', 'electric'],
    normal:   [],
  };

  function typeMult(atk, def) {
    if (!atk || !def) return 1;
    let m = 1;
    if (STRONG[atk] && STRONG[atk].indexOf(def) >= 0) m *= 1.4;
    if (STRONG[def] && STRONG[def].indexOf(atk) >= 0) m *= 0.7;
    return m;
  }

  // ---- animal species ----
  // hp/dmg are level-1 adult values; babies use 40%. tame = base tame chance.
  const ANIMALS = {
    rabbit:   { name: 'Rabbit',   type: 'plant',   biome: 'grass',  hp: 70,  dmg: 6,  speed: 165, r: 22, passive: true,  flee: true,  tame: 0.50, xp: 10,  gold: 12,  drops: { food: 5 },  skill: 'heal',  unlocked: true },
    wolf:     { name: 'Wolf',     type: 'fire',    biome: 'grass',  hp: 150, dmg: 15, speed: 175, r: 26, passive: false, flee: false, tame: 0.28, xp: 22,  gold: 25,  drops: { food: 9 },  skill: 'fire',  unlocked: true },
    bear:     { name: 'Bear',     type: 'water',   biome: 'grass',  hp: 300, dmg: 24, speed: 140, r: 34, passive: false, flee: false, tame: 0.15, xp: 45,  gold: 55,  drops: { food: 16 }, skill: 'slam',  unlocked: false },
    bee:      { name: 'Bee',      type: 'insect',  biome: 'grass',  hp: 45,  dmg: 9,  speed: 195, r: 17, passive: false, flee: false, tame: 0.35, xp: 12,  gold: 14,  drops: { food: 4 },  skill: 'dash',  unlocked: false },
    camel:    { name: 'Camel',    type: 'normal',  biome: 'desert', hp: 220, dmg: 11, speed: 145, r: 32, passive: true,  flee: true,  tame: 0.30, xp: 28,  gold: 32,  drops: { food: 13 }, skill: 'heal',  unlocked: false },
    scorpion: { name: 'Scorpion', type: 'poison',  biome: 'desert', hp: 170, dmg: 19, speed: 155, r: 27, passive: false, flee: false, tame: 0.20, xp: 32,  gold: 40,  drops: { food: 7 },  skill: 'venom', unlocked: true },
    snake:    { name: 'Snake',    type: 'poison',  biome: 'desert', hp: 95,  dmg: 13, speed: 180, r: 22, passive: false, flee: false, tame: 0.30, xp: 16,  gold: 20,  drops: { food: 5 },  skill: 'venom', unlocked: false },
    penguin:  { name: 'Penguin',  type: 'ice',     biome: 'snow',   hp: 90,  dmg: 8,  speed: 160, r: 22, passive: true,  flee: true,  tame: 0.45, xp: 14,  gold: 16,  drops: { food: 7 },  skill: 'frost', unlocked: true },
    fox:      { name: 'Arctic Fox', type: 'ice',   biome: 'snow',   hp: 140, dmg: 14, speed: 185, r: 25, passive: false, flee: false, tame: 0.25, xp: 24,  gold: 28,  drops: { food: 9 },  skill: 'frost', unlocked: false },
    mammoth:  { name: 'Mammoth',  type: 'ancient', biome: 'snow',   hp: 650, dmg: 32, speed: 110, r: 44, passive: false, flee: false, tame: 0.06, xp: 130, gold: 150, drops: { food: 35 }, skill: 'slam',  unlocked: false },
  };
  const ANIMAL_KEYS = Object.keys(ANIMALS);

  // pet level scaling: hp/dmg multiplier and size multiplier per level (1-3)
  const LEVEL_MULT = [null, { s: 1, hp: 1, dmg: 1 }, { s: 1.18, hp: 1.5, dmg: 1.35 }, { s: 1.38, hp: 2.1, dmg: 1.8 }];
  const PET_LEVEL_XP = [0, 60, 200]; // kills-xp needed to reach lvl2, lvl3

  // ---- ages & items ----
  const AGE_XP = [0, 60, 160, 320, 550, 900, 1400, 2100, 3000, 4200];
  const MAX_AGE = AGE_XP.length - 1;

  // hotbar items; unlockAge gates availability
  const ITEMS = {
    hand:      { name: 'Hand',          icon: 'hand',      unlockAge: 0, kind: 'tool',   dmg: 11, gather: 1, range: 60,  cd: 0.42 },
    apple:     { name: 'Apple',         icon: 'apple',     unlockAge: 0, kind: 'food',   heal: 24, cost: { food: 1 } },
    axe:       { name: 'Axe',           icon: 'axe',       unlockAge: 1, kind: 'tool',   dmg: 16, gather: 2, range: 66,  cd: 0.45 },
    wall:      { name: 'Wooden Wall',   icon: 'wall',      unlockAge: 2, kind: 'build',  cost: { wood: 12 },            hp: 300, br: 33 },
    door:      { name: 'Wooden Door',   icon: 'door',      unlockAge: 3, kind: 'build',  cost: { wood: 14 },            hp: 260, br: 33 },
    spike:     { name: 'Wooden Spike',  icon: 'spike',     unlockAge: 3, kind: 'build',  cost: { wood: 10, stone: 6 },  hp: 260, br: 34, dmg: 9 },
    slingshot: { name: 'Slingshot',     icon: 'slingshot', unlockAge: 4, kind: 'ranged', dmg: 9, range: 460, cd: 0.6, cost: { food: 1 } },
    windmill:  { name: 'Windmill',      icon: 'windmill',  unlockAge: 5, kind: 'build',  cost: { wood: 30, stone: 12 }, hp: 380, br: 36, gp: 1 },
    // NOTE: tool stats must be monotonic — addXp auto-replaces the tool with the
    // highest unlocked entry of TOOL_PROGRESSION, so each step must beat the last.
    sword:     { name: 'Sword',         icon: 'sword',     unlockAge: 6, kind: 'tool',   dmg: 30, gather: 2, range: 74, cd: 0.48 },
    goldaxe:   { name: 'Golden Axe',    icon: 'goldaxe',   unlockAge: 7, kind: 'tool',   dmg: 32, gather: 3, range: 74, cd: 0.42 },
    goldsword: { name: 'Golden Sword',  icon: 'goldsword', unlockAge: 8, kind: 'tool',   dmg: 42, gather: 3, range: 76, cd: 0.46 },
  };
  // slot order in the hotbar; tools replace each other (best tool shown first slot)
  const HOTBAR = ['tool', 'apple', 'wall', 'door', 'spike', 'windmill', 'slingshot'];
  const TOOL_PROGRESSION = ['hand', 'axe', 'sword', 'goldaxe', 'goldsword'];

  // ---- gold shop (in-game, bought with gold) ----
  const HATS = [
    { id: 'straw',   name: 'Straw Hat',    price: 200,  desc: '+25% gather speed vibes: +1 bonus resource sometimes', effect: 'gather' },
    { id: 'chef',    name: 'Chef Hat',     price: 400,  desc: 'Apples heal twice as much', effect: 'chef' },
    { id: 'miner',   name: 'Miner Helmet', price: 600,  desc: '+1 stone & gold per hit', effect: 'miner' },
    { id: 'winter',  name: 'Winter Cap',   price: 800,  desc: 'No slowdown in snow or water', effect: 'warm' },
    { id: 'knight',  name: 'Knight Helm',  price: 1500, desc: 'Take 25% less damage', effect: 'armor' },
    { id: 'bull',    name: 'Bull Helmet',  price: 2200, desc: 'Deal 20% more damage', effect: 'rage' },
    { id: 'tamer',   name: 'Tamer Cap',    price: 2600, desc: '+15% taming chance', effect: 'tamer' },
    { id: 'crown',   name: 'Royal Crown',  price: 5000, desc: '+10% to everything. Fancy.', effect: 'crown' },
  ];
  const WINGS = [
    { id: 'feather', name: 'Feather Wings', price: 1000, desc: 'Move 10% faster', effect: 'speed' },
    { id: 'bat',     name: 'Bat Wings',     price: 3000, desc: 'Heal 15% of damage you deal', effect: 'leech' },
    { id: 'fairyw',  name: 'Fairy Wings',   price: 4500, desc: 'Slowly regenerate health', effect: 'regen' },
    { id: 'dragonw', name: 'Dragon Wings',  price: 8000, desc: 'Deal 15% more damage & move faster', effect: 'dragon' },
  ];

  // ---- cosmetics (golden apple chests) ----
  const RARITIES = ['common', 'rare', 'epic', 'legendary', 'mythic'];
  const COSMETICS = [
    { id: 'leafhat',  name: 'Leaf Cap',      rarity: 'common' },
    { id: 'flower',   name: 'Flower Crown',  rarity: 'common' },
    { id: 'bandana',  name: 'Bandana',       rarity: 'common' },
    { id: 'acorn',    name: 'Acorn Beanie',  rarity: 'common' },
    { id: 'party',    name: 'Party Hat',     rarity: 'rare' },
    { id: 'tophat',   name: 'Top Hat',       rarity: 'rare' },
    { id: 'pirate',   name: 'Pirate Hat',    rarity: 'rare' },
    { id: 'ninja',    name: 'Ninja Band',    rarity: 'rare' },
    { id: 'viking',   name: 'Viking Helm',   rarity: 'epic' },
    { id: 'wizard',   name: 'Wizard Hat',    rarity: 'epic' },
    { id: 'cowboy',   name: 'Cowboy Hat',    rarity: 'epic' },
    { id: 'halo',     name: 'Halo',          rarity: 'legendary' },
    { id: 'dragonh',  name: 'Dragon Hood',   rarity: 'legendary' },
    { id: 'phones',   name: 'Headphones',    rarity: 'legendary', music: true },
    { id: 'notecap',  name: 'Note Cap',      rarity: 'mythic',    music: true },
    { id: 'rainbow',  name: 'Rainbow Crest', rarity: 'mythic' },
  ];
  const CHESTS = [
    { id: 'wooden',  name: 'WOODEN CHEST',  price: 300,  rolls: 1, maxRarity: 'epic',      bg: 'linear-gradient(120deg,#a8743a,#c9925a)', desc: '1 cosmetic up to Epic rarity' },
    { id: 'stone',   name: 'STONE CHEST',   price: 500,  rolls: 2, maxRarity: 'legendary', bg: 'linear-gradient(120deg,#8a8268,#aaa284)', desc: '2 cosmetics up to Legendary rarity' },
    { id: 'golden',  name: 'GOLDEN CHEST',  price: 750,  rolls: 3, maxRarity: 'mythic',    bg: 'linear-gradient(120deg,#c9a13a,#e8c84f)', desc: '3 cosmetics up to Mythic rarity' },
    { id: 'special', name: 'SPECIAL CHEST', price: 1500, rolls: 3, maxRarity: 'mythic',    bg: 'linear-gradient(120deg,#c94a6a,#e8843a)', desc: '3 unique cosmetics up to Mythic rarity', unique: true },
    { id: 'music',   name: 'MUSIC CHEST',   price: 900,  rolls: 3, maxRarity: 'mythic',    bg: 'linear-gradient(120deg,#6a4ac9,#9a6ae8)', desc: '3x Music cosmetics — up to Mythic rarity', pool: 'music', event: true },
  ];

  // ---- challenges (daily) ----
  const CHALLENGES = [
    { id: 'wood',   name: 'Lumberjack',   desc: 'Collect 100 wood',        goal: 100, stat: 'wood',    reward: 25 },
    { id: 'stone',  name: 'Miner',        desc: 'Collect 100 stone',       goal: 100, stat: 'stone',   reward: 25 },
    { id: 'food',   name: 'Forager',      desc: 'Collect 60 food',         goal: 60,  stat: 'food',    reward: 25 },
    { id: 'gold',   name: 'Rich!',        desc: 'Earn 500 gold',           goal: 500, stat: 'gold',    reward: 40 },
    { id: 'tame',   name: 'Best Friend',  desc: 'Tame a pet',              goal: 1,   stat: 'tames',   reward: 50 },
    { id: 'hunt',   name: 'Hunter',       desc: 'Defeat 5 animals',        goal: 5,   stat: 'hunts',   reward: 30 },
    { id: 'pvp',    name: 'Warrior',      desc: 'Defeat another player',   goal: 1,   stat: 'kills',   reward: 60 },
    { id: 'age',    name: 'Grown Up',     desc: 'Reach age 5',             goal: 5,   stat: 'age',     reward: 40 },
  ];

  // ---- misc content ----
  const SERVERS = [
    { region: 'Atlanta',   n: 3 }, { region: 'Paris', n: 3 },
    { region: 'Singapore', n: 2 }, { region: 'Frankfurt', n: 2 },
  ];

  const BOT_NAMES = [
    'acornthief', 'GAPPLE HUNTER', 'sleepyfox', 'rockmuncher', 'berryboi', 'wollv',
    'dune drifter', 'penguin gang', 'xX_tamer_Xx', 'grumpybear', 'zap', 'mooshroom',
    'cactus jack', 'snowdrift', 'appleseed', 'the wall guy', 'bumble', 'howler',
    'tundra king', 'mirage', 'pebble', 'fernlord', 'stingtail', 'frostpaw',
  ];

  const BOT_CHAT = [
    'hi', 'anyone wanna team?', 'nice pet', 'run!!', 'where is gold??', 'trade food for wood?',
    'this bear is huge', 'almost age 5', 'lol', 'gg', 'my windmill T_T', 'taming this wolf, wish me luck',
    'brb', 'who took my chest', 'so close...', 'help me fight this mammoth', 'ez', 'oops',
  ];

  const NEWS = [
    { title: 'Fan remake!', body: 'This is an original, from-scratch fan remake. All code and art are hand-built — no game files were copied. Not affiliated with the original game.' },
    { title: 'Music event', body: 'The Music Chest is in the shop for a limited time. Groovy cosmetics up to Mythic rarity!' },
    { title: 'New biome balance', body: 'Mammoths hit harder but drop more food. Scorpions are slightly less angry. Slightly.' },
    { title: 'Taming tips', body: 'Sneak up on sleeping babies and press the paw button. A slingshot apple to the head somehow helps.' },
  ];

  const PARTNER_NOTE = 'Fan remake — original code & assets, not affiliated with the original taming.io or its creators.';

  return {
    TYPES, STRONG, typeMult,
    ANIMALS, ANIMAL_KEYS, LEVEL_MULT, PET_LEVEL_XP,
    AGE_XP, MAX_AGE, ITEMS, HOTBAR, TOOL_PROGRESSION,
    HATS, WINGS, RARITIES, COSMETICS, CHESTS, CHALLENGES,
    SERVERS, BOT_NAMES, BOT_CHAT, NEWS, PARTNER_NOTE,
  };
})();
