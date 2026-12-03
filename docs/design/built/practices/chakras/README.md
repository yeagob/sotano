# The seven paths: the chakras

Up: [practices](../README.md) · [built design](../../README.md)

The seven paths are the seven chakras and the seven states of being (issue #362, the owner's decision), from the Root at the base of the spine to the Crown above the head. Holding four practices of one path is reaching its state of being: the chakra opens. These are the seven masteries the owner speaks of. They replace the five old paths and their old states of being at three practices (Embodied, Lucid, Open-hearted, Resolute and Transcendent). A chakra is not an object: it is a path the player walks by holding its practices.

- **One path per practice.** Every practice is on exactly one path: the first of its `tags` in `src/content/items/` is the path's id. The validator (`src/items/validate.ts`) refuses a practice with none or with two. Practices are placed on their paths with the practices editor (`tools/book-editor/practices.html`, the Path menu; it rewrites only the chakra tag).
- **Four open a path.** Holding **four** practices of one path reaches its state of being and opens it (`CHAKRA_THRESHOLD` in `src/content/chakras.ts`). An open path is a tag-count synergy, `chakra_<id>`, in `src/content/synergies.ts`, and its effect lasts while the four are held.
- **One achievement per path.** Reaching a path's state of being the first time unlocks its achievement. Like every achievement, it adds one level to the Roots' single mastery level ([MASTERY](../../progression/MASTERY.md)).
- **The old tags.** `body`, `mind`, `emotion`, `will` and `milagros` stay on some practices as old labels (the debug gallery lists the Miracles by theirs); they open nothing. The potions' path types come from the projections' patterns, not from these tags.

## The seven paths

| Path | Spanish | Glyph | Element | What it develops | Effect when open | Achievement |
|---|---|---|---|---|---|---|
| [Crown](CROWN.md) | Coronal | ⬟ | beyond | The spirit. The Miracles are here | The positive intention's aura (blocks absorbed, armor added to damage) | Beyond the Self |
| [Third eye](BROW.md) | Tercer ojo | ◉ | light | The mind. The Instant Camera is here | Range x1.25, reach +1 | Seeing Clearly |
| [Throat](THROAT.md) | Garganta | ⬡ | ether | Communication | Intention speed x1.25, size x1.15 | Finding Your Voice |
| [Heart](HEART.md) | Corazón | ◆ | air | The emotions | Luck +2 | An Open Heart |
| [Solar plexus](SOLAR.md) | Plexo solar | ▲ | fire | The will | Damage x1.15, mining x1.2 | A Steady Flame |
| [Sacral](SACRAL.md) | Sacro | ● | water | The physical: matter, the most physical of the body | Fire rate x1.15, jump x1.15 | The River Within |
| [Root](ROOT.md) | Raíz | ■ | earth | The body | Move speed x1.15, kick x1.3 | Feet on the Ground |

## The practices of each path

Every practice is on exactly one path. 93 practices in all (the files of `src/content/items/`, without `index.ts` and `stacking.ts`).

- **Crown (Coronal):** Daily Meditation, Dr. Launcher, Guarding the Centre, Kairos, Lucid Dream, Satori, Serendipity, Shield, Solve et Coagula, Spiral Growth, Stolen Fire, Tao Te Ching, “Thinking, Waiting, Fasting”.
- **Third eye (Tercer ojo):** Aha Moment, As a Man Thinketh, Bolt from the Blue, Chunking, Deep Focus, Dowsing, Dual Process, Instant Camera, Lion's Mane, Prescience, Rule of Three, Second Brain, Triangulation, Visualization.
- **Throat (Garganta):** Affirmation, Apprenticeship, Book of Secrets, Cut Ties with Toxic Relationships, Dialectic, Eye Contact, Letters from a Stoic, Reframing, Remember Breathing, Resonance, Self-Distancing, Socratic Questioning, Thought Stopping.
- **Heart (Corazón):** Breaking Bread, Exposure, Follow the Omens, Forgiveness, Grace Before Meals, Gratitude Journal, Kinship, Mender's Thread, Nothing Personal, Radical Acceptance, Rapport, Self-Compassion, Systemic Constellation.
- **Solar plexus (Plexo solar):** Bounce Back, Controlled Burn, Firewalking, Growth Mindset, Habit Stacking, Inner Fire, Kaizen, Kindling, Self-Efficacy, Self-Reliance, Spagyric Art, Stoic Resolve, Waymark.
- **Sacral (Sacro):** Art Therapy, Bilateral Stimulation, Distillation, Double Jump, Fartlek, Flow, Like Water, Post-Traumatic Growth, Pressure Valve, Symbolic Act, Tea Ceremony, Triple Jump, Wall Jump.
- **Root (Raíz):** Box Breathing, Child's Pose, Discharge, Furoshiki, Grounding, Hara Hachi Bu, Herbal Lore, Irimi, Kundalini Serpent, Mindful Eating, Nourishment, Sleep Hygiene, Stretch, Walk Slowly.

How they were placed, by the theme of each path: ground, rest, food, breath and the body's movement on the Root; the physical, flow, jumps, water, matter and release on the Sacral; discipline, fire and small steps on the Solar plexus; feeling, forgiveness, company and intuition on the Heart; words, questions, the voice and the rebound on the Throat; sight, focus, insight and memory on the Third eye; the impossible and the meditative on the Crown.

## Colours and glyphs

The colours are settled: five paths reuse the old path tokens they grew from (Root `path.body`, Sacral `path.emotion`, Solar plexus `path.will`, Heart `path.mind`, Crown `path.milagros`); the Throat and the Third eye have their own, `chakra.throat` and `chakra.brow` (`src/content/palette/chakras.ts`). Each path has its own glyph, so colour is never the only cue ([DECISIONS §14.16](../../../../art/DECISIONS.md)).

## Where the player sees them

- **Inventory.** The right column has the tree of the seven paths, Crown at the top and Root at the bottom. A closed path shows "n of 4"; an open one shows its effect and "Open". The path synergies are not repeated in the Synergies list.
- **Practice card and pickup banner.** One chip with the path's glyph and name, in its colour.
- **The map on the back wall.** The Roots' start room carries a carved map of one seated body on its north wall, the wall behind the player at the start, east of the page number (x0 + 7.4 to x0 + 12.6, y0 + 1.35 to y0 + 4.15; `src/render/chakra-wall.ts`). It is progressive: before any path achievement the wall is bare; the first path achievement makes the map appear with that path marked and named on the body; each further path achievement reveals its own; with all seven the map is whole. A path not yet found is a faint ring on the spine, with no colour and no name. If a block behind it is broken, the map comes down for that run.

## Achievements

Seven achievements, `chakra.root` to `chakra.crown`, unlock the first time each path opens (the `synergyOn` event). The eighth, `chakra.all` (The Serpent Wakes), unlocks at the end of a run once all seven are unlocked, across runs, through the `chakrasAll` event. See [ACHIEVEMENTS](../../progression/ACHIEVEMENTS.md).

## The Kundalini Serpent

All seven wake the [Kundalini Serpent](../../../not-built/practices/KUNDALINI-SERPENT.md): a practice no pool draws (pool `unlock`), on the Root path, given when `chakra.all` unlocks and at the start of every later run. It raises every stat it touches. Code: `src/content/items/kundalini.ts`.

## A save from before

A save from before #362 loads without error. Its five state achievements (`state.*`) stay in the record but are no longer in the catalogue, so they no longer count toward mastery, and they reveal nothing on the map. The owner accepted this loss for the alpha (tested in `tests/chakras.test.ts`).

## Open questions

- K1: the Sacral's theme overlaps the Root's. The owner's words point at the body for both: the Root is the body, the Sacral the most physical (matter). How the two differ is open.
- K2: the effects of the Sacral (fire rate and jump, which fit the physical theme only loosely) and the Throat (intention speed and size). Both provisional.
- K3: the Kundalini Serpent: given at the start of every run after the achievement, and on the Root path (both provisional).
