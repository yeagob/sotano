[Built](../README.md) · [Design](../../README.md)

# Beings of Imagination (built)

The peaceful beings of the roots and tree are **Beings of Imagination** (Spanish: **Seres de la imaginación**). This is a player-facing name; their creature IDs and internal kind stay unchanged. It does not rename projections, sky beings, deities or exterior wildlife. The book is reviewed separately.

Pictures and a catalogue entry for each creature are in the [bestiary](../bestiary/README.md). The detail of each creature is in its document below.

Creatures are the living things of the depths: instinct, curiosity, play, rest and care. They are not patterns and never become projections. They are neutral: no projection hunts them, and they hunt nothing. The player can harm them with negative intentions and heal them with positive ones, and they never die. Thirteen are in the game, placed in the rooms of floors 0 to 9 by `src/content/creatures/index.ts`, and by the dozen in the giant tree's seven stories and the outer biomes ([HABITATS](HABITATS.md)). Each one has its own document; what they share is below.

[HABITATS.md](HABITATS.md): the tree's stories and the outer biomes, the six ways a flock lives (circles, circles round one, swarms, pairs, play, files), each kind's character, and the genocide route.

| Document | Creature | Floors | Answers only positive intentions |
|---|---|---|---|
| [WONDER.md](WONDER.md) | Wonder | 0 | No |
| [ROOTLING.md](ROOTLING.md) | Rootling | 0 | No |
| [MOSSLING.md](MOSSLING.md) | Mossling | 0 | Yes |
| [CHIRPER.md](CHIRPER.md) | Chirper | 1 to 2 | No |
| [DELVER.md](DELVER.md) | Delver | 1 to 3 | No |
| [BUBBLER.md](BUBBLER.md) | Bubbler | 3 to 4 | No |
| [FERRYBACK.md](FERRYBACK.md) | Ferryback | 3 to 4 | No |
| [DRIFTER.md](DRIFTER.md) | Drifter | 5 to 6 | No |
| [INKMITE.md](INKMITE.md) | Inkmite | 5 to 6 | No |
| [CINDERWALKER.md](CINDERWALKER.md) | Cinderwalker | 7 to 8 | No |
| [HUDDLER.md](HUDDLER.md) | Huddler | 9 | Yes |
| [LEAFLING.md](LEAFLING.md) | Leafling | 1 to 5 | Yes |
| [STAR-MITE.md](STAR-MITE.md) | Star-mite | 1 to 5 | Yes |

## What they share (built)

- **Kind and side.** Each is a creature in the code, in the neutral faction. Their look uses the living tones (`living.*`), not a projection's cold eye.
- **Growth.** Each warm love shot that reaches a creature makes it a quarter of its birth size bigger, up to three times its birth size (eight shots). Its look, its hitbox and what it can walk through grow together. A beam's repeat ticks do not count as shots. Only friendly creatures grow. Allies that were projections, presences (the Listener, the Gardener), bosses and the Boundary do not (issue #102).
- **Never killed.** A creature at zero health is not removed. It is hidden: it drops out of sight and out of play until its room clears.
- **Polarity.** A negative intention harms a creature, and a warm one also takes a grown creature a quarter of its birth size back down, never below its birth size (issue #102). At zero it flees into the blocks, and it stays hidden until the room clears. A positive intention heals it. The four positive-only creatures ignore negative intentions entirely: they pass through, with no harm and no flight.
- **Growth gift (#775).** On their first genuine warm growth to 3× size, Roots and giant-tree beings of imagination each roll one species-specific consumable. The run seed fixes the chance between 3% and 7%; no practice is ever awarded. A separate 10% draw may offer one body, mind, heart or essence part, without harm. The part is an ordinary carryable and uses its species affinity in potions. Old max-growth claims remain spent. Shrinking, streaming a flock back in, or saving and continuing cannot earn another roll. Other floors and exterior biomes retain their existing growth-gift rule.
- **Species gifts.** Wonder: Plain Tonic; Rootling: bomb; Mossling: light meal; Chirper: Clear Infusion; Delver: Footing Tincture; Bubbler: Spring Tonic; Ferryback: Patient Draught; Drifter: Nimble Tincture; Inkmite: Lucid Tincture; Cinderwalker: Ember Tonic; Huddler: hearty meal; Leafling: Tender Tincture; Star-mite: Steadfast Tincture. The independent part roll gives one of four kinds evenly; icons reuse the four existing part-kind shapes.
- **Seal and clear.** When a room with projections seals, its creatures hide. When the room clears, they return at full health.
- **Parts.** A being in the Roots or giant tree can offer a part in its one-time growth gift; this is not a defeat drop.
- **Blasts.** Explosions push creatures gently and never hurt them.
- **Joy and harm (#1279).** A positive intention reaching a being of imagination lifts its cheeks into joyful eyes; every negative intention that harms it overrides joy with its hurt expression. Environmental flashes do not cause anger. No flip or additional body animation. On crossing into 3× size, a short placed joyful chirrup plays even without a gift; more hits at maximum do not replay it. Ordinary positive hits retain their existing warm particles and quiet feedback; negative hits retain existing damage feedback. The zone music is unchanged.
- **Placement.** Ambient creatures are placed in normal and start rooms of their floors, a few per floor. They are not part of any projection roster. In the giant tree and the outer biomes they live in flocks ([HABITATS](HABITATS.md)).

## Open questions (shared)
- **Hidden for good (to check in play; possibly a bug).** A creature hidden by a negative intention, or by fire, in a room that never holds projections is never shown again: the room never seals, so the clear that brings creatures back never happens. The code reading suggests it. The owner decides whether this is the rule.
- **Living palette (for the owner).** The living side is a proposal awaiting an art ruling. The build uses it already. The ruling is still needed for the colour-blind and grey tests.
- **The Tree (for the owner).** Leafling and Star-mite are placed on floors 1 to 5, the level kind the code calls the tree. The design places them on the Tree above the surface, which is not built. See their documents.
- Interactions (burrowing, befriending, rides, thawing, cleaning, doors) are not built. They are in [not-built/creatures](../../not-built/creatures/README.md).
