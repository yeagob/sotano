[Outer destinations](README.md) · [Current eastern sea](../../../built/levels/OUTER-VOID.md) · [Issue #665](https://github.com/yeagob/sotano/issues/665)

# The port: eight homes and a living reef

**Candidate for the new exterior generation, not a production feature.** The previous generator's village, seed anchor and saved worlds are not retrofitted.

## What the visitor does

Approach the same harbour from the sea, climb the steps at the landing, and take the long dry boardwalk between two rows of four stilt houses. Their three-block-wide doorways open toward the boardwalk; none needs a key to enter. The old centre is clear for arrival and the little rowboat sits beside the T-shaped dock.

Each house has a berth: a pale pillow and two blanket blocks tucked against one wall. The other side shows what someone does there: a drying rack, a carpenter's bench, a brick kiln or a pair of clumps in planting soil. These four workplaces repeat on opposite sides in a different order. Timber frames, low gables, windows and an open middle aisle let visitors read the interior from the front door. The structures use the game's existing material palette. Beds and work furniture are scenery, not new crafting or sleep interactions.

**One chest per house, eight total.** Every chest stands inside on a dry supported tile; entry, approach and overhead clearance do not require mining, swimming or moving furniture. Four locks cost one key, two cost two and two cost three. Opening one uses the ordinary keyed-chest interaction and reward rules; there are no free exterior chests. The bedding has a low mattress seam, a stitched blanket band and a raised pale pillow. Each finish disappears with its supporting block. The positions and IDs are fixed relative to the village, not to the order in which chunks load.

## What lives below the landing

Two reefs sit off either side of the landing. A broad, flat ray patrols each reef; at most one is active at a time. A swimmer who comes close sees it turn, swell and throw a few bubbles and hears the warning. After 0.65 seconds it commits to that spot, not to a homing turn. Move aside or climb out; it rests between charges. A hit deals four damage points before the normal contact modifiers and invulnerability. A negative intention can hurt it; once its life is exhausted it retreats from that reef for the running session. There is no loot and no change to the village, dungeon rooms or achievements when it retreats.

The ray will not attack a wader, leap out of the water or follow someone through a pier, onto land or into a house. Water means **real water between the natural seabed and sea level in the eastern sea biome**. Inland lakes, water placed above land, underground water, the Sky and the room sandbox do not count. It costs no terrain probes away from its two homes, and releases its actor when the player leaves or changes realm. Its position and retreat state are transient; loading a run can restore the reef encounter, but must never refill a collected house chest. No dedicated music track; the sea keeps its existing music, and the warning uses a short spatial cue.

## QA before promotion

- Load a fresh generation and walk from the port test-bench anchor to all eight houses. Confirm doors, berths and work corners are readable; verify the boat remains beside the landing.
- Approach a house chest without a key, then with precisely its cost. Confirm one reward and the same opened chest after Continue. Repeat for 1, 2 and 3 keys. Verify old-generation worlds still show the old village.
- Walk on the dock without damage. Dive beside a reef, dodge the warned charge, let one connect and fire a negative intention back. Verify the ray cannot emerge from the water, cross a post or follow onto land.
- No new achievements, new controls or changes to the old discovery/music anchor. See `tests/port-village.test.ts`, `tests/harbour-ray.test.ts`, and the recorded integration check `scripts/port-village-check.mjs`.
