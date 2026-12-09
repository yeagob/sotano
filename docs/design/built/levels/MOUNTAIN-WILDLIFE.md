# Mountain wildlife (issue #697)

The climb has two native territorial projections outside the temple: **Cabra montés / Mountain goat** and **Águila real / Golden eagle**. Their territories belong to the mountain biome and follow the temple toward the tree in either world orientation. They live on its exposed shoulders from the lower approach to the summit. Nothing closes a door or asks the player to defeat them to reach the temple. Goats never appear on the stairs, in the landmark footprint, or in the Cielo realm. These are not the Cielo guardians or their herds.

## Eight small territories, not a new generation

Four alternating pairs flank the inward arc at roughly 40–132 blocks from the temple centre. The gate and all four aprons have a clear margin. The game checks natural grade, actual edited support, open air and the biome before spawning. Only the three nearest homes can be live; distant terrain allocates no actors and makes no live collision reads. No existing seed, material, voxel, architecture, reward, portal, spawn stream, dungeon room or obstacle changes. G50–51 keep the original shrine and no new fauna. Continued worlds with the modern temple retain their positions and geography. The optional save field contains only an allied or released result at each stable home; missing outcomes are treated as not encountered, in-flight attacks are not serialized, and older snapshots still load.

## Cabra montés

Warm grey/brown fur, pale muzzle, a beard, cloven hooves and backward-curving horns, with independent hoof gait. It stays on its ledge and scrapes gravel, lights its eyes and lowers its horns for about 0.84 seconds before locking into a straight run. One clean collision costs four damage points before existing defenses (half a heart) and applies an upward and horizontal impulse using the player's real gravity and collision. It cannot change the run direction after the tell, charge through rock or continue charging in mid-air. It takes over three seconds to recover. Edge-aware horizontal attenuation and a shared shove interval protect against overlaps and being repeatedly flung off the same ledge.

## Águila real

A dark, gold-necked eagle with a hooked beak, fan tail and recognizable divided flight feathers. It circles with broad wings above the contour rather than standing on the terrain. A rising call and gathered wings give about a second of warning. The next downbeat sends a readable wave of cold streaks down the fixed direction, with a matching spatial rush. The wave comes from the bird, expands as it travels, stops at rock, can be stepped aside from and can only push once. It does not damage the player or modify rock. The normal soft environmental mountain breeze still has no forces.

## Choice and validation

They use the normal positive/negative projection bar, so either can become an ally or dissolve, including ordinary weapons and the normal friendly-fire reversal. Allies continue their home patrol and do not initiate attacks. Recorded territory outcomes survive Continue and leaving the area. Voxel and ray tests exercise occlusion, edge safety, half-heart base damage and independent wind; placement samples both orientations and twelve seeds/world versions. See `tests/mountain-wildlife.test.ts` and the existing summit path tests. Gameplay capture and the browser checkpoint regression validate the game-facing implementation, not just the isolated trainer.

