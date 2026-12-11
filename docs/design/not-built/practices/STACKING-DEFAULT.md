# Stacking by default

Up: [practices (not built)](README.md)

Status: decided (the owner, 2026-12-10: almost every practice stacks; every stat has a cap). The numbers, the flag's name and the rules below are a proposal of issue #342, to confirm. The drink stacks that exist today are built and documented in [built/practices/STACKING](../../built/practices/STACKING.md).

Built in code on `feature/342-stacking-default` (issue #342), and waiting for the owner's acceptance, so it stays here until then. Built: rules 1 to 6 (the default and the `stackable: false` flag, copies, multipliers, the caps with the final layer clamped, save compatibility), the gain and restore of the pool rule (`ItemPools.gained`, `ItemPools.reconcileHeld`), and the two new caps (`STAT_LIMITS`: luck -10 to 30, reach 1 to 24 blocks). Documented in [built/practices/STACKING](../../built/practices/STACKING.md#stacking-by-default-every-practice). Not built: dead copies (the last paragraph of The pool rule) and the Roots pedestals' own rule that does not offer a held practice again (`reofferRoots`). No practice is marked `stackable: false`; the owner names those. Open question 1 is implemented as written and not yet confirmed by the owner. Test: `tests/stacking-default.test.ts`.

A practice can be held more than once. Each copy raises the stats it touches by one more step, and the practice stays in the pools after it is taken, so the player can meet it again. The owner will name, one by one, the practices that must not stack; those carry an explicit flag. Everything else stacks.

## Words

| Word | Meaning |
|---|---|
| **Copy** | One held instance of a practice, gained once (a pickup, a chest, a gift, a potion). Two pickups of Kaizen are two copies |
| **Stackable** | A practice that may be held as several copies, each adding one more step. The default |
| **Not stackable** | A practice the owner marks with the flag `stackable: false`. It is held at most once |
| **Step** | What one copy adds to a stat: the practice's modifier once more |
| **Drink stacks** | The built counter inside one copy of the nine drink practices (`ItemDef.stack`): every potion or meal adds one, up to its maximum. They are not copies, and this design does not change them |

## How copies work today

Read in `src/items/inventory.ts`, `src/items/types.ts`, `src/items/pool.ts`, `offerPedestal` (`src/game/chest-draws.ts`) and `Game.give` and `Game.grant` (`src/game/game.ts`).

- **The inventory already holds copies.** `Inventory.gain` appends a new copy every time; nothing refuses a second one.
- **Each copy installs everything again.** On every rebuild, each copy adds its `stats` again (or its own `copyStats` entry when the practice has them, as the Triple Jump does), installs its hooks again, and runs its `onGain` once when gained. Two `add` copies sum (+1 reach twice is +2). Two `mul` copies multiply (fire rate ×2 twice is ×4). Its hooks run once per copy. This is what the owner saw in test mode: added practices accumulate.
- **The pools hand out each practice once.** Every gain calls `ItemPools.remove(id)`, which marks the practice taken; runtime draws (chests, effects) skip taken and reserved practices; a pedestal whose reserved practice is held or taken draws another (`offerPedestal`). So in normal play a second copy appears only through the test mode, the console, or the pools' last fallback when every practice is used up. Only the nine drink practices "stack", and they do it with drink stacks inside one copy, not with copies.

## The rule

1. **Stackable is the default.** A practice without the flag stacks. `stackable: false` on `ItemDef` makes it single. No list of stackable practices is kept; the owner's list is the list of `false` flags.
2. **A copy adds one step, never doubles the whole.**
   - `add` modifiers: each copy adds its value (today's behaviour). +1 luck, three copies: +3.
   - `mul` modifiers above 1: the copies add their increments, they do not compound. N copies of ×m give ×(1 + N·(m − 1)). Fire rate ×2: one copy ×2, two ×3, three ×4 (today two give ×4).
   - `mul` modifiers below 1 (a cost, such as the Rule of Three's 70% damage): they compound, m to the power N, so a cost never reaches zero or turns negative. Two copies of ×0.7: ×0.49.
   - `final` modifiers: a copy adds nothing; the value is set once.
   - `copyStats`: the explicit list wins. Copy k adds entry k; a copy past the list adds nothing (the Triple Jump, today).
3. **Hooks and gifts as today.** Each copy installs its hooks and runs its `onGain`, so an effect that acts on an event acts once more per copy (one more step of that effect). A practice whose hooks break or double badly when installed twice is flagged `stackable: false` by the engineer who finds it, and the register of flags names it for the owner.
4. **Drink stacks keep their rule.** Each copy of a drink practice has its own counter, from 1 up to its maximum.
5. **Weapons.** Two copies of a practice that changes the weapon cast the same weapon; the copy adds only its stats and hooks.
6. **Every stat has a cap** (the table below). The caps are where an ever-growing stack stops.

## The pool rule

- **A taken stackable practice stays in the pools.** Gaining it no longer marks it taken. It can be drawn again by a pedestal's fallback, a chest or any runtime draw.
- **A taken practice with `stackable: false` leaves the pools**, exactly as every practice does today (`ItemPools.remove`), and a pedestal reserved for it draws another when it is held.
- **Out in the world counts as out.** A practice drawn and lying uncollected (on a pedestal, spilled from a chest) is not drawn a second time until it is picked up, so one room never shows the same practice twice. The pools keep "lying in the world" and "held and single" as two separate records.
- **A spent stackable leaves the pools.** When its next copy would add nothing, it is not drawn: a `copyStats` list already used up (the Triple Jump after two copies), or a practice whose every stat is a switch with the range 0 to 1 and that has no hooks and no drink stacks. The item tests list these "dead copies" so the owner sees them.
- **Reservations do not move.** Run-start reservation keeps one practice per pedestal, all different, from the same fork, so no seed's pedestals change. Only runtime draws and the held-practice fallback change.
- **Handed-out and rare practices.** A practice no pool draws (`isHandedOut`) or with a `rarity` is never drawn and never duplicated by a potion, stackable or not.

## Caps

Caps live in `STAT_LIMITS` (`src/core/stats.ts`) and are applied by `computeStats` to the sum of every source. They are provisional and generous: the owner prefers too much to too little.

Two stats have no cap today:

| Stat | Today | Provisional cap | Reason |
|---|---|---|---|
| `luck` | none (base 0) | −10 to 30 | Luck multiplies the weight of lucky entries in the runtime tables (weight × (1 + luck × entry luck)); negative luck is read as 0 there. Every luck source held at once today is about 9.5; 30 is three times that, so rare rewards dominate but every table still rolls. Serendipity already caps its own chance at 60% |
| `reach` | none (base 4 blocks) | 1 to 24 blocks | Reach is the length of the placing raycast and of the blade and beam strikes. Every reach source held today gives 12; 24 is six times the base, longer than a room, and the raycast stops at the first solid block anyway. The floor of 1 keeps placing possible |

The caps that exist stay as they are; each was set for a reason (HUD space for hearts, physics for speed and jump, switches at 1). With stacking by default, these are the ones a run will reach first, for the owner to raise if they feel short: `airJumps` 3, `maxHearts` 12, `carry` 9, `moveSpeed` 3, `jump` 5, `fireRate` 30, `lavaWalk` 6, `magnet` 8, `bombRadius` 8.

**One gap to close:** a `final` modifier is applied after the clamp, so a final value can pass a cap. The cap is applied after the final layer too.

Things that are not stats (bombs, keys, hearts filled, drink stacks) keep their own limits and are not part of this table.

## What to test

- Every stackable practice gained three times passes the item harness: no error, no NaN, every stat inside its cap.
- The `mul` rule: ×2 held three times reads ×4; ×0.7 held twice reads ×0.49.
- A `stackable: false` practice is never drawn again once held; a stackable one is.
- The same seed reserves the same pedestals as before the change.
- The dead-copies list is printed by the item tests.
- Old saves: copies already held restore as they are; the pool state of a saved run is read with the new rule (a taken stackable is put back in the pools on restore).

## Open questions

1. The `mul` rule changes what the owner saw in test mode: two copies of fire rate ×2 give ×3, not ×4. Confirm.
2. The list of practices that must not stack (`stackable: false`), one by one.
3. A practice whose next copy would add nothing leaves the pools by itself. Keep it, or let the owner mark those too?
4. Raise any existing cap now (hearts, air jumps, carry), or wait for play?
