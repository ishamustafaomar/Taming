# Taming — a from-scratch fan remake

A single-file-deploy, browser-based survival/taming game inspired by taming.io.
**All code and all art are original** — every sprite (players, animals, trees,
rocks, buildings, icons, badges, hats) is drawn procedurally with the Canvas
API at runtime; no game files, images, or other assets were copied from the
original game. This project is an unofficial fan remake for educational
purposes and is not affiliated with taming.io or its creators.

## Play

Open `index.html` in a browser — no build step, no server, no dependencies.
(Everything also works from `file://`.)

## Deploy

The site is fully static, so it deploys anywhere as-is. For Vercel
(`vercel.json` is already included — no build command, served from the root):

- **Dashboard**: [vercel.com/new](https://vercel.com/new) → Import
  `ishamustafaomar/Taming` → framework preset **Other** → Deploy.
- **CLI**: `npx vercel --prod` from the repo root (log in when prompted).

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fishamustafaomar%2FTaming)

## What's in the game

- **Main menu** — username, pet selection (Tamodex), server picker, daily
  reward, golden-apple counter, shop, cosmetics, challenges, news, help.
- **World** — 10,000×10,000 map with three biome bands (snow / forest /
  desert) separated by rivers and ringed by ocean. Snow and water slow you
  down. Day/night cycle.
- **Gathering** — trees, rocks, bushes, cacti, logs and gold deposits. Gold is
  your score.
- **Ages** — the age bar fills from gathering and combat; each age unlocks
  items: axe → walls → doors/spikes → slingshot → windmill (makes gold over
  time) → swords → golden tools.
- **Taming** — baby animals nap; sneak up and press the paw button (or `F`).
  Each of the 10 species has its own tame chance; slingshot apples raise it.
- **Pets** — up to 3, with commands (defend / attack / stop / follow / move
  via right-click, `Q` casts all skills), levels 1–3 with growth, and
  per-species skills (heal, fire nova, frost, venom, slam, dash).
- **Types** — 14 elemental types with strong/weak matchups; effective hits
  show golden damage numbers.
- **Buildings** — walls, doors (only you and your pets pass), spikes
  (contact damage), windmills (+1 gold / 5 s).
- **Bots** — nine AI players who gather, age up, build, tame, chat, fight and
  populate the leaderboard.
- **Economy** — in-game gold shop (hats & wings with real effects, kept until
  you leave the server) and a golden-apple economy (world chests, daily
  reward, 8 daily challenges) feeding cosmetic chests (Wooden / Stone /
  Golden / Special / event Music chest) with rarities up to Mythic.
- **HUD** — leaderboard, minimap with biome strip, resource counters, age
  bar, health/hunger, kill (skull) counter, chat (`Enter`), death screen.

Progress (name, golden apples, cosmetics, challenge progress, best scores)
is saved in `localStorage`.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrows | Move |
| Mouse | Aim |
| LMB | Hit / gather / place / shoot |
| 1–7 | Select inventory item |
| F | Tame nearby sleeping baby |
| RMB | Send selected pet (SHIFT: all pets) |
| Q | Cast all pet skills |
| Enter | Chat |

## Code layout

```
index.html        page skeleton (menu + HUD + modals)
css/style.css     all UI styling
js/util.js        math & DOM helpers
js/sfx.js         procedural WebAudio sound effects
js/data.js        game data: species, types, items, shops, challenges
js/assets.js      procedural sprite factory (all art, drawn in code)
js/world.js       map generation, biomes, spatial hash grid
js/entities.js    Player / Animal / Building / Projectile classes
js/ai.js          wild-animal behaviour, pet commands, bot players
js/game.js        game loop, input, combat, taming, rendering
js/ui.js          menu, HUD, modals, persistence
js/main.js        bootstrap
```
