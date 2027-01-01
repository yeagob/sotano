# Rooms and floors

How a floor is put together: a procedural **plan** (which room goes where) filled with hand-made **room templates** (what's inside each room), joined by doors. Code: [`src/world/floorplan.ts`](../../src/world/floorplan.ts), [`src/world/floor.ts`](../../src/world/floor.ts), [`src/content/rooms.ts`](../../src/content/rooms.ts).

## 1. The plan

Isaac-style (see [TECHNICAL.md §1.6](../research/TECHNICAL.md#16-floor-generation)):

1. A grid of the floor's own size (`LevelDef.plan.size`: 7 × 7 for the roots and the Tree, 9, 11, 13 and 15 square for floors 6 to 9, the root pyramid, [design](../design/built/levels/floors/PYRAMID.md)); every floor's grid is centred on the same world cell (`FloorPlan.ox`, `oz` place it; `roomOrigin(plan, gx, gz)` and `cellOf(plan, x, z)` convert). Start in the middle (floor 0) or **right under the boss room of the floor above** (floors 1–9), and grow with a queue: each room tries its four neighbours; a new cell is accepted only if it would touch **exactly one** existing room (so there are no loops) and a coin flip says yes. Target: `LevelDef.plan.minRooms`–`maxRooms`. The random floors (`hub: true`, `tryHub`) open every side of the start first, then grow outwards with the same coin as the other plans, grow the smallest branch that can still grow whenever growth stalls, and keep a plan only when three branches hold three rooms or more and no room is farther from the start than half the longest walk plus one.
2. Rooms with a single neighbour are **dead ends**. On the random floors the boss is a dead end at least half the longest walk (and three rooms) from the start, at least two cells in from the grid's edge and at least a third of the grid's width from the start in cells (Manhattan), the one farthest across the grid among the farthest in steps; the treasure and the vault take the far ends of two other branches, and a challenge room keeps to a branch of its own. Elsewhere the farthest one (by steps from the start) becomes the **boss** room; another one at random the **treasure** room; a third, if there is one, a locked **vault**. On floors with a boss (`wideBoss`), the boss is the farthest dead end with an empty cell east or west of it, so its room can always be two cells wide; floor 9 adds `bossBlock` (`LevelDef.plan`): its boss sits at the corner of an empty 2×2 block of cells, which `allotSpace` claims for it, so the Shadow's four-cell room always fits (issue #131; `fitTemplates` and `bossRoomIsLarge` in `world/floor.ts`, design in [../design/built/levels/rooms/MULTI-CELL.md](../design/built/levels/rooms/MULTI-CELL.md#boss-rooms-are-always-large)).
3. If there aren't enough rooms or dead ends, or the boss would be next to the start, try again. Starts on an edge or a corner have fewer ways to grow, so after many failed attempts the minimum room count is relaxed step by step (tested from all 49 start cells).

Every floor's plan is decided when the run starts, from the run's seed (see [RNG.md](RNG.md)): same seed, same plans. Tests check every plan has one start, one treasure and one boss room, that every room is reachable, and that it's a tree.

## 2. From plan to voxels

Each grid cell is a **13×7 interior, 5 blocks high**, surrounded by a 2-block brick wall shared with its neighbour, so rooms sit on a 15×9 pitch. The ten floors (0–9, [LEVELS.md](LEVELS.md)) are **stacked** in one world, 16 blocks apart, with rock in between (each level's `strata`: soil at the roots, obsidian at the bottom), bedrock at the bottom and grass with open sky above floor 0: you can always dig out, up or down. Templates may name the floors they belong on (`floors: [first, last]`). Room and door ids are global (`levelIndex(floor) × 100 + index`, always positive). Details: [ENTITIES.md §1](ENTITIES.md#1-stacked-floors-worldfloorts). One room's shell and interior are carved by `carveInterior` (shell, air, stacks, elements, layers, decor slots; it returns the `P T K H` marker tiles and `carveFloor` decides what they hold); the sandbox carves its room with the same function ([SANDBOX.md](SANDBOX.md)).

Linked rooms get a **3×3 doorway** through the middle of the shared wall, framed with a material that tells you what's behind it:

| Frame | Door | Behind it |
|---|---|---|
| Door frame (floor rock) | Built wood with vertical boards and iron bands | A normal room |
| Brass frame | Brass leaf with a hollow ◇ | The treasure room (or the vault, once unlocked) |
| Obsidian frame (one crack of captive light) | Obsidian leaf with a long captive-light crack | The boss room |
| Brass frame | Wood leaf with an iron padlock and a gold keyhole | The vault: needs a key |

**Doors** are Isaac-style (owner, 2026-10-27): a solid slab fills the doorway, and it stands **open whenever its rooms hold no projections**. Entering a room with projections seals its doors (never on top of you); clearing it opens them again by themselves. Locked doors still wait for you to touch them (direct contact with the frame, 0.05 blocks, never from across the room; issue #5): they ask the game first (`doorOpen` event): with a key they unlock for good; without one you get a "Locked" message. Items can hook `doorOpen` (e.g. a skeleton key that sets `needsKey = false`). **A bomb that reaches a door blows it apart for good** (`doorBreak`, cancellable): the doorway stays open forever, never sealed or locked again, a locked one included. The frame is breakable too, so you can still dig around a door if you're stubborn.

During combat a room's doors are **sealed** (they stay shut) until every projection in it is gone. **A cleared room has every door open** (owner, 1 Jan 2027, issue #1475): while the player stands in a room with nothing left to fight, `Game.settleDoors` opens all its doors, the one it shares with an unfinished fight included; that fight seals again when the player goes back in. A watchdog recounts each sealed room every 2 seconds so none stays shut with nothing left to reach ([ENTITIES](ENTITIES.md#spawning-and-rooms), issue #301).

**Challenge rooms** (`RoomType 'challenge'`, Isaac's): on a hostile floor, one room may be a challenge room (`CHALLENGE_ROOM` table, `fork('plan', k, 'challenge')`, a dead end when there is one, never next to the start; obsidian frame for now). Every time you walk in, its doors seal and **three waves** materialise at its centre, each harder than the last (`waveBudget(floor, wave, visit)`), every visit harder than the one before; each wave cleared drops a reward rolled on the room's own fork. Leave and come back as often as you like: it is for farming. Templates: `gauntlet`, `colosseum`.

**Quiet rooms** (issue #488, from `QUIET_DEEP_GENERATION`): on a floor with `LevelDef.calm` (8 and 9), `quietRoomsIn` walks the plan from the start and leaves without a roster the normal room that would make more than `calm` fights in a row. Every other quiet room draws its template only from those that need building (a crossing), and every quiet room's chest roll succeeds. Design: [PACING](../design/built/levels/floors/PACING.md).

If a floor has a locked door, it also has one **key**, placed on a `K` spot of a normal room (or the middle of one if no template has a `K`). **The room behind a locked door is wrapped in obsidian** (walls, floor, ceiling): very hard, still breakable. More keys lie on open tiles for the floor's **chests**, which are unbreakable blocks that hold shut practices and loot ([design: CHESTS](../design/built/chests/CHESTS.md)); `freeSpots` picks the tiles and `carveFloor` returns `FloorResult.chests`. Chest decisions use the forks `floor/k/room/i/chest` and `floor/k/chestkeys`.

The fixed treasure room on floor 0 is the exception to the pedestal rule: its reserved practice sits in one free chest with no key cost. Approaching opens the Sanctuary. A quick reward or a completed meditation opens the chest; cancelling leaves it closed until the player steps away and returns. Its reward is capped at quality 3, as all practices on the roots are.

The roots have two layouts of the same plan ([EASY-LAYOUT](../design/built/levels/roots/EASY-LAYOUT.md)). The plan cells in `TUTORIAL_CELLS` name each room's teaching template and, for the six rooms that change (`a`, `b`, `d`, `e`, `f`, `g`), an `easy` template. `carveFloor` takes `CarveOptions.easyRoots` (default `false`) and, on floor 0 only, carves the easy template with the cell's own flips; nothing else reads it and no random draw depends on it. The game asks for it from page 2 on. A room of the roots is identified by its plan cell: `rootsRoomKey(gx, gz)` returns the teaching template id in both layouts, and `RoomInfo.template` is the easy id in the easy layout. `strandedTiles` lists the tiles of a room from which a door cannot be reached on foot, one way (the check that proves the easy layout walks).

The roots' loose things (what the mastery level lays, [REWARDS](../design/built/levels/roots/REWARDS.md) §2–§5) are placed by `carveFloor` on the `freeSpots` of the lesson rooms (`floor/0/roots/*` forks): at most one free chest and one extra practice pedestal per room, never a door approach, the centre, the shaft or beside a marker, with three blocks of air above a pedestal. A second Sanctuary chest and the altar take a free tile of the way-down room and the start room. The way-down pedestal and the treasure room's chest are carved exactly as before at every level.

## 3. Templates

A template is 7 strings of 13 characters, top-down, first row = north:

```ts
{
  id: 'quarry', types: ['normal'], rows: [
    '...ii...oo...',
    '...i.....o...',
    '.....r.r.....',
    '..R...K...R..',
    '.....r.r.....',
    '...d.....d...',
    '...dd...dd...',
  ],
}
```

| Char | Meaning | Char | Meaning |
|---|---|---|---|
| `.` | empty floor | `P` | player spawn (start rooms) |
| `r` / `R` | stone, 1 / 2 high | `T` | item pedestal (treasure, vault) |
| `c` / `C` | crate, 1 / 2 high | `K` | possible key spot |
| `o` | obsidian, 1 high | `H` | where the hole to the next floor opens (boss); boss rooms also have a `T`, the boss's practice |
| `d` | dirt, 1 high | `#` | brick up to the ceiling |
| `i` | iron ore, 1 high | | |
| `?` | decor slot: maybe a crate | `~` | decor slot: maybe dirt, stone or ore |
| `!` | decor slot: ore or obsidian | `b` | brick, 1 high |
| `1`–`4` | a built terrace (brick) of that height | `_` | a dip, 1 deep |
| `w` / `W` | water 1 / 2 deep (dug into the floor, a source) | `l` / `L` | lava 1 / 2 deep |
| `f` | an eternal flame on the floor | `X` | an obsidian wall up to two blocks under the ceiling (climb it with blocks, or a bomb) |
| `v` / `V` | a dry pit / water, 3 deep | `5` / `6` | a built terrace of that height |
| `t` | tree root, 1 high (it burns); on a layer it makes a root bridge | | |
| `z` | ice flush with the floor | `Z` | a frozen pool: ice over water |
| ` ` (space) | not room: the rock stays (the outline of a template bigger than one cell) | | |
| `=` | a dry pit, 2 deep (you need a block to climb out) | `D` / `E` | a door-shaped plug (3 wide, 3 high) of dirt set in a `#` / `X` wall; above the dirt the wall goes on |
| `A` / `a` | an open arch, 3 high, through a `#` / `X` wall; above it the wall goes on | | |

A wall that seals the whole room (a full row or column of `#` or `X`) carries an arch, or a plug on the roots, where a door would stand on its far side (columns 5–7 of a row wall, rows 2–4 of a column wall). Owner, 2026-10-27: a sealing wall must not hide the door behind it, and it gives way to the softest material.

### Height and layers

Optional fields (design and authoring rules: [LEVELS.md](../design/built/levels/README.md), the [`sotano-levels`](../../.claude/skills/sotano-levels/SKILL.md) skill):

- `ambiences: [key, …]`: the ambiences of its floor it may appear in; `nooks: [[col, row, height], …]`: spots that may hold a gift, height counted from the floor ([AMBIENCES](../design/built/levels/rooms/AMBIENCES.md)). Rooms of one floor live in `src/content/floors/f<N>.ts`.
- `height` (5–9, default 5): the interior height. `#` columns reach the ceiling, whatever its height. `RoomInfo.height` carries it to the game (combat bounds, flow fields).
- `ceiling` (`flat`, `vault-x`, `vault-z`, `dome`, `pointed-x`, `pointed-z`, `cross`, `stepped`, `cave`): how the height above 5 is shaped (`ceilingAt` in `rooms.ts`). Two blocks of headroom stay over every stack under it (checked).
- `size: [cellsX, cellsZ]` (1–2 each) and `home: [cx, cz]`: a room bigger than its cell. On the map it is only its home cell; its space spreads into empty cells around it that the floor allotted to it ([LEVELS.md](LEVELS.md) §11). Doors, the centre, `P` and `H` are the home cell's. Big templates may be mirrored; vaults keep to one cell.
- `bossStart: 'far'` (boss rooms): the boss rises on the open floor tile farthest from the player (`farthestCell` in `game/omens.ts`) instead of a seeded tile away from the player; the Shadow's `mirror-hall` uses it ([ARENAS](../design/built/bosses/ARENAS.md#the-shadows-room-built)).
- `circuit: [[col, row], …]` (the Wanderer's room only, with `types: []`): the loop the Wanderer walks, its cells in order, clockwise, from the first (its start). The loop is closed, every cell walkable, no cell twice, and every door's approach on it (`validateCircuit`). A template with a circuit has no kind, so it is never drawn at random; the Wanderer's floor carves `WANDERER_TEMPLATE` ([WANDERER](../design/built/presences/WANDERER.md)).
- `layers: [{ y, rows }]`: extra 13×7 grids of single blocks at `y` blocks above the floor (1…height − 3): bridges, balconies, galleries. Layers use `.`, `r`, `c`, `o`, `d`, `i`, `b`, `t`, `w` (still water above the floor: it needs a block or water right under it, and a block, a wall or water on its four sides at the same height; two layers of it are deep) and `f` (a flame on a terrace exactly `y` high: a brazier on a pillar). Layers are mirrored with the room.
- Pools dig up to 3 blocks (`MAX_PIT`) and deep ones are lined with the floor material of the room's ambience, or of the level without one; the room's shell grows with its height. Rooms with height and elements draw no randomness of their own.

Decor slots are rolled per room from the room's own seed fork, biased by its **mood** (sparse, normal, cluttered, reinforced; see [RNG.md §6](RNG.md#6-what-varies-per-run)). Reinforced rooms also harden their obstacles (dirt and crates become stone, stone becomes deepstone), never the shared walls.

Optional fields: `weight` (relative chance among templates of the same type, default 1) and `mirror` (default true: the generator may flip it on X and/or Z for variety; start rooms are never flipped).

### Rules (checked by `validateTemplate` and the tests)

- Exactly 7 rows of 13 characters, only known characters.
- **The three tiles in front of every door must be walkable**, because any room may get a door on any side: row 0 and row 6, columns 5–7; column 0 and column 12, rows 2–4.
- Start rooms need a `P`, treasure and vault rooms a `T`, boss rooms an `H` **and** a `T` (the boss's pedestal). At most one of each; a start room holds neither `T` nor `H`.
- Decor slots count as solid for every rule below.
- The **pedestal must be reachable** from at least one side (checked).
- The **centre tile** (column 6, row 3) of normal rooms must be walkable: projections materialise there (checked).
- The 2×2 shaft tiles at `H` (boss) and `P` (start) must be clear (checked): the hole opens there and lands there. The shaft is carved at +1 on each world axis, so for mirrored templates the check covers every flip; the boss's `T` may never fall on any of those tiles.
- Every room type must have at least one template.
- **Height and elements** (`validateVolume`): `height` 5–9; a vault or dome needs extra height; no water next to lava and no flame next to something that burns (`c`, `C`, `?`), on the floor or in a layer; layers at 1…height − 3, never two at one height, never blocking the door approaches under door height, the centre (normal rooms), the pedestal or the shaft; no lone floating layer blocks; flames on layers need a terrace that high under them.
- **Boss floor** (owner, 2026-10-28): a boss template keeps two blocks of clear floor around its hole `H` (only `.`, `H`, `T` or `K`), so a boss of 2–3 blocks never sticks between pillars. `pit` moved its pillars to the sides for this (`validateTemplate`, `tests/boss-rooms.test.ts`).
- **Open corners** (`spawnPockets`, owner 2026-11-19, issue #115; design: [LAYOUT-RULES](../design/built/levels/rooms/LAYOUT-RULES.md)): projections spawn on any open floor tile away from the doors and the player (`pickSpawnCell`), so mostly in the corners. In every normal, path, challenge and boss template below the Roots: no open floor tile is closed on three sides with a block among them (a notch); no loose block (`r R c C d i o`) or decor slot stands in a corner zone (`CORNER_COLS` × `CORNER_ROWS`, 3 × 2 at each corner of the space) unless it is part of a run from wall to wall; and every open corner tile that can be walked to from its cell's centre and back is in line of sight of that centre over anything lower than two blocks. `tests/layouts.test.ts`. The new layouts live in `src/content/room-layouts.ts` (`LAYOUTS_115`), appended to `ROOM_TEMPLATES`.
- **Every place on foot** (#1447): from any door of any room of floors 1 to 9 the player reaches every place and comes back, without breaking or placing a block (`tests/rooms-played.test.ts`, `tests/rooms-everywhere.test.ts`; below).
- **Building** (`walkParts`, `needsBuilding`; [LEVELS.md](LEVELS.md) §5–§6): start rooms never need building; the centre of a fighting room reaches a door on foot; a room that needs building carries soft blocks to build with; `P` and `H` sit at the centre; fire, lava and deep water stay off floor 0. Optional fields `floors: [first, last]` and `size: [cellsX, cellsZ]` ([2, 1] is 28 × 7, [1, 2] is 13 × 16; doors only on its first cell; never mirrored). Start rooms keep a clear 4×4 centre (the great pit lands there); a wide crown keeps a clear 4×4 shaft around its `H`.
- `tests/levels.test.ts` carves every element template across all ten floors for several seeds and checks that three layers of rock always remain between bands, that no element sits inside a block, that deep pools are lined, and that each room is as tall as its template.

### Adding a template

1. Add an entry to `ROOM_TEMPLATES` in `src/content/rooms.ts`.
2. Run `npm test`: the validator tells you if a doorway is blocked or a marker is missing.
3. Play a few seeds (`?seed=N`, or R in game) and use `S.game.floor.rooms` in the console to see which template each room got. To walk straight into it: `?sandbox` and `S.sb.template('<id>', { floor: k })` ([SANDBOX.md](SANDBOX.md)).

### Playing every room automatically

`npm run rooms -- 7` plays every room and version of floor 7; `npm run rooms -- three-pots` plays one room with its versions; with nothing it plays them all. It takes seconds and leaves its data in `.local/rooms/`. `tests/rooms-played.test.ts` runs the same checks on every room in the full suite.

Each version is carved by the floor generator on a real plan of its floor. The liquids and flames then run for 15 seconds, and the real `Player`, at base stats and with no practice, tries every step, jump, fall and swim from the doors.

| It fails when | |
|---|---|
| Crossing | A door of the home cell cannot be reached from another, on foot or by digging and placing blocks. The route with the blocks placed is played too |
| Every place | From any door, a place where the player can stand or float cannot be reached on foot, or has no way back to a door on foot (below) |
| Way out | A place that can be reached has no way back to a door, not even by digging and building with what is at hand there |
| Nooks | A nook cannot be reached (or touched, when it holds ore or a chest) |
| Liquids | Any liquid, flame or block changes when nobody touches the room |
| Budget | Too many faces or details ([AMBIENCES](../design/built/levels/rooms/AMBIENCES.md)) |
| Likeness | It shares 85 % or more of its filled tiles with another room, in any mirroring |
| Id | Two rooms share an id |

Notes do not fail: too little to build with from one door (a broken crate gives no block), a pit you leave only with blocks, or 70 % likeness. Read them while designing. Code: `tests/helpers/rooms/`.

**Every place of every room** (owner, 31 Dec 2026): from any door the player reaches every place on foot, and comes back, without breaking or placing a block: the ground, the top of every wall, ledges, platforms, water, and wherever a projection can rise. The player walks, jumps, falls and swims, over a gap of two blocks at most, and may open a crate. Not counted: the trunks and boughs that dress the central temple (`central-temple`), the top of a chest, a bench or an ore, and a root the run hangs in the air. A nook sealed on every side is a note, unless a projection can rise in it. A failure reads `out of reach on foot from N, W: top 3,1 h2 (4 places)`: column, row and height as the template is drawn, whatever the mirroring. `tests/helpers/rooms/everywhere.ts` holds the rule. `npm run rooms -- --runs` checks it on the floors of 40 runs, with the shared and boss rooms and with the roots, chests and ice of each run; `tests/rooms-everywhere.test.ts` checks 2 in the full suite.

**A peaceful way to the boss** (owner, 31 Dec 2026): on every floor of every run at least one way from where you land to the shaft in the boss room asks for no broken block. `npm run rooms -- --route` checks 100 runs and names the rooms that cut the way; `tests/rooms-route.test.ts` checks 12 in the full suite. Both use `peacefulRoute`, on the carved floor and with these rules: the player walks, jumps, falls and swims, and neither breaks nor places a block, since without breaking there is nothing to place. A door counts in the direction you cross it. A crate may be opened, because a positive intention opens it. The locked vault counts as a way once the floor's key has been reached.

`npm run rooms -- 7 --live` also plays each room in the real `Game`, with only the picture and the sound stubbed (`tests/rooms-live.test.ts`). At least three projections of the floor come out; the player runs, jumps and falls among them for 15 seconds without shooting. After that the doors must still be reachable and no place may have become a trap, with the holes and spills of the fight. Then every projection goes, and the room must open. It takes about 2 seconds a room and stays out of the full suite.

`npm run rooms -- 7 --shots` takes two pictures of each room from the real game on a touch screen, from above and from a door, in `.local/rooms/shots/`. It needs Playwright; `CHROMIUM` names another browser.

## 4. What's on a floor today (M1.5)

| Room | Contents |
|---|---|
| Start | Spawn point (floor 1) or the landing spot of the shaft from above |
| Normal | Obstacles from the template; a roster of projections (budget 2 + floor; one room in five is quiet); maybe the key |
| Treasure | A pedestal with a practice from the `treasure` pool (drawn when the floor is carved) |
| Vault (if the plan has a third dead end) | Locked; a pedestal with a practice from the `vault` pool (quality-4 practices are twice as likely there) |
| Boss | Floor 0: guided runs unlock the threshold door with the midpoint milestone or a negative bomb and its shaft with the practice and one-resource toll; legacy runs retain the open shaft. No boss yet: entering it loads the next floor; 1.5 s later the boss's practice appears on its pedestal and a 2×2 hole opens down into the next start room (never while you stand on it) |

## 5. Next

- ~~Double and L-shaped rooms (2×1, 1×2, 2×2 grid cells).~~ Built: rooms bigger than their cell, any outline inside 2 × 2 cells ([LEVELS.md](LEVELS.md) §11).
- ~~Room interiors that use height: pits, platforms, multi-level rooms.~~ Built (height, vaults, layers, terraces, pools, dips).
- The thirteen-floor world and Tree-of-Life plans ([LEVELS.md](../design/built/levels/README.md) §1–§2).
- Bosses in boss rooms (the hole opens when the boss falls).
- Chests, furnaces and barrels as template markers ([ELEMENTS.md](ELEMENTS.md)); water, lava and fire are built.
- Secret rooms with no door, and hidden pockets in the rock.
- A small in-browser template editor.

## 6. What rooms are built from

Each level names its building palette (`LevelDef.palette`: wall, floor, trim). The shell's walls and ceiling and every `#` are the wall, the ground under the interior is the floor, `b` and `1`–`4` are the trim. Colours and the per-floor table: the art ledger ([../art/DECISIONS.md](../art/DECISIONS.md) §6.5).

## The crown's room

One template lives outside `ROOM_TEMPLATES`: `LEAVES_ROOM` (`src/content/crown.ts`), the Leaves of the giant tree's crown. It passes `validateTemplate` like any room (as a `normal` room, `mirror: false`), and the tree carves it in the crown's palette instead of a floor's ([architecture LEVELS §12](LEVELS.md#12-the-tree-in-stories-and-loading-by-level-2026-10-27-owner), [design](../design/built/levels/giant-tree/LEAVES.md)).
