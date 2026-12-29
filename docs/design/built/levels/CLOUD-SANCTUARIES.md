# The cloud sanctuaries (generation 57)

The first cloud above the tree is Panda’s sanctuary. There is no tower trunk or connecting interior. The flight ends at the original Sun. From below, the next island is genuinely absent, not a floor hidden by fog.

| Order | Sanctuary | Landmark |
| --- | --- | --- |
| 1 | Panda | Cloud terraces frame the bamboo seat and climbing stalks. |
| 2 | Koala | Tall trunks and cloud knots spiral to the Fork. |
| 3 | Elephant | Stepped rings and tusks inside a faceted cloud basin. |
| 4 | Lion | The spiral still turns around its thorns. |
| 5 | Horse | The open cloud paddock retains its fence posts. |

## Unlocking the climb

Only the current and previously revealed islands have solid voxels, actors, nests or walkable routes. Befriending the current guardian materialises a seven-block-wide switchback cloud staircase and the next sanctuary. The guardian’s own practice appears at rest on the turning landing halfway up each staircase; it does not fly off the platform. The Elephant’s victory joins the top of the original tusk route to the basin’s north balcony and reveals a five-block-wide inner stair from the north-west edge of the central mesa to the same departing stair (#1356). Nine one-block rises, each two blocks deep, provide a continuous route using ordinary ground jumps; the last landing is level with the original staircase. Three air cells above each inner tread clear the underside of the newly revealed Lion island without cutting its walking surface. Before victory the basin and its platforms are unchanged. The fifth victory reveals the original seeded Totality chain: the approach connects to its first platform; checkpoints, the last jump, the five-allies requirement and the Sun do not change. The stairs are natural solid cloud, not player edits, and allow Journey. The sky's no-harm laws remain in effect. There is no multiplayer in this encounter.

## Elephant: the turning tide

The basin starts dry. At the second combat phase (320 of the Elephant's 960 positive hit points), it fills over the terraces. The surface stops below the rim; the four rim balconies offer air. The water is a real element sampled by swimming, breath and camera fog. It does not spread into other floors, even when the scenery is edited. The guardian still uses its own underwater hindrances, chase and positive-hit rules. The arena drains on a win or when you leave it; returning to an ongoing second phase raises the water again. Reloading an unfinished duel starts it dry, without carrying attack timers or water into the new encounter.

## Saves

Generation 58 (the top alembic, issue #379) keeps this sky unchanged. Generation 57 codes and saves are no longer replayed: a code opens as a new code.

**Older runs wake here (proposed, #1283).** A saved run of any older generation opens on the current revealed island, or on Panda's when nothing is won yet, above the current world. The guardian and its followers stay still until the player moves two blocks away or touches the guardian. The waking place faces the landmark: a high terrace before the Panda's seat, a trunk's top level with the Koala's Fork, the board over the Elephant's basin, the stair's landing before the Lion's rock, and the edge of the Horse's meadow. Stepping off any island leads down to the crown, as always. The rules are in [RUN-SAVE §9.4](../../not-built/progression/RUN-SAVE.md).

Generation 57 inherits generation 56’s entire coast (wooden shore path, moored skiff, deep dive, wildlife and sunset). Generation 57 stores a prefix of victories and claimed guardian gifts with the existing safe body checkpoint; Continue is **not** a mid-attack rewind. Continue first restores that safe dungeon position. Re-entering the sky takes you to the current revealed island; allies and stairs, including the Elephant’s inner exit, are reconstructed without victory callbacks. The inner exit changes only the earned post-victory world, not the initial seed or saved positions; no generation or save-format change is needed. A previously saved Koala-first victory keeps the historical order for that run; a run with no saved sky wins starts at Panda. An unclaimed guardian gift reappears on its own mid-stair landing; one already collected is not emitted again. Fixed towers retain their original seat rewards. Only the confirmed guardian gift is added to the checkpoint inventory and marked taken. Other pickups, chests and practice changes roll back together to that checkpoint. These updates never write to a different run, a protected newer save, or a debug session.

Developer check: `node scripts/cloud-sanctuaries-check.mjs` enters a seeded Chromium run, triggers the first two victories, checks the Elephant's phase transition and player breath, and writes screenshots into the local recordings workspace. `tests/cloud-sanctuaries.test.ts` also exercises the original Sun threshold after all five victories.
