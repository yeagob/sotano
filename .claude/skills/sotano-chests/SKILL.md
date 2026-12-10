---
name: sotano-chests
description: Use when adding, modifying or placing chests, their locks, facing, rewards or persistence in The Roots.
---

# Chests

Read `docs/design/built/chests/CHESTS.md` and `docs/architecture/RNG.md` before changes. A chest is an unbreakable voxel plus a separate model. Pedestal chests reserve a practice; normal and outer free-standing chests draw loot; Roots tutorial and Boundary chests have special opening rules. Never replace fixed rewards with random loot.

Lock costs and tables are defined in `src/content/tables/chests.ts`; the visual padlock carries 1–3 keyholes (zero means free). `src/game/chest-draws.ts` owns contents, flask chances and the bounded keyed bonus. Chests with no practice have 10/15/20/25% flask chance by 0/1/2/3 original keys; with a practice, 10%. Without a flask, one exclusive keyed bonus lane may add a practice or blood heart. Its coordinate fork must not perturb the base loot stream. Check the source rather than copying figures into new tables.

Room and pedestal chests originate in `src/world/floor.ts`, surface anchors in `src/world/outer-landmark.ts` and each landmark plan. Keep positions, stable IDs, opened-state serialization and seeded draws compatible with existing runs. Display orientation is computed in `src/game/chest-facing.ts`: favor a front with two blocks of clear air, then alignment to the nearest room door or landmark entrance, with hinge clearance as a smaller preference. When back clearance is blocked, use the existing tight lid animation. An entirely enclosed chest has a deterministic fallback; never destroy blocks to orient it. For new layouts make at least one front reachable from the entry and test it.

Run `tests/chest-facing.test.ts`, `tests/chest-faces.test.ts`, `tests/chest-realm.test.ts`, relevant exterior geometry and save tests, typecheck and changelog. Exercise at least one locked room chest and each exterior landmark in-game, including Continue and keyboard/touch, and inspect keyholes from the approach. Report untested layouts or performance honestly.
