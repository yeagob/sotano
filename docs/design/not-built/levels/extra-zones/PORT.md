[Outer destinations](README.md) · [Current eastern sea](../../../built/levels/OUTER-VOID.md) · [Issue #665](https://github.com/yeagob/sotano/issues/665)

# The port: eight homes and a living reef

**Candidate for the new exterior generation, not a production feature.** The previous generator's village, seed anchor and saved worlds are not retrofitted.

## What the visitor does

Approach the same harbour from the sea, climb the steps at the landing, and take the long dry boardwalk between two rows of four stilt houses. Their three-block-wide doorways open toward the boardwalk; none needs a key to enter. The old centre is clear for arrival and the little rowboat sits beside the T-shaped dock.

Each house has a berth: a pale pillow and two blanket blocks tucked against one wall. The other side shows what someone does there: a drying rack, a carpenter's bench, a brick kiln or a pair of clumps in planting soil. These four workplaces repeat on opposite sides in a different order. Timber frames, low gables, windows and an open middle aisle let visitors read the interior from the front door. The structures use the game's existing material palette. Beds and work furniture are scenery, not new crafting or sleep interactions.

**One chest per house, eight total.** Every chest stands inside on a dry supported tile; entry, approach and overhead clearance do not require mining, swimming or moving furniture. Four locks cost one key, two cost two and two cost three. Opening one uses the ordinary keyed-chest interaction and reward rules; there are no free exterior chests. The bedding has a low mattress seam, a stitched blanket band and a raised pale pillow. Each finish disappears with its supporting block. The positions and IDs are fixed relative to the village, not to the order in which chunks load.

## What lives below the landing

Two reefs sit off either side of the landing. A broad, flat ray patrols each reef; at most one is active at a time. A swimmer who comes close sees it turn, swell and throw a few bubbles and hears the warning. After 0.65 seconds it commits to that spot, not to a homing turn. Move aside, break line of sight behind a solid pier footing, or climb out; it rests between charges. A blocked sightline cancels its approach/strike. When frozen it cannot move or attack, its hit flash fades, and it must warn again after thawing. A hit deals four damage points before the normal contact modifiers and invulnerability. A negative intention can hurt it. It follows the shared creature rules: exhausting its health by player harm can kill it, while environmental harm may send it into hiding. Either outcome clears that reef for this run, including after a reload. The ray has no dedicated loot table and defeating it does not unlock the village, a dungeon room or an achievement.

The ray will not attack a wader, leap out of the water or follow someone through a pier, onto land or into a house. Water means **real water between the natural seabed and sea level in the eastern sea biome**. Inland lakes, water placed above land, underground water, the Sky and the room sandbox do not count. It costs no terrain probes away from its two homes, and releases its actor when the player leaves or changes realm. Only the spent reef IDs (0 and 1) persist once a ray retreats. Its current position, animation, and unfinished combat are local to the visit. A new run repopulates both reefs; a Continue never refills a collected house chest. No dedicated music track; the sea keeps its existing music, and the warning uses a short spatial cue.

## Freediving (Apnea)

The Wave Gate steps out from the eastern boardwalk: a stone breaker curls over a square of open water. The optional Body practice sits seven blocks below sea level directly under its centreline, in a small flooded cave. Jump into the gap, follow the pale marks on the roof out to its end, sink under the pale arch, then turn back below the stone. The roof keeps a straight dive from bypassing the cave. You can turn around early and surface in open water at any time before you go beneath it. There is no need to defeat the ray. Its fixed source ID is `port:freediving`, and the ordinary reward and save system should remember the pickup once. No dungeon pool, branch, shop, Echo, or achievement grants it.

`freediving` multiplies breath capacity by four: ordinarily **8 to 32 seconds**, alongside other breath modifiers, subject to the existing 120-second cap. The qualifying practice pickup immediately fills the new capacity, even on the last seconds of an ordinary breath. It happens once on collection, not every time the save is restored. The trip out goes through the same wide passage; hold jump to rise once outside the mouth. The underwater blue remains but the water fog distance increases from **10 to 24 blocks**. It does not change movement, collision, lava, air, damage or the drowning interval. Existing saves without this expanded port should not gain a pickup somewhere else.

## QA before promotion

- Load a fresh generation and walk from the port test-bench anchor to all eight houses. Confirm doors, berths and work corners are readable; verify the boat remains beside the landing.
- Approach a house chest without a key, then with precisely its cost. Confirm one reward and the same opened chest after Continue. Repeat for 1, 2 and 3 keys. Verify old-generation worlds still show the old village.
- Walk on the dock without damage. Dive beside a reef, dodge the warned charge, let one connect and fire a negative intention back. Verify the ray cannot emerge from the water, cross a post or follow onto land.
- First dive: enter through the Wave Gate and reach Freediving with less than 1.5 s remaining from the base 8. Upon pickup verify the reserve is full (32 s at base); follow the same route out and surface safely. Verify water fog 10/24, and that Continue does not duplicate the practice.
- Run `node scripts/port-freediving-check.mjs` against the integrated client. It drives ordinary movement through the flooded corridor with the registered reward, checks instant refill and exit, writes a local test save, and clicks Continue in a disposable browser. `--artwork-only` only captures the exterior and interior for review.
- `node scripts/port-continue-check.mjs` uses a normal seeded world and a real IndexedDB checkpoint. Acknowledge the practice card, defeat the north ray with negative intentions, take the realm-exit cleanup path in the same frame and save. Reload, press **Continue**, and check that the north reef stays empty, the south ray still appears, the practice has no second pickup and breath capacity is still 32 seconds.
- No new achievements, new controls or changes to the old discovery/music anchor. See `tests/port-village.test.ts`, `tests/harbour-ray.test.ts`, and the recorded integration check `scripts/port-village-check.mjs`.
