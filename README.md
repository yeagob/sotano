# THE ROOTS

<p align="center">
  <img src="public/the-roots-cover.jpg" alt="THE ROOTS: three voxel dungeon doorways frame a turquoise relic on a stone altar" width="100%">
</p>

**A first-person voxel roguelite about going deeper: break the structures that hold you, meet the patterns and the creatures down below, and grow.**

Think of it as *Minecraft* and *The Binding of Isaac* had a child: a world made of cubes you can break, carry and build with, and runs where every item changes how you play.

<p align="center">
  <a href="https://theroots.localplayer.dev"><b>▶ PLAY IN YOUR BROWSER</b></a><br>
  <a href="https://theroots.localplayer.dev">https://theroots.localplayer.dev</a><br>
  <a href="CHANGELOG.md">What changed in each version</a> · <a href="docs/art/BRANDING.md">Press and key art</a><br>
  <sub>No install. Desktop browser with a keyboard and mouse, a gamepad, or a phone in landscape.</sub>
</p>

<p align="center">
  <a href="https://buymeacoffee.com/yeagob"><img src="https://img.shields.io/badge/Buy%20me%20a%20coffee-yeagob-FFDD00?logo=buymeacoffee&logoColor=black" alt="Buy me a coffee"></a>
</p>

---

## What it is

You go down into the layers of your own mind. The roots are the first floor, a peaceful place with every door open and a book on every wall. Below them, nine circles are waiting, each darker, older and more complex than the one above, until the frozen bottom, and then silence. Above the roots a giant tree rises into the sky, and its branches reach towards a sky full of stars.

Every wall is something you built to stay safe, and it now keeps you small. Every enemy is a **projection**: a pattern that blocks you from going after what you want, given a body of the same cubes as the walls. Every creature is something that stayed alive in you anyway. Every item is a **practice**: something people have used to grow, and picking it up changes not only what you can do, but **who you are**.

The game is about intention. What you aim your will at changes the world around you.

---

## Screenshots

<p align="center">
  <img src="docs/art/img/readme/landing.png" alt="The game menu and cover art" width="100%">
</p>
<p align="center">
  <img src="docs/art/img/readme/circle.png" alt="A room of the depths, with a locked door and the minimap" width="49%">
  <img src="docs/art/img/readme/inventory.png" alt="The practices window with the practices held and their synergies" width="49%">
</p>

---

## The core ideas

### Intentions and blocks

Your shot is an **intention**. While you hold your focus it flies straight; let it go without follow-through and it drops. Intentions break blocks, and blocks are structures: a belief, a habit, an avoidance. Some break with one look, some take sustained effort, and the deepest ones are the oldest.

What you break becomes material. You can carry two blocks at a time, one in each hand, and kick, throw or place them again, so every wall you dismantle is a wall you can build something new with.

Intentions are **good** or **bad** (**F** to switch, or a half turn of the phone, 180 degrees). **Good intentions heal** and turn projections into allies, and they heal creatures. **Bad intentions break and destroy**: they wound everything they touch, your allies and the creatures included, and they are the only ones that break the hardest blocks.

### Projections, not monsters

Enemies are the patterns that stop you, in bodies of the room's own matter. They are always patterns, never people or diagnoses, and each one behaves like the pattern it stands for, so the mechanic teaches the metaphor without a word of text:

- **Doubt** walks at you, stops to reconsider, and reaches for you before its touch can hurt. Slow and persistent; easy to outpace if you keep moving.
- **The Inner Critic** keeps its distance and lobs judgements in arcs. Dangerous when you stand still.
- **Panic** rushes you, swells, and **bursts**, breaking the blocks around it. Destructive, and it also opens paths.

Rooms work like *The Binding of Isaac*: the doors stand open while a room holds no projections. When you enter one that does, they seal, and the projections rise from the room's own matter, each one announced first. They open again on their own when the room is clear. A bomb destroys a door for good.

### Creatures and presences

