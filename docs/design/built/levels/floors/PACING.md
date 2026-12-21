# Pacing of the deep circles (built)

Up: [floors](README.md) · quiet rooms, crossings and Listeners on the random floors (issue #488).

**Status.** Built and on: `GEN_VERSION` is `QUIET_DEEP_GENERATION` (64) in `src/core/seed.ts` (the owner's ruling). It changes floors 6 to 9 for every seed, so the seed pins were re-recorded for generation 64 (`tests/rng.test.ts`, `tests/save-fingerprint.test.ts`) and runs saved at generation 63 are unsupported (no Continue; they wait behind the replace question). Generation 63 and older build none of it (`tests/deep-pacing.test.ts`).

## Why

Floors 8 and 9 are the widest of the [pyramid](PYRAMID.md) (30 to 40 rooms), and before this every normal room on them held projections. A walk from the start to the boss was a chain of fights, often six to nine in a row, with nothing to break it but a treasure room at the end of a branch. The deep floors keep no vault, so the quiet room that a vault left (see `planDungeon`) still fought. Presences were rare: the Listener lived only on the Tree floors, and the random floors had only the once-per-run messengers.

## What a player meets

- **Quiet rooms (floors 8 and 9).** No walk from the start meets more than three fighting rooms in a row (`LevelDef.calm`, 3 on floors 8 and 9). The fourth normal room on the way holds no projections: its doors stand open, and it always holds a chest (free or locked, by the chest table), so it is a breath, a find and a choice in one. Boss and challenge rooms always fight and are never made quiet.
- **Crossings.** Every other quiet room (the first, the third…) takes a room template that needs building (`needsBuilding`): a trench to bridge, a wall to break or climb, a lava river to dam. It is the floor's building puzzle with no fight in it, a traversal room rather than an arena, with the chest as its reward.
- **A Listener on every random floor (6 to 9).** As on the Tree floors, one quiet normal room of the floor holds a Listener ([LISTENER](../../presences/LISTENER.md)). On floors 8 and 9 it takes one of the quiet rooms; on 6 and 7, which have none, it clears a normal room's roster as on the Tree floors. The messengers (Trickster, Echo, Elder, Cartographer, Child) keep their floors and still prefer a quiet room, so on floors 8 and 9 they land in one.

## How it is chosen

`quietRoomsIn(rr, k, plan)` in `src/world/floor.ts` reads only the plan, with no draw: a breadth-first walk from the start counts the fights since the last calm room, and a normal room that would pass `calm` turns quiet and resets the count. The Wanderer's room counts as calm. The same list drives the template pick (`fitTemplates`: crossings draw only from building templates that fit, from the room's own layout fork) and the carve (`carveFloorInto`: no roster, the room's chest roll always succeeds, with the same draws). The Listener is placed by `placePresences` with its `deepListeners` switch.

## Measured (40 seeds)

The numbers of the issue's report, from 40 seeds (`root = 13 + 7919 i`), per floor, as an average per seed: Presences met, quiet normal rooms with no Presence, and the longest run of fighting rooms on a walk from the start.

| Floor | Presences before → after | Quiet rooms before → after | Longest fight run before → after |
|---|---|---|---|
| 6 | 0.85 → 1.85 | 2.15 → 1.30 | 4.1 (max 7) → 4.0 (max 7) |
| 7 | 0.55 → 1.55 | 3.00 → 2.15 | 5.5 (max 8) → 5.5 (max 8) |
| 8 | 0.68 → 1.68 | 3.67 → 7.63 | 6.1 (max 9) → 3.0 (max 4) |
| 9 | 0.78 → 1.77 | 4.28 → 9.22 | 7.1 (max 10) → 3.0 (max 4) |

Floors 1 to 5 measure the same at both generations. A run of 4 after the change is a boss or challenge room after three fights: they always fight. Fighting rooms per seed on floor 8 went from 24.3 to 19.3, on floor 9 from 30.0 to 24.1. On floors 6 and 7 the Listener takes a quiet room when there is one, so the quiet column drops by the Listener's room.

## What is left

- A floor's quiet rooms are found on a breadth-first walk; a loop in the plan could still offer a longer run on another route (the plans of the random floors have no loops today).
- Environmental rooms (a room built around one element interaction with no fight) and optional discoveries beyond the chest (a hidden wall, a secret) are not part of this pass.
- Floors 6 and 7 keep their pacing; only their Listener is new.
