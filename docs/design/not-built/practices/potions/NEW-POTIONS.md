# New potions: decision register

Status: proposal. The owner asked for every potion issue to be built, each new potion with two recipes, one vegan and one with parts of beings, each in its own book, and delegated the choice of ingredients (2026-12-10). The ingredients below are decided under that delegation. The owner accepted the provisional names for now and will review them all later (2026-12-10); every other point marked "proposal, to confirm" waits for the owner. Index: [potions](README.md). How to build one: the `sotano-potions` skill (`.claude/skills/sotano-potions/SKILL.md`).

## The rules every potion here follows

- **Two recipes.** One vegan recipe (materials only, from the skill's allowed list, appended to `VEGAN_RECIPES`) and at least one recipe with a part of a projection, a being of imagination or a creature (appended to `RECIPES`). Every potion has its vegan route, the travel potions included.
- **Two books.** The beings recipe appears in the Recipe Book of the Book of Secrets; the vegan recipe in the Art of Nourishment's book (the Nourishment tab). Both books read the recipe arrays, so no page is written by hand.
- **Found as well as brewed.** Chests and crates draw their flask from `DRINK_IDS`, so every new drink enters them by itself (the owner, 2026-12-10). Which containers give it, and how often, is set by its tier.
- **A tier for every potion.** 1, 2 or 3: the higher, the rarer (see [Potion tiers](#potion-tiers)).
- **Instant actions.** Every potion here acts once when drunk. When it cannot act, it is refused, the flask stays in the hand and no `drink` event fires. An action that cannot be undone asks first with the offer card, as the Rebirth Draught does.
- **A short state, never medicine.** No text calls a potion a cure, a treatment, a therapy, a medicine, a medication or a dose.

## Potion tiers

Status: decided (the owner, 2026-12-10: three tiers, tier 3 only in chests and rarer than tier 2 there). The weights and the tier of each potion are a proposal, to confirm.

`PotionDef` gets a required field `tier: 1 | 2 | 3` (no such field exists today). A container that gives a flask keeps its built chance of giving one (chests 9% potions, crates 1% potions); the tier only weighs which drink it is. The weight is per potion:

| Tier | Meaning | Chest weight | Crate weight |
|---|---|---|---|
| 1 | Common: heals and short single-stat states | 6 | 3 |
| 2 | Uncommon: strong states, cordials, elixirs, travel, single rerolls | 3 | 1 |
| 3 | Rare: rerolls of the whole hand, choices, duplication, rebirth, the Echo | 1 | never |

With the tiers below (14, 17 and 7 drinks), a chest's potion is tier 1 about 59% of the time, tier 2 36%, tier 3 5%; a crate's potion is tier 1 71%, tier 2 29%. Meals carry tier 1 and are not weighed (their food list is separate). The weighted pick replaces `flask.pick` in both container tables on the same fork, so container contents move once: the orchestrator re-records the pins.

**Built potions (proposal, to confirm):**

| Tier | Potions |
|---|---|
| 1 | Plain Tonic, Restoring Draught, Mending Tonic, Footing Tincture, Spring Tonic, Clear Infusion, Ember Tonic, Patient Draught, Nimble Tincture, Lucid Tincture, Tender Tincture, Steadfast Tincture, Stride Tonic, Folding Tincture |
| 2 | Full Restoring Draught, Questioning Tincture, Berserker Draught, the four cordials, the four elixirs |
| 3 | Rebirth Draught, Echo Draught |

**New potions:** each section below states its tier.

## Build order

The vegan book itself is built (see [the vegan book](#the-vegan-book-art-of-nourishment-issue-379)). Stacking comes first; steps on the same line can run in parallel, one agent and one PR each.

| Step | Work | Issue | Needs | Ready |
|---|---|---|---|---|
| 1 | Practice stacking by default and the pool rule ([STACKING-DEFAULT](../STACKING-DEFAULT.md)) | #342 | none (the owner's `stackable: false` marks come later, one by one) | ready |
| 2 | Potion action seam and potion tiers, with the Starlight Draught as its first user | #398 | none | ready |
| 2 | The vegan book's owner unlocks (Every Way Out, the Panda won) | #379 | none | built |
| 2 | Recipe Book icons for category ingredients | #358 | none | ready |
| 3 | Homeward Draught (owns the travel seam and the once-per-run record) | #430 | step 2 seam | ready |
| 3 | Fresh Eyes Tincture (owns the room's practices finder) | #343 | step 2 seam | built in code, waits for the owner's acceptance |
| 3 | Reconsidering Tincture (owns the held-practice reroll core) | #345 | step 2 seam | ready |
| 3 | Twinning Draught, version A (last practice taken, with the chooser) | #311 | #342, step 2 seam, #346 | built in code, waits for the owner's acceptance |
| 4 | Surface Draught | #784 | the travel seam | built in code, waits for the owner |
| 4 | Skyward Draught (replaces the Canopy Draught) | #379 | the travel seam | ready |
| 4 | Reflecting Draught, version B of duplication | #311 | #342, the room's practices finder | built in code, waits for the owner's acceptance |
| 4 | Shedding Draught | #344 | the reroll core | ready |
| 4 | Discernment Elixir (owns the held-practice chooser) | #346 | the reroll core | built in code, waits for the owner's acceptance |
| 5 | Twinning Draught gains the chooser | #311 | #346 | built in code: the chooser is in the Twinning Draught from the start |
| 5 | Elixir of Choice | #347 | #342, the chooser | built in code, waits for the owner's acceptance |

Nothing in this register is blocked by an owner answer any more; the open questions below have defaults to build with.

**The rerolls and duplication follow #342 by themselves.** They ask `ItemPools` for every draw and use `Inventory.gain` and `lose`, so the stacking and pool rules apply without code of their own.

## Shared seams

Each seam is built once, by the PR named here. Other PRs wait for it.

| Seam | Owner PR | What it is |
|---|---|---|
| Stacking by default | #342 | `stackable: false` on `ItemDef`, the one-step rule for copies, the pool rule, the caps for `luck` and `reach` ([STACKING-DEFAULT](../STACKING-DEFAULT.md)) |
| Potion action seam and tiers | #398 (Starlight Draught) | An optional action field on `PotionDef`, read in `Game.drink()` before the flask leaves the hand; the refusal path (denied sound, toast, flask kept, no `drink`); the `tier` field on every potion and the tier-weighted pick in the chest and crate tables |
| Travel | #430 (Homeward Draught; its second target, the surface, #784) | Moving the player to a named place (the Roots, the surface, the sky's arrival deck), through the realm loader whenever the realm changes (from or to the sky, Totality or a dimension); refused in the sandbox, during a transition and in a sealed fight (rules below) |
| Room's practices finder | #343 (Fresh Eyes Tincture; the Reflecting Draught, #311, reuses it) | Every practice lying uncollected and visible in the room the player stands in (pedestals, floor pickups, practices spilled from an opened chest) |
| Held-practice reroll core | #345 (Reconsidering Tincture). Built in code: `rerollHeld(inventory, pools, { uid, pool }, rng)` in `src/items/pool.ts` | Replace one held copy with a draw from ONE named pool (`ItemPools.drawFrom`) on the runtime `loot` stream: never the same practice, never a practice no pool draws, one with a rarity or one handed out by id; the old copy leaves with its drink stacks (`Inventory.loseCopy`) and goes back to the pools (`giveBack`); the new one is a fresh gain (`Inventory.gain`). Returns null, with nothing changed, when nothing qualifies. `lastRerollable` is the default pick (the most recent rerollable copy). `rerollEachHeld` calls the core once per held copy (the Shedding Draught, #344) |
| Held-practice chooser | #346 (Discernment Elixir). Built in code, waits for the owner's acceptance | The Presence choice card (`presenceChoiceCard`, with its `list` option: one scrolling column of any length) listing the held practices that qualify, on keyboard and mouse, gamepad and touch (`sotano-controls`, `sotano-popups`). Its pick runs through `Game.askHeldPractice(potion, question, ids, onPick)` (the potion keeps the flask until the pick); the list is `rerollChoices` in `src/items/pool.ts`, the one practice per id, most recent first. The Twinning Draught (#311) reuses both (its list is `duplicateChoices`, the last practice taken first) |

## Travel potions

Status: decided (the owner, 2026-12-10, second batch). Three travel potions: the Homeward Draught (the Roots), the Surface Draught (the surface) and the Skyward Draught (the sky).

- **Spent on use.** The flask leaves the hand when the journey happens. A refusal or a "Not yet" keeps it.
- **No limit.** A travel potion can be drunk any number of times in a run; each flask is one journey. Nothing is recorded in the run state.
- **From anywhere.** It works from any floor and from any place on the surface, as well as from the tree, the sky and Totality, through the realm loader.
- **Refused, flask kept:** in the sandbox, during a realm transition, in the Ego ending (see below), and when the player already stands at the destination (within a few blocks of the arrival point).

## Starlight Draught (issue #398)

Status: built in code, waits for the owner's acceptance.

- **Name:** Starlight Draught, *Brebaje de luz estelar*. **Id:** `starlight-draught`. **Path:** will. **Liquid:** `light.gold`. **Tier:** 2.
- **Effect:** starts the star state, with the star heart's rules: 30 seconds untouchable, touching a projection deals the player's damage as contact damage every half second, and a second star resets the time to 30, never adds to it. It sets the same state the star heart sets (`starT`, `STAR_SECONDS`), so every rule of the state applies whichever source started it.
- **Duration:** instant (the state keeps its own 30-second timer and HUD; ice adds nothing).
- **Heal:** none; the potion only starts the state (proposal, to confirm: the star heart also heals).
- **Vegan recipe:** meteor glass + diamond (both from the desert's Diamond Castle).
- **Beings recipe:** a heart of the golden eagle + meteor glass (`{ part: 'heart', pattern: 'golden-eagle' }`, `{ materials: [meteorglass] }`).
- **Books:** beings route in the Recipe Book, vegan route in Nourishment.
- **Decided:** a new potion, not an existing one. **Owner:** no heal.
- **Builds:** the potion action seam and the tiers.

## Homeward Draught (issue #430)

Status: built in code, waits for the owner's acceptance.

- **Built as:** `src/content/travel.ts` (the `TravelTarget` data, `ROOTS` = floor 0, the refusal rule `travelRefusal`); `Game.askTravel` (the offer card, the refusals), `Game.resolveTravel` (the answer: spends the flask, then `Game.travelTo`); `Game.travelTo` starts the realm gate. Between the sky and the dungeon the gate's `passRealm` swaps the two worlds (the passage the sky already uses, `sotano-realms` §4); inside the dungeon `Game.placeWithin` places the player with no system swapped. The realm loader (`RealmLoader.enter`) builds only the dimension; the dungeon and the sky are voxel worlds the gate swaps, so the travel does not go through the loader. The disposal test is the existing dungeon-and-sky round trip (`tests/realm-roundtrip.test.ts`): the Homeward Draught adds no realm.
- **A fight does not hold the player** (owner, 2026-12-11): a travel potion takes the player out of a sealed room, a challenge or a boss fight. The Ego ending (`egoWorld`, `egoGodsVisual`) is refused, with its own copy ("Not while the Ego ending holds you."): that ending never leads back through the cloud realm, and the owner plans to make the trip there leave the inventory empty.
- **Name:** Homeward Draught, *Brebaje del regreso*. **Id:** `homeward-draught`. **Path:** emotion. **Liquid:** `mat.root.hi`. **Tier:** 2.
- **Effect:** takes the player to the Roots, floor 0, at the place where a run begins. The run goes on: practices, hand, hearts, keys and active potions stay. It works from any floor, the surface, the tree, the sky and Totality.
- **Asks first:** "Go back to the Roots?" with "Go home" and "Not yet" (offer card). "Not yet" keeps the flask.
- **Spent on use, no limit per run** (the owner, 2026-12-10): see [Travel potions](#travel-potions). Refused when the player already stands at the place where a run begins. Nothing in the world changes: floors keep their state.
- **Duration:** instant.
- **Vegan recipe:** living root + root bark.
- **Beings recipe:** a heart of an emotion pattern + living root (`{ part: 'heart', path: 'emotion' }`, `{ materials: [root] }`).
- **The tree's base:** #379 asks for a potion "back to the roots, well, to the base of the tree" and asks whether it is one potion or two. Proposal, to confirm: this one potion answers it, the surface has the Surface Draught and the sky the Skyward Draught.
- **Builds:** the travel seam (`sotano-realms` round trip test).

## Surface Draught (issue #784)

Status: built in code, waits for the owner's acceptance. The name is provisional (the owner, 2026-12-10: the first register called it the Daylight Draught; the owner's decision named it the Surface Draught). The liquid and both recipes are proposals, to confirm.

- **Name:** Surface Draught, *Brebaje de la superficie*. **Id:** `surface-draught`. **Path:** body. **Liquid:** `mat.grass.base` (proposal, to confirm; it must read apart from the Spring Tonic's `mat.grass.hi` at the `sotano-art` gate, not yet checked in the game). **Tier:** 2.
- **Effect:** takes the player up to the surface, the grass above the Roots (the band `SURFACE`, -1, in `src/world/floor.ts`), to the top step of the staircase: the arrival cell `SURFACE_ARRIVAL` (`src/world/staircase.ts`) is the well's south-east corner, the grass at x 5, z 5, and the player stands above it at `STAIR_TOP` (168). The same cell in every run, with or without the staircase, and whichever ascent the run carves (since issue #900 new runs climb under the Tree instead, [ASCENT](../../../built/levels/roots/ASCENT.md); the cell stays the corner well's top). (An earlier draft named the north-west corner; the code's step table puts the top step at the south-east corner.) The run goes on as with the Homeward Draught.
- **Before the Shadow too** (the owner, 2026-12-10): the surface can already be reached by breaking blocks, so the potion works in every run, whether or not the staircase is carved.
- **Asks first:** "Go up to the surface?" with "Go up" and "Not yet" (offer card). **Spent on use, no limit per run;** it works from anywhere below the surface and from the sky. It is refused only when the player already stands on the surface band. See [Travel potions](#travel-potions).
- **Duration:** instant.
- **Vegan recipe:** grass + dirt (the surface's own top layers). Proposal, to confirm.
- **Beings recipe:** a heart of the mountain goat + grass (`{ part: 'heart', pattern: 'mountain-goat' }`, `{ materials: [grass] }`): the goat is a creature of the surface. Proposal, to confirm.
- **Builds:** the travel seam, its second target: `SURFACE` in `src/content/travel.ts` (band -1, arrival `surface`). Both targets go through the gate's dungeon-to-dungeon passage; no realm is built.

## Skyward Draught (issue #379, replaces the Canopy Draught)

Status: built in code, waits for the owner's acceptance. Decided by the owner (2026-12-10): a cloud potion that takes the player to the first floor of the sky replaces the crown's potion. Name, liquid and recipes are proposals under the delegation.

- **Built as (issue #785):** `SKYWARD` in `src/content/travel.ts` (a `SkyTarget`, the second kind of `TravelTarget`; `ROOTS` keeps its `DungeonTarget` shape); the action `goSkyward` in `src/content/potions.ts`, which asks through `Game.askTravel` like the Homeward Draught. `Game.travelTo` starts the gate's passage to `sky` at `Game.skyArrival()`, the arrival deck of the sky's plans (`plans.tree.deck`, storey 0). The gate's own arrival (`skyBounds().deck`) moves to the last route the player reached once cloud wins exist; the Skyward Draught never does, so the first floor is always the deck. Refused "here" when the player is in the sky within `SKY_ARRIVAL_NEAR` (6) blocks of that deck. The sky is entered through the gate's passage, which the sky already uses (`sotano-realms` §4); the realm is not built or released by the travel, so the existing dungeon-and-sky round trip (`tests/realm-roundtrip.test.ts`) stays the disposal test. The Ego ending (`egoWorld`, `egoGodsVisual`) refuses every travel as "sealed", because that ending never leads back through the cloud realm (`skyGate`).
- **Name:** Skyward Draught, *Brebaje de las nubes* (provisional, as set for issue #785; it replaces the earlier *Brebaje del cielo*). **Id:** `skyward-draught`. **Path:** mind. **Liquid:** `mat.cloud.hi`. **Tier:** 2.
- **Effect:** takes the player to the first floor of the sky: the sky realm's arrival deck (storey 0 of the sky tree, the cloud disc, `DECK_Y` 32 in `src/sky/floors/tree.ts`), standing in front of the trunk's foot door, where the sky's arrival places the player. The run goes on as with the Homeward Draught.
- **The loop it closes:** reach the sky, gather cloud, come back down, brew the potion at an alembic, carry it, and return to the sky by drinking it.
- **Where cloud comes from:** cloud blocks exist only in the sky realm (the arrival deck's disc, the cloud sanctuaries, `src/sky/floors/`). The world's tree has no cloud blocks: its "cloud layer" above the top pad (`cloudAbove`, `src/world/tree.ts`) is a place that opens the sky, not a block. Check before building: a cloud block breaks into a cloud cube and can be carried down out of the sky realm to an alembic.
- **Asks first:** "Go up to the sky?" with "Go up" and "Not yet". **Spent on use, no limit per run; refusals as every travel potion** (see [Travel potions](#travel-potions)). A flask found in a chest before the player has ever reached the sky works too, as the Surface Draught does before the Shadow.
- **Duration:** instant.
- **Vegan recipe:** cloud + cloud (the Echo Draught's vegan route is leaves + cloud; no recipe uses two clouds).
- **Beings recipe:** a mind of the golden eagle + cloud (`{ part: 'mind', pattern: 'golden-eagle' }`, `{ materials: [cloud] }`): the bird that flies highest.
- **Needs:** the travel seam (into the sky realm through the realm loader, `sotano-realms` round trip test).

## Fresh Eyes Tincture (issue #343)

Status: built in code, waits for the owner's acceptance.

- **Name:** Fresh Eyes Tincture, *Tintura de ojos nuevos*. **Id:** `fresh-eyes-tincture`. **Path:** mind. **Liquid:** `ore.quicksilver.hi`. **Tier:** 2.
- **Effect:** every practice lying uncollected and visible in the room the player stands in, on a pedestal or on the floor (including practices spilled from a chest already opened), is drawn again from the same pool that room uses (treasure, vault or boss; a chest's practice from the treasure pool), once per potion, on the runtime `loot` stream. Held practices and other rooms do not change.
- **Unopened chests are not touched** (owner, 2026-12-09, which replaces the issue's earlier "contents of unopened chests" proposal). To confirm when the owner reviews the scope.
- **Refused:** when the room has no uncollected visible practice, or outside a room (the surface, the tree, the sky): the flask is kept.
- **Again:** a second potion rerolls the room again; there is no per-room lock.
- **Duration:** instant.
- **Vegan recipe:** living root + quicksilver ore.
- **Beings recipe:** a mind of the Distraction lineage + quicksilver ore (`{ part: 'mind', lineage: 'distraction' }`, `{ materials: [quicksilverore] }`).
- **Built:** the room's practices finder (`Game.redrawRoomPractices()` in `src/game/game.ts`; `ItemPools.drawAgain` and `replaceLaid` in `src/items/pool.ts`). A pedestal's reservation moves to the new practice; a chest's practice goes back to the pool. Not drawn again: a Roots practice (floor 0's own draws), an outer reward, a guardian's gift, a practice no pool draws (`isHandedOut`) and one with a rarity. Open for the owner: whether floor 0's Roots practices should be drawn again too (this build keeps the Roots' own rules).

## Reconsidering Tincture (issue #345)

Status: built in code, waits for the owner's acceptance.

- **Name:** Reconsidering Tincture, *Tintura de la reconsideración*. **Id:** `reconsidering-tincture`. **Path:** mind. **Liquid:** `ore.verdigris.hi`. **Tier:** 2.
- **Effect:** the practice gained most recently that can be rerolled is replaced by a new draw from the treasure pool, never the same practice.
- **Asks first:** the card names the practice that will go ("Let go of {practice}?"). "Not yet" keeps the flask.
- **Refused:** when no held practice can be rerolled.
- **Copies:** if that practice is held more than once, only the most recent copy changes (proposal, to confirm; #346 proposed all copies for the chosen reroll).
- **Duration:** instant.
- **Vegan recipe:** dirt + quicksilver ore.
- **Beings recipe:** a mind of Rumination + quicksilver ore (`{ part: 'mind', pattern: 'rumination' }`, `{ materials: [quicksilverore] }`).
- **Kept by the owner** (2026-11-26): its own potion, not replaced by #346.
- **Builds:** the held-practice reroll core. **Built:** `rerollHeld` and `lastRerollable` in `src/items/pool.ts` (one place, documented there), `Inventory.loseCopy` (`src/items/inventory.ts`), the potion's action (`reconsider`, `resolveLetGo` in `src/game/game.ts`), the card's `params` (`presenceOfferCard`, `src/game/hud.ts`). The card names the practice through `{practice}`. A draw is never the same practice, never rare, never handed out and never from another pool; the lost copy goes back to the pools (`giveBack`, as a spirit fall does), so it can come back later. Test: `tests/reconsidering-tincture.test.ts`.

## Shedding Draught (issue #344)

Status: built in code, waits for the owner's acceptance.

- **Name:** Shedding Draught, *Brebaje de la muda*. **Id:** `shedding-draught`. **Path:** body. **Liquid:** `mat.oldbark.hi`. **Tier:** 3.
- **Effect:** every held practice that can be rerolled is replaced, copy by copy, by a new draw from the treasure pool (`rerollEachHeld` over the reroll core, `src/items/pool.ts`). The player holds the same number of practices. Practices that cannot be rerolled stay.
- **Asks first.** The card "Let go of every practice that can be let go?" with "Let go" and "Not yet". "Not yet" keeps the flask. **Refused:** when nothing held can be rerolled (no card, flask kept).
- **Rules as built (proposal, to confirm):** the new practices come from the treasure pool; each removed copy leaves at once with its drink stacks and goes back to the pools; no practice let go in this drink comes back in the same draw; a copy the pool has nothing for is kept.
- **Duration:** instant. No limit per run.
- **Vegan recipe:** old bark + quicksilver ore + young leaves.
- **Beings recipe:** a heart of a body pattern + a mind of a body pattern + quicksilver ore (`{ part: 'heart', path: 'body' }`, `{ part: 'mind', path: 'body' }`, `{ materials: [quicksilverore] }`).
- **Kept by the owner** (2026-11-26). **Needs:** the reroll core. **Test:** `tests/shedding-draught.test.ts`.

## Discernment Elixir (issue #346)

Status: built in code, waits for the owner's acceptance.

- **Name:** Discernment Elixir, *Elixir del discernimiento*. **Id:** `discernment-elixir`. **Path:** mind. **Liquid:** `ore.tin.hi`. **Tier:** 3.
- **Effect:** the player chooses one held practice that can be rerolled; it is replaced by a new draw from the treasure pool, never the same practice. If it is held more than once, all its copies become one copy of the new practice (the issue's decision, to confirm).
- **The choice:** the Presence choice card lists the qualifying practices, one entry each, the most recent first and selected; closing it without a choice keeps the flask. **Refused, flask kept:** in the sandbox, during a realm transition, and when nothing held can be rerolled. A sealed fight does not refuse it (owner, 2026-12-11: potions are the way out of a fight).
- **Built:** the chooser (`presenceChoiceCard` with its `list` option, and `Game.askHeldPractice`), `rerollChoices` and `rerollPractice` in `src/items/pool.ts` (the pick runs `rerollHeld` on the most recent copy, then lets the other copies go), the potion's action (`rerollChosen`, `resolveDiscern`). Test: `tests/discernment-elixir.test.ts`.
- **Hardest of the reroll potions;** the Elixir of Choice stays the hardest potion overall. Diamond is in both recipes, as the owner asked.
- **Duration:** instant.
- **Vegan recipe:** diamond + quicksilver ore + star stone.
- **Beings recipe:** an essence of a mind pattern + a heart of a will pattern + diamond (`{ part: 'essence', path: 'mind' }`, `{ part: 'heart', path: 'will' }`, `{ materials: [diamond] }`).
- **Needs:** the reroll core, built by #345.

## Duplication (issue #311): two potions

Status: built in code, waits for the owner's acceptance (the owner, 2026-12-10: duplication is one permanent extra copy of one practice, in two versions). Names, liquids and recipes are proposals under the delegation; the names are the orchestrator's brief of 2026-12-11 (Draughts, not Elixirs), provisional.

Both give one more copy of one practice for the rest of the run, through `Inventory.gain`, so the copy follows the [stacking rule](../STACKING-DEFAULT.md): it adds one more step to each stat the practice touches, its hooks are installed once more and its `onGain` runs. Neither ever duplicates a practice that is `stackable: false`, that no pool draws (`isHandedOut`) or that has a `rarity` (`special`, `unique`). Neither depends on a list from the owner: stacking is the default, and the owner's `stackable: false` marks only narrow what qualifies.

### Twinning Draught, version A: a practice you hold

- **Name:** Twinning Draught, *Brebaje gemelo*. **Id:** `twinning-draught`. **Path:** emotion. **Liquid:** `mat.meteorglass.hi`. **Tier:** 3. The first register called it the Twinning Elixir (`twinning-elixir`); the brief of 2026-12-11 renamed it, provisional.
- **Effect:** one more copy of a held practice that qualifies: stackable (a practice with `stackable: false` never qualifies), without a rarity, and drawn by a pool (not handed out by id). The copy goes into the hand through `Inventory.gain`, so it follows the stacking rule. No pool moves: the practice is held already.
- **Asks first, with the chooser** (`Game.askHeldPractice`, #346): the Presence choice card lists every qualifying held practice, one entry each, the last practice taken first and selected. A pick gives its copy and drinks the flask; closing the card keeps it.
- **Refused, flask kept:** in the sandbox, during a realm transition, and when no held practice qualifies. A fight does not refuse it (potions are the way out of a fight, the owner's answer to question 5).
- **Duration:** instant. No limit per run.
- **Vegan recipe:** meteor glass + tin ore + quicksilver ore (glass backed with tin and quicksilver, the old way of making a mirror). Proposal, to confirm.
- **Beings recipe:** an essence of the Comparison lineage + meteor glass + tin ore (`{ part: 'essence', lineage: 'comparison' }`, `{ materials: [meteorglass] }`, `{ materials: [tinore] }`). Proposal, to confirm.
- **Status:** built in code, waits for the owner's acceptance. **Built as:** `twinning-draught` in `src/content/potions.ts` (the action `twinChosen`, the pick `resolveTwin`), `duplicateChoices` and `duplicatePractice` in `src/items/pool.ts`. **Test:** `tests/twinning-draught.test.ts`.

### Reflecting Draught, version B: a practice on the floor

- **Name:** Reflecting Draught, *Brebaje del reflejo*. **Id:** `reflecting-draught`. **Path:** mind. **Liquid:** `mat.solarglass.hi`. **Tier:** 3. The first register called it the Reflecting Elixir (`reflecting-elixir`); the brief of 2026-12-11 renamed it, provisional.
- **Effect:** one more copy of a practice lying uncollected and visible in the room the player stands in (a pedestal, a floor pickup, a practice spilled from an opened chest: the room's practices finder of #343). It must qualify as the Twinning Draught's do. The target is the practice the player looks at, otherwise the nearest.
- **The original stays** where it lies, and the pools do not move: the copy is made, it does not take the practice (question 16).
- **Does not ask first** (the brief of 2026-12-11; the first register asked first with a card naming the target). Proposal, to confirm: the copy goes straight into the hand.
- **Refused, flask kept:** in the sandbox, during a realm transition, outside a room, and when no practice lying in the room qualifies (a rare one, a `stackable: false` one, a handed-out one, a Roots spot, an outer reward or a guardian's gift are never a target). The brief names no refusal in the sandbox or during a transition for this potion, and none is built.
- **Duration:** instant. No limit per run.
- **Vegan recipe:** solar glass + tin ore + quicksilver ore (the same mirror, of the other glass). Proposal, to confirm.
- **Beings recipe:** an essence of the Comparison lineage + solar glass + quicksilver ore (`{ part: 'essence', lineage: 'comparison' }`, `{ materials: [solarglass] }`, `{ materials: [quicksilverore] }`). Proposal, to confirm.
- **Status:** built in code, waits for the owner's acceptance. **Built as:** `reflecting-draught` in `src/content/potions.ts` (the action `reflectInRoom`, the target `reflectTarget` in `src/game/game.ts`, which shares the room's finder `lyingInRoom` with the Fresh Eyes Tincture). **Test:** `tests/reflecting-draught.test.ts`.

## Elixir of Choice (issue #347)

Status: built in code, waits for the owner's acceptance. The owner's decision (2026-12-10, final recipe) stands as written below. The depth creature (the Backlog) is a proposal, to confirm.

- **Name:** Elixir of Choice, *Elixir de la elección*. **Id:** `elixir-of-choice` (the first register wrote `choice-elixir`; the built id follows the name, as the other potions do). **Path:** will. **Liquid:** `mat.starresin.hi`. **Tier:** 3.
- **Effect:** the player chooses any practice of the treasure pool and gains it. The owner ruled (2026-12-11) **quality 0 to 3, tier 3 or below**; the build sets it as `CHOICE_MAX_QUALITY` (`src/items/pool.ts`), so quality 4, the run-defining tier, is never listed. Never listed: a practice with a rarity, a practice no pool draws, a practice outside the treasure pool, a practice above quality 3 (quality 4 included), a practice that does not stack (`stackable: false`) which is held or lies out in the world. A stackable practice is always listed, held or not. The hardest potion of the game.
- **Built as:** `choiceOffers` (the list, `src/items/pool.ts`), `Game.chooseAnyPractice` (the ask, `src/game/game.ts`), `gainChosen` (the gain, through `Inventory.gain` and the pool rule of a pickup). It draws nothing: the player picks.
- **Duration:** instant.
- **Vegan recipe:** diamond + cloud + obsidian (the owner's words). It replaces every earlier proposal: no solar glass, no star stone.
- **Beings recipe:** three parts, the three slots of the bulb, from three different creatures, one per place:
  - **the depths:** a part of the **Backlog** (`backlog`, the later form of Procrastination, a projection of floors 5 to 9, the widest depth range in the bestiary; proposal, to confirm: the owner names the depth creature);
  - **the sea:** a part of the harbour ray or the harbour shark;
  - **the mountain:** a part of the mountain goat.
  
  The owner's words are "a body, a mind and a heart": the bulb holds one flesh, one mind and one heart, and any kind may come from any of the three creatures, as long as the three creatures are one of each place. In the recipe data this is twelve entries of `RECIPES` (the six ways to give flesh, mind and heart to the three places, times the two sea creatures), each slot a `{ part, pattern }`; they never tie, because each bulb matches exactly one. The Recipe Book should show them as one line (with #358).
- **The rare creature item** of the issue is answered: it is these three parts, not one item.
- **The choice card** is the held-practice chooser that #346 built (`presenceChoiceCard` with `list`, through `Game.askHeldPractice`, which takes an id list): built here with the treasure list (`choiceOffers`), not the held practices, most recent or lowest quality first, scrolling when long. A pick is refused, flask kept, when the practice is no longer offered. Closing the card keeps the flask.
- **Needs:** #342 and the chooser.

## Rebirth Draught (built): once per run

Status: decided (the owner, 2026-12-10: it cannot be done more than once), not built. The potion is built as `rebirth-draught` ([in hand and rebirth](../../../built/practices/potions/IN-HAND-AND-REBIRTH.md)): it asks first, then starts a new run keeping the practices in hand. Nothing else about it changes.

- **The limit:** a run begun by a Rebirth Draught cannot be reborn again. Drinking a second one in that run is refused with a toast, the flask kept, and no `drink` event. A run begun any other way (a new game, a death, the menu) may be reborn once.
- **Where it is kept:** the run state records that the run was reborn, saved in the run save (`sotano-persistence`), so a Continue keeps the limit.

## The vegan book, Art of Nourishment (issue #379)

Built (PR #780): the practice `art-of-nourishment`, ordinary treasure loot, opens the Nourishment tab; its first genuine acquisition is kept in the profile, so the book stays open in later runs. Every drinkable potion already has its vegan route (#709).

**Built: the owner's unlocks (owner, 2026-12-10).** **Every Way Out** (`tree.branches.all`, the achievement that lays Walk Slowly) and **winning the Panda** (the guardian of sky floor 1, won by positive hits; it is never defeated) each record the Art of Nourishment as discovered in the profile's `firsts.practices` (`Game.achieved`, `Game.guardianWon`), and the book opens in every later run (`Game.recipeAccess`). No new achievement and no save migration. An older save that already holds Every Way Out opens the book on read, with no write. A Panda won before this build is not recorded: the save keeps no record of that win. The practice stays in the treasure pool as a third way in (the owner's answer to the question).

**Built: the last alembic (owner, 2026-12-10).** The top pad of the stars holds the tree's last alembic, beside its centre cell (`GiantTree.topPad`, `laboratory(stars)`, [STARS](../../built/levels/giant-tree/STARS.md)). No kitchen is placed in the tree. It is laid in the tree-labs generations (55 and later), like the trunk hall's and the Leaves room's. That changes the world of a seed in generations 55 to 57 (the tree's stars), and `GEN_VERSION` is not bumped for it: this is an open decision for the owner, since any change to what a seed builds bumps the generation (`sotano-levels`).

**Built: the Book of Secrets as a permanent unlock (owner, 2026-12-10).** Once it is held in any run, its first gain is kept in `firsts.practices`, and the Recipe Book opens in every later run without a copy held (`Game.recipeAccess`). The mastery-30 placement is unchanged. **Open, owner decision:** the book has no random pool (`pools.roots`, handed out by id), so no draw gives it. The Roots still lay it on the mastery-30 site for a profile that already has it. Skipping it needs generation to read the profile, which the seed contract forbids (generation never reads the save), so it is not built here.

## Issues that are not potions

| Issue | What to do |
|---|---|
| #379 | Split. Built: the tree laboratories (generation 55), the vegan route of every potion (#709), the Art of Nourishment book (#780), the vegan book's unlocks (Every Way Out, the Panda), the Book of Secrets as a permanent unlock, and the last alembic on the top pad. Still to do: (a) the Skyward Draught, which replaces the Canopy Draught; (b) the tree's base, given to the Homeward Draught (#430), to confirm; (c) the Book of Secrets' pedestal for a profile that already has it (owner decision, see the vegan book) |
| #735 | Split. Built in PR #745 (merged as a draft): the exterior creatures' flesh, mind and heart parts, their potion paths, seeded drops on a genuine defeat and saved claims. Still to do: (a) the checks the PR left open: pickup and restore in real play, each creature's part through an alembic, the part icons in the art gallery, an independent review; then close #735; (b) creature icons in the Recipe Book, with #358. The Starlight Draught uses the golden eagle's heart, the Skyward Draught its mind, the Daylight Draught the mountain goat's heart, and the Elixir of Choice a part of the goat and of a ray or shark. **Drops today:** the harbour ray and the harbour shark drop a part on a genuine defeat (health to zero outside a room, `Game.onEnemyDeath`, `dropExteriorPart`): one part per defeat, flesh, mind or heart picked by a seeded roll (`exteriorPart`, `src/content/parts.ts`), and once per home (a reef or a shark slot) per run (`exteriorPartClaims`, saved). Nothing in the code is missing for the three kinds; what is missing is the play checks of (a), and the player cannot choose the kind: a specific kind may need several homes |
| #358 | Recipe Book icons. Part and material icons are already drawn in potion recipes. Still text only: meals and offerings (their part chips get no icon), "any part", the family and flesh lines without a source, the Echo and the Plain Tonic rules. Ready now, in parallel |
| #342 | Stacking by default ([STACKING-DEFAULT](../STACKING-DEFAULT.md)). First in the build order; no longer blocked: the owner marks the practices that do not stack later |
| #340 | Umbrella. Its scope says "Excluded: potions", yet its update lists the potion issues as its children; keep them as children for tracking, built under this register |
| #112 | Out of scope. The crafting table makes practices, not potions; potions may later be one of its inputs. Nothing here waits for it |

## Corrections to the issue texts

- **#379:** the vegan book does not unlock by an achievement or the Panda: it is a treasure practice (PR #780). There is no "Slow Walking achievement" id: the achievement is Every Way Out, `tree.branches.all`, which lays Walk Slowly (`walk-slow`). The Panda is won, never defeated. The tree laboratories stand in the first trunk hall and the Leaves room, not on the floor of the branches, and never go cold.
- **#430:** its "not a vegan potion" is replaced by the owner's rule: every potion has a vegan recipe, the travel potions included.
- **#735:** its core was merged in PR #745; the issue is still open for the checks.
- **#358:** part and material icons are already drawn in potion recipes.
- **#340:** its export lists #344 and #345 as "superseded by #346"; the owner kept both on 2026-11-26.
- **#343:** the decision to reroll the contents of unopened chests is replaced by the owner's follow-up of 2026-12-09 (visible pickups only).
- **#347 and #346:** the diamond is built (`MAT.diamond`, tracked in #661, not #337).
- **#311:** duplication is two potions (the owner, 2026-12-10), not one with options.
- **Stale built text:** [RECIPE-BOOK](../../../built/practices/RECIPE-BOOK.md) still says a separate future book will cover the plant and mineral routes; that book is built. The Echo's row in [OPEN-QUESTIONS](OPEN-QUESTIONS.md) still counts sealed rooms; durations are seconds.

## Open questions for the owner

Each has the default this register builds with.

| # | Question | Default |
|---|---|---|
| 1 | The names of the potions, English and Spanish | Answered (2026-12-10): the provisional names stand; the owner reviews them all later |
| 2 | Are new potions brewed only, never found in chests and crates? | Answered (2026-12-10): no, they are found too, by tier |
| 3 | Does the Starlight Draught heal, as the star heart does? | No |
| 4 | Is the Homeward Draught spent, and does it ask first? | Answered (2026-12-10): spent on use, no limit per run; it asks first (default) |
| 5 | May travel and reroll potions be drunk during a sealed fight? | Travel yes (owner, 2026-12-11: potions are the way out of a fight); rerolls yes |
| 6 | Does one Homeward Draught also answer "the base of the tree" in #379? | Yes; the surface and the sky have their own potions |
| 7 | #430 said "not a vegan potion": keep the vegan route? | Answered: every potion has a vegan route |
| 8 | Which pool do held rerolls draw from? | The treasure pool |
| 9 | A practice held more than once: the last reroll changes one copy, the chosen reroll all copies? | Yes |
| 10 | What does duplication mean? | Answered (2026-12-10): one permanent extra copy, in two potions: version A the last practice taken (any held practice once #346 builds the chooser), version B a practice lying in the room; both under stacking by default |
| 11 | The Elixir of Choice: the rare creature item, and the vegan recipe | Answered (2026-12-10): vegan diamond + cloud + obsidian; beings three parts from a depth, a sea and a mountain creature. Still the owner's: the depth creature (default the Backlog) |
| 12 | The vegan book also opens with Every Way Out and the Panda, and stays in the treasure pool? | Yes to all three |
| 13 | A limit on travel potions per run? | Answered (2026-12-10): none |
| 14 | The tiers of the built potions, and the weights 6, 3, 1 in chests and 3, 1, never in crates | Answered (2026-12-10): accepted |
| 15 | Is the Surface Draught refused until the Shadow has opened the staircase? | Answered (2026-12-10): no, it works before |
| 16 | The Reflecting Draught leaves the original practice where it lies? | Yes |
| 17 | "First floor of the sky" for the Skyward Draught: the arrival deck, or the Panda's floor above it? | The arrival deck |
| 18 | The Rebirth Draught's once: one rebirth per chain of runs (a reborn run cannot be reborn)? | Yes |
| 19 | The top of the tree for the last alembic: the Leaves room (already has one) or the top pad of the stars? | The top pad |
| 20 | The Discernment Elixir refuses in a sealed fight (its section), but answer 5 says rerolls are yes. Which holds? | Open. The refusal is kept as built (the check inlined in `rerollChosen` by #851, after #845 removed the helper); the owner decides |