Not everything down here is hostile. **Creatures** are the living things of the depths: curious, playful, resting, caring. Some are harmed by bad intentions and healed by good ones, and they vanish into the blocks when a room seals. **Presences** are the wise beings who speak with you: short, kind lines, sometimes a question, never a cure. The bestiary of both is in the [design documents](docs/design/README.md) (creatures in [built/creatures](docs/design/built/creatures/README.md), presences in [built/presences](docs/design/built/presences/README.md)).

### Practices and states of being

Practices are named after **techniques and concepts** people use to grow: Kaizen, Exposure, Box Breathing, Deep Focus, Habit Stacking, and public-domain works such as Marcus Aurelius' *Meditations*, Seneca's *Letters* and Lao Tzu's *Tao Te Ching*. Modern books and courses are credited as inspiration in each item's description, never used as a name. Practices aren't magic cures, and therapies aren't jokes.

Practices sit on five paths: **Miracles**, **Body**, **Mind**, **Emotion** and **Will**. Hold three of the same path and you reach a **state of being** (Embodied, Lucid, Open-hearted or Resolute; Miracles has none yet): a bigger change you can see and feel.

### Elements

Water to wade or drown in, lava to keep away from, fire that eats crates. Water on lava makes obsidian. Each projection reacts to elements in its own way: Panic calms in water and goes off in fire.

### A love letter to games

The project is full of small winks at the games its makers grew up with: a phrase that echoes a famous line, a mechanic that feels like an old friend. Winks, never copies: no names, assets, music or trademarks from other games. Every wink has to mean something in the story too.

---

## Controls

Three complete schemes; the game follows whichever device you used last (details: [docs/architecture/input/](docs/architecture/input/README.md)).

