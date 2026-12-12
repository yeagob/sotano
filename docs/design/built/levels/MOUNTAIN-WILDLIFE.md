# Mountain wildlife (issue #697)

The climb has two native territorial projections outside the temple: **Cabra montés / Mountain goat** and **Águila real / Golden eagle**. Their territories belong to the mountain biome and follow the temple toward the tree in either world orientation. They live on its exposed shoulders from the lower approach to the summit. Nothing closes a door or asks the player to defeat them to reach the temple. They never spawn on the temple stairs or in the Cielo realm. These are not the Cielo guardians or their herds.

## Twenty-two local territories, not a new generation

Eleven homes of each species flank the climb and the outer shoulders at roughly 40–170 blocks from the temple centre. All fourteen existing homes retain their IDs; eight additional homes cover the opposite foothill, ascent and upper shoulders. The gate and all four aprons have a clear margin. The game checks natural grade, actual edited support, open air and the biome before spawning. At most four homes can be live. A newly approached home can replace an idle resident only when at least eight blocks nearer; active attacks are not displaced. Distant terrain allocates no actors and makes no live collision reads. The standard materialisation eases into view outside a five-block player exclusion radius.

No existing seed, material, voxel, architecture, reward, portal, spawn stream, dungeon room or obstacle changes. G50–51 keep the original shrine and terrain but now also stream wildlife; later worlds retain their positions and geography. The foothills are eligible from surface height, not only above the first eight blocks. The optional save field records only allied or released outcomes at stable homes; generic realm or room cleanup cannot record an ally as released. Older snapshots still load.

## Cabra montés

Warm grey/brown fur, pale muzzle, a beard, cloven hooves and backward-curving horns, with independent hoof gait. The belly and saddle join the torso without coplanar faces. It stays on its ledge and scrapes gravel, lights its eyes and lowers its horns for about 0.84 seconds before locking into a straight run. One clean collision costs four damage points before existing defenses (half a heart) and applies an upward and horizontal impulse using the player's real gravity and collision. On a safe path the horizontal impulse is 31.25 blocks/sec instead of 7.25 while the upward impulse stays at 7.5. Near a severe drop the old horizontal force is retained.

The goat needs at least 3.5 blocks to start its tell; if crowded before it arms, it walks away to make room. It cannot change the run direction after the tell, charge through rock or continue charging in mid-air. It takes over three seconds to recover. A stepped terrain scan and shared ram interval protect against overlaps and being repeatedly flung off the same ledge.

## Águila real

A dark, gold-necked eagle with a hooked beak, fan tail and recognizable divided flight feathers. It circles with broad wings above the contour rather than standing on the terrain. It alternates two attacks, separated by a recovery flight.

- **Wing gust.** The eagle approaches to five or six blocks and gives a rising call before its **2.5 s** channel. One seeded 50/50 draw per warning sets the wind for the whole attack: pale outward streaks announce a push, gold inward streaks a pull. The force stays radial to the bird, attenuates before drops in the actual force direction, and stops pulling inside the talons. While it sees you it follows a delayed bearing (0.42 s): at most 33°/s, no further than 45° to either side. It can drift after you at 1.65 blocks/s; a fast sidestep or cover still breaks the wind. It adds no damage and cannot stack with another eagle stream on the same frame.
- **Dive.** From farther out and above, the eagle warns with a sharper call and folds its wings. It banks toward a lagged sighting (0.19 s smoothing), turning at most 49°/s, for up to the first 0.46 s. Within 4.5 blocks, when sight breaks, or after that time, its direction locks for the rest of the pass. It cannot double back or follow a late sidestep; it hits at most once for four points before defenses, and shoves at the original 7.25 blocks/sec rather than the goat's new force. After either attack it breaks away toward a perch in open air, approximately eight blocks above the terrain/player, before returning for the next run.

The normal soft environmental mountain breeze still has no forces. Neither attack writes terrain; they stop when the actor converts, is released, or leaves its realm.

## Choice and validation

Holding **Faith / Fe** makes the still-living goats and eagles allied, including those streamed later; already released animals remain released. The ability is reconciled from the held practice after Continue. They use the normal positive/negative projection bar, so either can become an ally or dissolve, including ordinary weapons and the normal friendly-fire reversal. Allies continue their home patrol and do not initiate attacks. Recorded territory outcomes survive Continue and leaving the area. Tests exercise occlusion, edge safety, the delayed follow and dodgeable committed trajectory, and placement across both orientations and twelve seeds/world versions. See `tests/mountain-wildlife.test.ts` and the existing summit path tests. Gameplay capture and the browser checkpoint regression validate the game-facing implementation, not just the isolated trainer.
