# Bomb practices

Up: [all practices](README.md) · [built design](../../README.md)

Four practices that change what your own bombs and missiles do: Let It Out in Time (emotion), Controlled Burn (will), Receiving Insight (mind) and Serendipity (emotion). Issue #110, section 5. The bomb is "bomb" in the game (the vocabulary's word, [VOCABULARY](../story/VOCABULARY.md)); a missile is a bomb launched by [Dr. Launcher](milagros/DR-LAUNCHER.md).

All four are found in treasure rooms (weight 1). They have a positive outcome in every case: each one only adds, and none hurts you more than a plain bomb does.

## What they react to

Every hook here listens to one event, `bombBlast`, which the game emits **only** for an explosion of a bomb or a missile owned by the player:

| Blast | Emitted | Polarity |
|---|---|---|
| A bomb you placed, going off (`source` `bomb`) | yes, after its blocks and actors were hit | negative |
| A missile you launched, ending on a block or an actor (`source` `missile`) | yes | negative |
| A white bomb or a positive missile: a love explosion (`source` `bomb` or `missile`) | yes, after it mended what it touches | positive |
| A volatile cube (Symbolic Act), an enemy's burst, another item's `explode` | **no** | |

So a blast of Symbolic Act's volatile cube is never a bomb blast, and the practices cannot chain with it. The event carries `x, y, z`, the real `radius`, the `polarity` and `source`, and `acted`: the ids of the practices that already acted on this blast. A practice held twice acts once per blast (its stats still stack).

Effects that could explode a bomb again (fire that reaches a loose bomb) run at the end of the frame (`api.defer`); a bomb caught in the fire goes off as its own blast, and the fire is finite (it burns the flammable blocks away), so the chain ends.

## 1. Let It Out in Time (`pressurevalve`)

- Heart, emotion, quality 2, treasure, four copies maximum.
- First copy gives three bombs and +50% blast radius and power (negative damage/positive healing). Each further copy gives three bombs and adds 25 percentage points: total +50/+75/+100/+125%. Same-practice multipliers add, not compound.
- Equipped bomb power controls damage/repair to blocks, and damage/healing/conversion of actors in both polarities. Existing negative self-damage is not increased; no new self-damage behavior. Positive bombs heal the player at the equipped power. The proposed person-and-bomb icon awaits visual approval.

## 2. Gather Around the Fire (`controlledburn`)

- **Meaning:** fire gives warmth and light and brings people together; it must be tended.
- **Path:** will. Tags: will, explosive, bomb, fire. Quality 2. Pools: treasure 1. Non-stackable.
- **Effect:** a negative bomb or missile leaves a two-block-wide annulus of normal temporary fire just outside the blast radius, on supported ground. It does not depend on the ground being flammable; the crater interior is not filled. Existing fluids and solid blocks are not replaced. As before, flammable blocks within the blast radius can ignite.
- **Immunity:** a local fire shield lasts eight seconds within the blast radius plus four blocks. Lava is not covered.
- **Polarity:** a positive bomb or missile heals the player and wounded friendly actors up to two blocks farther, at the same strength. The usual inner hit still happens once. The extra range does not extend persuasion, growth, deity interactions, block mending, lava cooling, or other bomb practices. Positive blasts do not ignite fire or grant a shield.
- **Damage:** there is no separate +4 instant damage; fire uses the normal element damage path and burns out normally.
- **Boundaries:** fire can be placed in the stored voxel volume. Streamed outer terrain currently does not support storing or simulating element cells, so no ring is placed beyond it.

## 3. Receiving Insight (`boltfromtheblue`)

- **Meaning:** insight strikes all at once and lights everything around it. Inspired by the sudden flash of insight (the "aha" of Gestalt psychology).
- **Chakra:** Crown. Body: mind. Tags: crown, mind, explosive, bomb, lightning. Quality 3. Pools: treasure 1.
- **Effect:** one ray per distinct eligible projection, nearest first, within the real blast radius plus 3 blocks. Base: four targets, force 6. A second copy adds two targets and two force per ray (6 × 8). At most two copies can be held: with two, it leaves every pool until one is lost. The deferred volley still runs just once per blast.
- **Polarity:** the bomb carries its polarity even after switching hands. Red rays deal damage to hostiles; white rays advance conversion by the same force or heal a wounded allied projection by half that force, without exceeding its maximum. The direct love blast remains separate (+8 or +4 respectively).
- **Second copy, seen:** every ray is thicker, lasts 0.55 s instead of 0.36 s and forks four times into smaller rays of its colour (`insightRay`). Only the look: targets, damage and healing come from the numbers above.
- **No targets:** four lateral rays and a brief light burst; six branched rays with two copies. No extra hit, healing, terrain effect or explosion. The strokes use the existing particle mesh and burst light budget.

**Icon:** the sun at the centre sends four lightning bolts along the cardinal directions.

## 4. Be Open to the Unexpected (`serendipity`)

- **Meaning:** Stay open, and what you were not looking for may find you.
- **Chakra/body:** Crown, emotion. Quality 2, treasure, one copy only. Clover icon unchanged.
- **Effect:** +1 luck; on successful ground resource collection, roll 10% + 5 percentage points per nonnegative current luck, capped at 50%. Spawn an identical pickup beside the original.
- **Mechanics:** `groundPickupCollected` fires only for real collected keys, bombs, hearts, projection parts, flasks (including meals). Not practices, loose cubes, direct inventory grants, or refused pickups. Original and generated carried objects retain a spent mark through drops and saves; no recursive duplication. Previous blast-drop hook removed.

## Decisions taken without the owner

- **Fire shield instead of a fire tag:** the shield is local and temporary; see Gather Around the Fire.
- **Once per blast per practice:** the owner's text says "a chance per blast" and "one key, bomb or heart". Duplicates of one practice would otherwise each roll and each burn. The `acted` set makes each practice act once per blast; its stats still stack, as every stat does.
- **Love blasts count for Receiving Insight:** their existing effects and radii are unchanged by Gather Around the Fire.
- **Damage source of Gather Around the Fire:** normal fire element damage, with no separate +4 pulse.
- **Receiving Insight's radius:** the search radius is the blast's real radius (after every hook on `explosion`) plus 3, measured from the centre to each projection's middle.

## Open for the owner

- Recipes for the crafting table (rule 14, once issue #112 is resolved): none of the four has one yet. Their tiers would ask for a potion or several for quality 3 (Receiving Insight) and a monster part for the quality 2 ones.
- Receiving Insight is “Bajar información” in Spanish (#978).