| Action | Keyboard and mouse | Gamepad | Touch (landscape) |
|---|---|---|---|
| Look | Mouse (click to capture it; **Esc** releases it and pauses) | Right stick | Drag on the right |
| Move | **WASD** | Left stick | Left thumb (floating stick) |
| Jump (hold to swim up) | **Space** | **A** | The arrow |
| Cast intentions | **Left click** (hold) | **RT** (hold) | The bead of light (hold; drag to aim) |
| Switch between good and bad intentions: good ones heal and turn projections into allies; bad ones break and destroy, and harm your allies too | **F** | **LB** | A half turn of the phone (180 degrees), like a steering wheel |
| Pick up a block or a part | Walk over it with room in your hand | same | same |
| Kick a block or a bomb | Walk into it (blocks: with your hand full) | same | same |
| Place the active block or part (throws it if there's nowhere to place it; with Lend a Hand, throws the grappling hook when not placing) | **Right click** | **LT** | The block with an arrow; the hook on the use button |
| Throw the active block or part | **Q** | **B** | The flying block |
| Choose the active block or part (the next place, throw or drink uses it; nothing is moved or used) | **Mouse wheel**, or **1–9** to pick a slot | **D-pad ← →** to step; **A** in the inventory | Tap a slot of your hand (or an item in the inventory) |
| Drop a bomb | **E** | **RB** | The bomb |
| Launch a bomb as a missile (with the practice Dr. Launcher) | A quick **double click** | A quick double **RT** | A quick double tap on the bead of light |
| Dash 4.5 blocks that way (with the practice Irimi) | A double tap of a movement key | A double flick of the left stick | The body button while you move, or a swipe on the left side |
| Run 45% faster (with the practice Fartlek) | Hold Shift | Click L3 (toggles) or push the stick to its edge | Push the left stick to its edge |
| Crouch: fit through 1-block gaps, never fall off edges (with the practice Child's Pose) | Hold C | Click R3 (toggles) | The body button (toggles; standing still if you also hold Irimi) |
| Take this floor's photo for the Roots' wall (with the Instant Camera; once per floor, 24 at most) | **P**, then **left click** | **RB** on the pause card, then **RT** | Take this floor's photo on the menu, then the bead of light |
| Open a door | Doors open by themselves when there are no projections; locked ones open with a key; a bomb destroys any door | same | same |
| Offer a carried piece to a Presence | **Enter** accepts; **Esc** declines | **A** accepts; **B** declines | Tap **Give** or **Keep** |
| Practices and stats | **Tab** (or **I**): the practices tab of the menu | **Y** (d-pad moves, **B** closes) | The tab button (top), then Practices |
| Menu and pause | **Esc**: the menu tab (controls, language, graphics, new run) | **Menu** | The tab button (top), the Menu tab |
| Recipe Book (with the Book of Secrets: every recipe, and what each presence takes) | **J** (J or **Esc** closes) | **D-pad Down** (**B** closes) | The tab button (top), the Recipes tab |
| Star map (the floor you are on, or the crown) | **M** (M or **Esc** closes) | **View** (View or **B** closes) | The tab button (top), the Star map tab |
| Field of view (on the menu) | Focus the slider and use **← →**, drag it, or click − and + | D-pad **← →** on the slider | Drag the bar, or tap − and + |
| Brightness (on the menu, Graphics) | Focus the bar and use **← →**, drag it, or click − and + | D-pad **← →** on the bar | Drag the bar, or tap − and + |
| Practice light, intention light, torch light and light on objects (on the menu, Graphics) | Focus the switch and press **Enter** | **A** on the switch | Tap the switch |
| New run | Hold **R** for 2 seconds | **View** (paused or dead) | New run on the pause menu, then confirm |
| Download the book (at 100% completion) | **H** (paused or dead) | **X** (paused or dead) | Options → Run journal → Download the book, or the death screen |

The Sanctuary, the meditation app a Boundary opens, has its own keys: arrows or the d-pad to choose, Enter or A to confirm (and to pause a sitting), N or RB for the next part, M or X for sound, C or Y for calm visuals, Esc or B to go back or leave. On a phone everything is a button.

Language: English or Spanish, picked from your browser. Switch it on the menu (it's remembered) or with `?lang=es` in the URL.

---

## Quickstart

### Play it

Open **[theroots.localplayer.dev](https://theroots.localplayer.dev)** and click the screen. That's it.

Every run gets a fresh seed, shown as `ABCD EFGH` on the pause, inventory and death screens. Share a run by adding `?seed=ABCD-EFGH` to the URL: it replays exactly.

### Run it locally

Requires **Node 20+**.

```bash
git clone https://github.com/yeagob/sotano.git
cd sotano
npm install
npm run dev
```

Then open **http://localhost:5174**.

| Script | What it does |
|---|---|
| `npm run dev` | Start the dev server with hot reload |
| `npm test` | Unit tests (Vitest), including a 378-combination synergy matrix |
| `npm run typecheck` | TypeScript, no emit |
| `npm run build` | Typecheck and production build into `dist/` |
| `npm run preview` | Serve the production build locally |

### Debug console

**F3** toggles the debug readout. **`?gallery`** opens the art review page. In the browser console, the `S` object gives you tools:

```js
S.give('taoteching')    // gain a practice
S.god()                 // invulnerable
S.bombs(5); S.keys(2)   // counters
S.floor()               // drop to the next floor
S.enemies()             // live projections
S.seed()                // this run's seed code
S.restart('ABCD-EFGH')  // replay a seed
```

The full list is in [docs/architecture/OVERVIEW.md](docs/architecture/OVERVIEW.md#debug-console). For testing, `?sandbox` opens a creative room and `npm run sandbox` runs scripted scenarios headless ([docs/architecture/SANDBOX.md](docs/architecture/SANDBOX.md)).

---

## What's in the game today

- **A stacked dungeon of ten floors.** The roots (floor 0) are a friend with every door open and a fixed plan: three doors from the start, a treasure room that teaches the practices, a way down, and a ring of rooms with the book on their walls, which comes back to the treasure room. Its pages turn as you walk the ring, the rooms change once you have read past the first page, and the Roots grow richer as you unlock achievements. You can skip it. Then nine circles, each built from hand-made room templates and laid out Isaac-style: start, normal rooms, treasure, boss and sometimes a locked vault. Rooms can spread into the empty space around them (long galleries, stepped wells, caverns) while the map keeps one cell per room, under vaults of many shapes, and every floor is built from its own materials. Beating a boss reveals its practice and cracks a hole in the floor. The way down asks a toll (a heart, a key, a bomb, a block from your hand; from the sixth floor practices, more on every floor), and you choose what to give in a window: then you fall into the next one. A minimap fills in as you go.
- **Forty projections** that seal the room and fight you, from Doubt and the Inner Critic to Panic and What-if, each with its own attack and its own reaction to the elements.
- **The giant tree above.** Built in stories, each a hall of its own joined by spiral stairs, loaded only as you come near.
- **Creatures** of the depths that never seal a room and never die: a good intention heals them, a bad one sends them into the blocks.
- **Survival** with Isaac-style hearts drawn in quarters, six kinds of heart (red, blue, stone, blood, star and the rare berserker), invulnerability frames after each hit and a death screen when the intention fades.
- **Elements.** Water to wade or drown in, lava to keep away from, fire that eats crates. Water on lava makes obsidian. Each projection reacts to elements in its own way: Panic calms in water and goes off in fire.
- **Practices and synergies.** Forty-six practices from quality 1 to 4, among them electric ones, area effects, shapes of intention and heart containers, with a clear effect line on every pickup. Synergies such as **Somatic Release**, **Compound Effect** and **Flooding**, plus the four states of being.
- **Unique runs.** Layouts, room moods, rewards and projections all come from the seed.

The full catalogue is in [the practices](docs/design/built/practices/README.md). The thirteen floors, as built and as designed, are in [the levels](docs/design/built/levels/README.md).

---

## Open source and collaboration

THE ROOTS is an **open-source project** and it is **open to collaboration**. Anyone who loves video games and wants to help is welcome: code, art, sound, level design, writing, translations, testing or ideas. The goal is for the game to grow with its community and to become a good game that people enjoy and that helps them.

- **Find the work:** the [roadmap](#roadmap) and the [design documents](docs/README.md) say what is built, what is designed and what is open.
- **Open an issue or a pull request** on the [repository](https://github.com/yeagob/sotano). Read the [Contributing](#contributing) section first.
- **Support the project:** if you enjoy it and want to keep it going, you can [buy me a coffee](https://buymeacoffee.com/yeagob).

---

## Roadmap

| Milestone | Goal |
|---|---|
| **M0: Toy** ✔ | One breakable room: cast, break, pick up, kick, place, throw |
| **M1: One floor** ✔ | Generated floors from templates, doors and keys, treasure, boss and vault rooms, items, synergies, minimap |
| **M1.5: Combat and depth** ✔ | Stacked floors descended by falling, projections with navigation, health, bombs, inventory, quality-4 practices |
| **E: Elements** | Chests, fire and burning barrels, water, lava, mud and sand, furnaces, electricity ([plan](docs/architecture/ELEMENTS.md)) |
| **M2: Synergies** | Projectile behaviours, weapon types, more projections, bosses made of breakable voxels |
| **M4: The tree** | The upper floors of the giant tree, special blocks and practices that carry you through them, saved runs |
| **M5: Secrets** | Hidden pockets, side biomes, seed-dependent recipes, creatures and presences, meta-progression |

---

## Documentation

The full index is [docs/README.md](docs/README.md). By block:

**Design: the game and what it means**
- [Design document](docs/design/README.md): the design as a folder tree in two branches: [built](docs/design/built/README.md) (what exists and can be checked in the code) and [not-built](docs/design/not-built/README.md) (decided or proposed). Each part of the game is a folder with its own README.
- [Story and metaphor](docs/design/built/story/README.md): premise, mechanics as metaphor, states of being, enemies as projections, naming rules.
- [Projections](docs/design/built/projections/README.md): the patterns that block intention, built; their design cards are in [not-built/projections](docs/design/not-built/projections/README.md). Bosses, creatures and presences are in their own folders of both branches.
- [Levels](docs/design/built/levels/README.md): the thirteen floors, rooms with height and element rooms *(built)*; the Roots' book and layouts are in [built/levels/roots](docs/design/built/levels/roots/README.md); the rest is in [not-built/levels](docs/design/not-built/levels/README.md).
- [Progression](docs/design/built/progression/README.md): the Roots' page, the 40 achievements, the mastery level and the save record *(built)*; the other achievements are pending in [not-built/levels/roots](docs/design/not-built/levels/roots/PENDING.md).
- [Elements](docs/design/built/elements/README.md): fire, water and lava *(built)*; mud, electricity, furnaces, chests *(planned, in [not-built/elements](docs/design/not-built/elements/README.md))*.
- [Stations, props and zones](docs/design/not-built/stations/README.md): kitchen, forge, laboratory, garden and how they help you climb *(ideas)*.

**Architecture: how the code works**
- [Overview](docs/architecture/OVERVIEW.md): module map, frame order, core systems, debug console, tests.
- [Items](docs/architecture/ITEMS.md): the item model, the stat and event contract, synergies, safety layers.
- [Rooms and floors](docs/architecture/ROOMS.md): floor plans, room templates, doors and keys.
- [Entities](docs/architecture/ENTITIES.md): stacked floors, health, pickups, bombs, enemies and navigation.
- [Actors and factions](docs/architecture/ACTORS.md): the player and projections as actors, one damage pipeline.
- [Seeds and randomness](docs/architecture/RNG.md): seed codes, structure and runtime randomness, weighted tables.
- [Localization](docs/architecture/LOCALIZATION.md): English and Spanish, catalogs, live language switching.
- [Elements](docs/architecture/ELEMENTS.md): the element layer, reactions, rendering and the plan for containers.
- [Sandbox and lab](docs/architecture/SANDBOX.md): a creative room for testing, and deterministic scripted runs with text reports.

**Lore: references and cosmology**
- [Source library](docs/lore/SOURCES.md): every book, tradition, technique, therapy and game the work draws on.
- [Concept glossary](docs/lore/CONCEPTS.md): each idea and where it shows up in the game.
- [Cosmology](docs/lore/COSMOLOGY.md): as above, so below: the depth and the tree as mirrors, and the endgame.

**Research and reviews**
- [Technical research and proposal](docs/research/TECHNICAL.md): how Isaac and Noita are built, the target architecture, roadmap.
- [Architecture reviews](docs/reviews/README.md): engineer, architect and mediator reviews of key decisions.
- [Promotional videos](docs/promo/README.md): scripts of the short videos that present a feature on social networks.
- [Test bench](docs/testing/TEST-BENCH.md): the test bench of the game.

---

## Contributing

Early days, and open to everyone. The project uses GitFlow: `main` is the stable version, `develop` is where the next one is built. Open pull requests into **`develop`**. The short guide is in [CONTRIBUTING.md](CONTRIBUTING.md), the full workflow in [docs/process/GITFLOW.md](docs/process/GITFLOW.md). Before opening a pull request:

```bash
npm run typecheck && npm test
```

- Comments, docs and identifiers are in **English**. Follow the [project skills](.claude/skills/).
- Content (materials, items, rooms, enemies) is data in `src/content/`. Prefer adding data and hooks over special cases in the game loop.
- Player-facing text lives in `src/i18n/` in every shipped language.
- If you change behaviour, update the matching doc in `docs/` in the same change.
- **No third-party game assets or names.** Practices use generic technique names or public-domain works, and credit modern works only as inspiration.

---

## Support the project

THE ROOTS is built in the open, in spare time, for players. If it gives you a few good hours, you can help keep it going with a coffee: **[buymeacoffee.com/yeagob](https://buymeacoffee.com/yeagob)**. Thank you.

---

## License

THE ROOTS is licensed under the **GNU General Public License v3.0**. You may use, copy, modify and commercially exploit it, provided you credit the authorship and keep the source code open under the same license. See [LICENSE](LICENSE) for the full text and [docs/LICENSE.md](docs/LICENSE.md) for a plain-language explanation.

## Credits

Created by Santiago Dopazo ([yeagob](https://github.com/yeagob)).

Born from a voxel gift game made for a friend who finished *The Binding of Isaac*. Inspired by *Minecraft* (Mojang), *The Binding of Isaac* (Edmund McMillen / Nicalis) and *Noita* (Nolla Games). Practices draw on the works and techniques credited in the [source library](docs/lore/SOURCES.md). THE ROOTS is not affiliated with or endorsed by any of them.
