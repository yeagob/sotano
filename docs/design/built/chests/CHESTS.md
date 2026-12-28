# Chests

Up: [chests](README.md) · Status: built.

A chest is what you keep shut until you are ready, and what was kept, given once it is open. The owner's redesign (2026-10-27) asked that a chest look like a chest. It does: a wooden body with bands and a hinged lid, drawn on an unbreakable block.

## What it is

- **A block that cannot be broken.** Nothing digs, burns, blasts or cuts a chest. You can stand on it.
- **A model, not a cube.** The mesh does not draw it; a separate chest model stands on the block and turns its lock towards an open approach first, preferring the nearest room door or landmark entrance when clearance permits. The hinge gets the remaining space; when it cannot swing fully back, the lid only props ajar. An enclosed chest keeps a deterministic fallback.
- **Read at a glance.** The look says what the chest is (art decisions are in [the art ledger](../../../art/DECISIONS.md)):

| Look | Means |
|---|---|
| Simple brass clasp, no lock | free: walk up and it opens |
| Iron padlock on the front with 1, 2 or 3 keyholes, iron bands | locked: it asks for that many keys; its keyholes glint while the player carries enough |
| Brass corners and trim | it holds a practice (a pedestal chest) |
| Lid thrown back, warm light inside | open: already given what it kept; the light settles to a low glow |

The design text said locked chests were gold; the built locked chest is an iron padlock with brass trim. The built look is the one in play.

## Opening

Walk up to it within about one and a half blocks, at its height. The chest asks its cost in keys.

- **Enough keys.** The keys are spent, the block turns into the open chest, and the model plays the opening: a short shudder, the padlock drops away, the lid swings back with a small overshoot, the light inside swells. A creak, an unlock chime (a free chest plays the key chirp), a small shake of the screen and a toast reading how many keys were spent.
- **Not enough keys.** A toast says how many keys are needed and the denied sound plays. The chest refuses until you step away three blocks and come back, so it does not nag.

A positive intention that hits a closed chest opens it exactly as touching does: the same keys, the same toast, the same opening, once. The hit is the approach, so distance does not matter, but the shot must reach the chest through no wall (the chest is an unbreakable block, so the shot stops at it). A guarded chest is not opened by a hit, and a Sanctuary chest opens its meditation. A negative intention does nothing to a chest: no toast, no sound, no change (issue #1087).

## What is inside

What a chest kept is spat out. As the lid opens, each thing leaps out of the mouth on an arc, about one block up, and lands away from the player, never toward them, on clear ground (the same rule as every reward, see [ENTITIES.md](../../../architecture/ENTITIES.md)), one every 0.16 seconds, each with a pop and a spark. A practice gets the reveal chord. Each thing can be collected 0.6 seconds after it lands. Once the last thing has left the mouth the chest is empty: its model and its block are removed, whether or not anything was collected.

Two kinds of chest hold different things.

| Chest | Where | What it holds |
|---|---|---|
| **Pedestal chest** | where a pedestal would stand, in treasure and vault rooms | the practice reserved for that room at the start of the run. Sixty percent of the treasure and vault practices sit in a chest. The boss's practice never does: it is earned, not locked away. It floats where it lands |
| **Room chest** | free-standing, in normal rooms (about four in ten of them) | one, two or three rolls of the chest table: a key, a bomb, a heart (each weight 3 of 10) or a practice (weight 1, drawn from the treasure pool). At most one practice per chest; a chest that rolls no practice has a 6 percent chance of one anyway. Any free-standing chest, including the Roots' own, can also hold one potion or meal: nine in ten of those are potions and one in ten is food (a meal), so a chest favours potions over the crates (issue #610). A potion is drawn by its tier, weighted 6, 3 and 1 for tiers 1, 2 and 3 (issue #398). The chance is 10 percent if it gives a practice. If no practice is actually given, the chance is 10, 15, 20 or 25 percent for a chest with a 0, 1, 2 or 3 key lock respectively. If no flask drops, a separate bounded bonus lane offers a practice (if none already dropped) or a blood heart: each has a 0, 5, 10 or 15 percent chance by lock count. They are mutually exclusive, so at most one bonus object is added, never another on top of a flask. A chest with a practice is eligible for the blood-heart half only. The bonus uses its own coordinate fork and leaves ordinary loot-stream draws unchanged. A discount does not lower those odds. Pedestal, Sanctuary and other chests with a reserved reward do not get this additional draw |

No free-standing room chest from the chest table is placed on the roots. The roots' free chests come from the mastery table instead: one more in a lesson room as the Roots' level rises (see [REWARDS](../levels/roots/REWARDS.md)). The tutorial treasure room does have one pedestal chest: it is free, and opens through the Sanctuary's quick-reward or meditation choice. Cancelling leaves it closed. The separate proposal for free-standing room chests on the roots remains open in [not-built/chests/ROOT-CHESTS.md](../../not-built/chests/ROOT-CHESTS.md).

The vault's centre holds one chest, the practice of the room, kept by the Boundary: it opens through the Boundary's meditation app, not for keys (see [MEDITATION-APP.md](../presences/MEDITATION-APP.md)). The pedestals on the ring around it hold nothing.

## Luck and your build

Luck helps the build the player is growing (issue #1305). When a room chest or a Sanctuary chest outside floor 0 draws a practice, the game looks at the practices held and finds the most complete family: bombs, meals, potions, destruction, force or fire rate. A signature practice of a family counts two points and a related one counts one; extra copies add nothing. A family counts from four points, and the most complete one, in proportion to its size, comes first.

With a family growing, the practice drawn has a 10 percent chance, plus 5 percentage points per point of luck, up to 50 percent, to change for another of that family **with the same stars**. If the family has none left with those stars, the next growing family is tried; with none, the practice drawn stays. A practice drawn that already belongs to the family stays too. The help changes the direction of a run, not its power.

Reserved practices, pedestals, bosses, the chests of floor 0 and the gifts of the presences do not take part. The seed, the generation and the saves do not change: the build is read from what is held.

## Where chests may stand

A chest is placed only on a plain floor tile with clear air above. It never stands in the three tiles in front of any door, never in the centre where projections appear, and never beside a pedestal, a key spot or the hole. Nothing may be in the layers above it. So a chest never blocks a door, a spawn, a pedestal or the way down. The random choice of place has its own stream, so an existing room does not change when chests are added.

## Rendering at the Diamond Castle

The twelve Diamond Castle chests use the same authored mesh faces, UVs and lighting as other chests. Their solid body and hinged lid each group opaque faces by their existing material before drawing; the lock, keyholes, opening glow and clearances remain independent. Locked shells share a small immutable geometry cache across key counts and runs. Nothing is hidden by distance or by the maze walls; neither the chest voxels, rewards, opening rules nor save data change (#1060).

## Notes

- The old design text cited a generator version of 5. The number is a release counter in the code, not a design fact; this document does not keep it.
- The keys that open chests are described in [KEYS.md](KEYS.md).

Code: `src/world/floor.ts` (placing pedestal, room and sanctuary chests; the free spots), `src/content/tables/chests.ts` (the lock table, the contents table, the rare practice chance, the practice share), `src/content/tables/builds.ts` (the build families and their numbers), `src/items/build-luck.ts` (the help), `src/game/game.ts` (opening, the spits, the rare practice), `src/entities/chests.ts` and `src/render/chest-model.ts` (the model), `src/content/materials.ts` (the chest blocks are unbreakable).
