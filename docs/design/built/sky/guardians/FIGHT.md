# How the guardians fight: the shield, the smile, the warnings and the front (built, proposed)

Up: [The guardians of the sky (built)](README.md)

Proposed in issue #1283 and waiting for the owner's review. What the five deities share since then: a shield that stops a negative intention, a warm answer to a positive one, a clear warning before every attack, and a wish to attack from in front of the player. Hits to win, what attacks do, rewards, words and saves are unchanged.

## The shield

- A negative intention, stroke, beam, missile or bomb never reaches the body. It stops at a shield about 1.7 blocks in front of it, on the side it comes from.
- The shield is a curved lattice of six-sided plates: dark cold-blue rims and pale panes. It opens at the point of contact, a ripple crosses it, and it fades about half a second after the last touch. No plate flashes more than three times a second.
- The projectile ends there with its own sparks. A melee stroke and the beam are cut at the shield. A negative blast lights the side that faces it.
- Nothing else changes: no hit, no harm, no change of side. The two hints about good intentions still show ([TOUCH](../laws/TOUCH.md)).
- Positive and allied intentions pass through. Minions have no shield: a negative touch on them is still a puff.

## The positive touch

It lands on the body and adds its effective force to the alliance (see [Alliance force](README.md#alliance-force-1357)). A soft gold bloom opens at the spot with a few motes, the gold mark stays, and the animal smiles for a moment. Touches that land close together feed one bloom, so many hits a second give a steady glow and not a flicker. The body no longer flashes in one flat colour.

## Warnings

Every attack is posed by the body for its whole warning, which is never shorter than before: 1.4 s for the Panda, 1.2 the Koala, 1.1 the Elephant, 1.0 the Lion and 0.9 the Horse, with 0.2 s more for some drains and 0.5 s more for some captures. When the attack has a place, the world shows it too. "Motes" are drawn from `src/sky/creatures/signs.ts`; "own mark" is the mark that the attack already had.

| Deity | Attack | Body | In the world |
|---|---|---|---|
| Panda | Bamboo toss | lifts an arm | own mark on the landing cells |
| | Heavy press | presses down | own mark on the band |
| | Sit-down | shifts its weight | own mark on the cells that sink |
| | Yawn | opens its mouth | own ring |
| | Playful shove | draws a paw back | own arc |
| | Thicket | taps | own mark along the line |
| | Slow chew (+0.2 s) | chews | own ring round the player |
| | Peekaboo (+0.2 s) | covers its eyes | own marks on the hidden and seen places |
| | Tumble (+0.2 s) | tucks in | own line |
| | Cradle (+0.5 s) | opens an arm | own ring that shrinks |
| Koala | Let-go | taps the branch | motes round the feet |
| | Leaf drop | shakes | motes on the circle where the leaves fall |
| | Scent mark | rubs its chest | motes round the player |
| | Eucalyptus haze | chews | motes on the circle |
| | Hug | opens its arms | motes round the cell |
| | Joey ride | tips its head | motes on the cell |
| | Bellow | swells its chest | motes round the Fork, where the ring starts |
| | Sleepy sigh | breathes in | motes from the koala to the player |
| | Lullaby | sways | motes round the player |
| | Hold fast | opens its arms | motes on the circle that closes |
| Elephant | Trunk spray | curls the trunk up | own motes at the channel's head |
| | Trunk swat | swings the trunk back | motes from the elephant to the player |
| | Mud wallow | blows | motes on the patch |
| | Dust bath (+0.2 s) | sweeps | own ring |
| | Memory stone | lifts a stone | own ring where it lands |
| | Ear fan | beats its ears | motes from the elephant to the player |
| | Low rumble (+0.2 s) | presses the ground | own ring on the terrace |
| | Trumpet | raises the trunk | motes round the axis, where the ring starts |
| | Heavy water (+0.2 s) | lowers its head | own mark along the bed |
| | Trunk lift (+0.5 s) | reaches out | own ring |
| Lion | Roar | lifts its mane and opens its mouth | motes under the lion, where the ring starts |
| | Crosswind | lashes its tail | motes round the player |
| | Long grass | sinks | motes on the patch |
| | Pounce | crouches | motes where it lands |
| | Scrape | rakes the air | motes round the player |
| | Dusk call | fills its chest | motes round the first ring |
| | Mane flare | fluffs its mane | motes from the lion to the player |
| | Noon sun (+0.2 s) | yawns | own shimmer on the sunlit cells |
| | Scruff hold | crouches | motes on the circle that closes |
| Horse | Rear and stamp | rears | motes on the circle of the stamp |
| | Tail gust | swishes | motes from the horse to the player |
| | Dust roll | rolls | motes on the patch |
| | Send the herd | calls | none: it has no place, the herd is the sign |
| | Snort (+0.2 s) | flares its nostrils | own cone |
| | Leap and land | crouches | motes on the landing mark |
| | Mane shake | shakes | motes round the horse |
| | Gallop line (+0.2 s) | paws the ground | own line |
| | Whinny wave | whinnies | motes along the runs ahead |
| | Herd panic (+0.2 s) | trembles | own motes at the player's feet |
| | Snaking (+0.5 s) | snakes its neck | own circle |

The dive that the first four deities share warns with its own pose and lands in front of the player. The warning sounds are named in the code, but only the Lion's play.

## In front of the player

Before an attack, a deity tries to be within 35 degrees of where the player looks, no farther than 24 blocks, not steeply above or below, and with nothing solid between them. It gets there by its own way of moving, turns to face the player and only then warns. If it does not manage in 1.2 s (1.8 s for the Horse) it attacks from where it is. It never teleports for this, and it does not enter walls to do it.

Attacks begun in view, in simulated fights of four seeds and 90 s each, before and after (a dive counts as an attack):

| Deity | Still player | Slowly turning | Running | Attacks a minute, still |
|---|---|---|---|---|
| Panda | 3 % → 88 % | 12 % → 71 % | 4 % → 6 % | 5.5 → 5.3 |
| Koala | 0 % → 48 % | 5 % → 32 % | 10 % → 29 % | 13.5 → 12.8 |
| Elephant | 1 % → 81 % | 1 % → 33 % | 0 % → 32 % | 11.7 → 11.3 |
| Lion | 1 % → 41 % | 1 % → 10 % | 1 % → 22 % | 18.2 → 15.8 |
| Horse | 14 % → 71 % | 0 % → 33 % | 8 % → 27 % | 1.2 → 1.2 |

The Horse makes few attacks in these fights (7, 9 and 37 in all), so its shares are rough. The weak cases are a player who runs from the Panda, and the Lion with a player who turns: the ledges of its plain hide it.

**What keeps its own position by design:**

- the Panda's Peekaboo, which depends on who sees whom;
- the Koala's Bellow, which starts at the Fork, and its far teleport;
- the Elephant's Low rumble and Trumpet, which run round the axis of the hall;
- the Lion's stare, which depends on the player looking away, and the glides of Pounce and Scruff hold;
- the Horse's Snaking circle, Gallop line, great leap and startled leaps. It also does not look for the front when the player is nearer than 6 blocks, or while an ally is on its floor, so stillness still calms it.

## Not built

- The shield's sound is named (`core.ward`) but silent, like the sky's other core sounds.
- The fights have not been played through by the owner.

Pictures, before and after: [the fight captures](../../../../art/light-01l/deities/fight/README.md). Code: `src/sky/creatures/ward.ts`, `front.ts`, `signs.ts` and `chase.ts`; `src/sky/render/ward-view.ts` and `gold-bloom.ts`; the horse's own movement in `src/sky/creatures/deities/horse.ts`. Tests: `tests/sky-ward.test.ts`, `tests/sky-deity-fight.test.ts`.
