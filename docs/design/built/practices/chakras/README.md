# The seven paths: the chakras

Up: [practices](../README.md) · [built design](../../README.md)

The chakras are the paths (issue #362, the owner's decision). There are seven, from the Root at the base of the spine to the Crown above the head. They replace the five old paths and their states of being (Embodied, Lucid, Open-hearted, Resolute and Transcendent), which grouped the practices and the masteries. A chakra is not an object: it is a path the player walks by holding its practices.

- **One path per practice.** Every practice is on exactly one path: the first of its `tags` in `src/content/items/` is the path's id. The validator (`src/items/validate.ts`) refuses a practice with none or with two. Practices are placed on their paths with the practices editor (`tools/book-editor/practices.html`, the Path menu; it rewrites only the chakra tag).
- **Four open a path.** Holding **four** practices of one path opens it (`CHAKRA_THRESHOLD` in `src/content/chakras.ts`). An open path is a tag-count synergy, `chakra_<id>`, in `src/content/synergies.ts`, and its effect lasts while the four are held.
- **One achievement and one mastery per path.** Opening a path the first time unlocks its achievement. The owner speaks of seven masteries, one per path; the code has one mastery level made of all achievements, so how the two meet is an open question ([MASTERY](../../progression/MASTERY.md#not-decided)).
- **The old tags.** `body`, `mind`, `emotion`, `will` and `milagros` stay on some practices as old labels (the debug gallery lists the Miracles by theirs); they open nothing. The potions' path types come from the projections' patterns, not from these tags.

## The seven paths

| Path | Spanish | Glyph | Element | What it develops | Practices | Effect when open | Achievement |
|---|---|---|---|---|---|---|---|
| [Crown](CROWN.md) | Coronal | ⬟ | beyond | The spirit (the owner's). The Miracles are here | 13 | The positive intention's aura (blocks absorbed, armor added to damage) | Beyond the Self |
| [Third eye](BROW.md) | Tercer ojo | ◉ | light | The mind (the owner's). The Instant Camera is here | 14 | Range x1.25, reach +1 | Seeing Clearly |
| [Throat](THROAT.md) | Garganta | ⬡ | ether | Communication (the owner's) | 13 | Intention speed x1.25, size x1.15 | Finding Your Voice |
| [Heart](HEART.md) | Corazón | ◆ | air | The emotions (the owner's) | 13 | Luck +2 | An Open Heart |
| [Solar plexus](SOLAR.md) | Plexo solar | ▲ | fire | Proposed: the will | 13 | Damage x1.15, mining x1.2 | A Steady Flame |
| [Sacral](SACRAL.md) | Sacro | ● | water | Proposed: creativity | 13 | Fire rate x1.15, jump x1.15 | The River Within |
| [Root](ROOT.md) | Raíz | ■ | earth | The body (the owner's) | 14 | Move speed x1.15, kick x1.3 | Feet on the Ground |

93 practices: the Root holds 14 with the Kundalini Serpent, the Third eye 14 with the Instant Camera, every other path 13.

How they were placed, by the theme of each path: ground, rest, food, breath and the body's movement on the Root; flow, jumps, water, making and release on the Sacral; discipline, fire and small steps on the Solar plexus; feeling, forgiveness, company and intuition on the Heart; words, questions, the voice and the rebound on the Throat; sight, focus, insight and memory on the Third eye; the impossible and the meditative on the Crown.

## Colours and glyphs

Five paths reuse the old path tokens they grew from (Root `path.body`, Sacral `path.emotion`, Solar plexus `path.will`, Heart `path.mind`, Crown `path.milagros`); the Throat and the Third eye have their own, `chakra.throat` and `chakra.brow` (`src/content/palette/chakras.ts`). Each path has its own glyph, so colour is never the only cue ([DECISIONS §14.16](../../../../art/DECISIONS.md)).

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

- K1: the themes of the Sacral (proposed: creativity) and the Solar plexus (proposed: the will).
- K2: the effects of the Sacral (fire rate and jump) and the Throat (intention speed and size). Both fit their themes, the Sacral only loosely.
- K3: the Kundalini Serpent: given at the start of every run after the achievement, and on the Root path (both provisional).
- K4: seven masteries, one per path, against the one mastery level of all achievements ([MASTERY](../../progression/MASTERY.md#not-decided)).
- K5: the colours: the old path colours, or the traditional rainbow from red to violet.
