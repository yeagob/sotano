# The seven paths: the chakras

Up: [practices](../README.md) · [built design](../../README.md)

The seven paths are the seven chakras and the seven states of being (issue #362, the owner's decision), from the Root at the base of the spine to the Crown above the head. Holding four practices of one path is reaching its state of being: the chakra opens. These are the seven masteries the owner speaks of. They replace the five old paths and their old states of being at three practices (Embodied, Lucid, Open-hearted, Resolute and Transcendent). A chakra is not an object: it is a path the player walks by holding its practices.

- **One path per practice.** Every practice is on exactly one path: the first of its `tags` in `src/content/items/` is the path's id. The validator (`src/items/validate.ts`) refuses a practice with none or with two. Practices are placed on their paths with the practices editor (`tools/book-editor/practices.html`, the Path menu; it rewrites only the chakra tag).
- **Four open a path.** Holding **four** practices of one path reaches its state of being and opens it (`CHAKRA_THRESHOLD` in `src/content/chakras.ts`). An open path is a tag-count synergy, `chakra_<id>`, in `src/content/synergies.ts`, and its power stays active once the profile records the discovery, even after losing practices or starting another run. The Kundalini Serpent is on the Root path in the catalogue, but contributes one practice to each of the seven chakra requirements, so only three more of any path are needed while it is held.
- **One achievement per path.** Reaching a path's state of being the first time unlocks its achievement. Like every achievement, it adds one level to the Roots' single mastery level ([MASTERY](../../progression/MASTERY.md)).
- **The old tags.** `body`, `mind`, `emotion`, `will` and `milagros` stay on some practices as old labels (the debug gallery lists the Miracles by theirs); they open nothing. The potions' path types come from the projections' patterns, not from these tags.

## The seven paths

| Path | Spanish | Glyph | What it develops | Practices | Effect when open | Achievement |
|---|---|---|---|---|---|---|
| [Crown](CROWN.md) | Coronal | ⬟ | The spirit. The Miracles are here | 16 | Invulnerability after a hit x1.5 | Beyond the Self |
| [Third eye](BROW.md) | Tercer ojo | ◉ | The mind. The Instant Camera is here | 14 | Range x1.25, reach +1 | Seeing Clearly |
| [Throat](THROAT.md) | Garganta | ⬡ | Communication | 13 | Intention speed x1.25, size x1.15; an ally's hit makes a hostile projection a friend | Finding Your Voice |
| [Heart](HEART.md) | Corazón | ◆ | The emotions | 16 | Luck +2; an ally's hit makes a hostile projection a friend | An Open Heart |
| [Solar plexus](SOLAR.md) | Plexo solar | ▲ | Fire and transformation | 7 | Damage x1.15, mining x1.2 | A Steady Flame |
| [Sacral](SACRAL.md) | Sacro (Hara) | ● | The will | 9 | Fire rate x1.15, jump x1.15 | The River Within |
| [Root](ROOT.md) | Raíz | ■ | The body: the most physical practices | 18 | Move speed x1.15, kick x1.3 | Feet on the Ground |

## The practices of each path

Every practice is on exactly one path. The historical 93-practice roster below holds Root 18, Sacral 9, Solar plexus 7, Heart 16, Throat 13, Third eye 14 and Crown 16. The live catalogue in `src/content/items/` also includes later additions. In the 0.6 review, Emotional Intelligence (`thinkwaitfast`) moves from Crown to Heart; Mens sana in corpore sano (`stoic`) remains Sacral.

- **Crown (Coronal):** Daily Meditation, Dr. Launcher, Guarding the Centre, Kairos, Like Water, Lucid Dream, Receiving Insight, Satori, Serendipity, Shield, Solve et Coagula, Spiral Growth, Stolen Fire, Tao Te Ching, Tea Ceremony, “Thinking, Waiting, Fasting”.
- **Third eye (Tercer ojo):** Aha Moment, Manifest, Chunking, Mindful Focus, Dowsing, Dual Process, Flow, Instant Camera, Lion's Mane, Prescience, Rule of Three, Second Brain, Triangulation, Visualization.
- **Throat (Garganta):** Affirmation, Apprenticeship, Book of Secrets, Cut Ties with Toxic Relationships, Join Forces, Eye Contact, Letters from a Stoic, Reframing, Remember Breathing, Resonance, Self-Distancing, Socratic Questioning, Thought Stopping.
- **Heart (Corazón):** Breaking Bread, Exposure, Follow the Omens, Forgiveness, Give Thanks for Your Food, Write About What You’re Going Through, Kinship, Mender's Thread, Don’t Take Anything Personally, Growing from the Wound, Pressure Valve, Acceptance, Rapport, Self-Compassion, Symbolic Act, Systemic Constellation.
- **Solar plexus (Plexo solar):** Controlled Burn, Macerate, Firewalking, Inner Fire, Kindling, Spagyric Art, Waymark.
- **Sacral (Sacro / Hara):** Art Therapy, Bilateral Stimulation, Bounce Back, Growth Mindset, Habit Stacking, Kaizen, Faith, Self-Reliance, Stoic Resolve.
- **Root (Raíz):** Box Breathing, Child's Pose, Discharge, Double Lift, Fartlek, Take Responsibility, Grounding, Hara Hachi Bu, Herbal Lore, Irimi, Kundalini Serpent, Mindful Eating, Nourishment, Sleep Hygiene, Stretch, Triple Jump, Walk Slowly, Wall Jump.

How they were placed, by the theme of each path: the body itself (rest, food, breath, the body's movement, the jumps and the run) on the Root; discipline, small steps, belief in oneself and resilience on the Sacral; fire, alchemy and what turns one thing into another on the Solar plexus; feeling, release, forgiveness, company and intuition on the Heart; words, questions, the voice and the rebound on the Throat; sight, focus, absorption, insight and memory on the Third eye; the impossible, the meditative and the Tao's water on the Crown.

## Colours and glyphs

The colours are settled: five paths reuse the old path tokens they grew from (Root `path.body`, Sacral `path.emotion`, Solar plexus `path.will`, Heart `path.mind`, Crown `path.milagros`); the Throat and the Third eye have their own, `chakra.throat` and `chakra.brow` (`src/content/palette/chakras.ts`). Each path has its own glyph, so colour is never the only cue ([DECISIONS §14.16](../../../../art/DECISIONS.md)).

## Where the player sees them

- **Inventory.** The right column has the tree of the seven paths, Crown at the top and Root at the bottom. A closed path shows "n of 4"; an open one shows its effect and "Open". A path opened in a previous run appears open immediately and displays the same active power, even with no practices of that path held. The path synergies are not repeated in the Synergies list.
- **Practice card and pickup banner.** One chip with the path's glyph and name, in its colour.
- **The map on the back wall.** The Roots' start room carries a carved map of one seated body on its north wall, the wall behind the player at the start, east of the page number (x0 + 7.4 to x0 + 12.6, y0 + 1.35 to y0 + 4.15; `src/render/chakra-wall.ts`). Since 2026-12-08 (issue #601) it is projected like the tutorial panels: the same warm hologram sheet from a seed of light (`holoSheet`, LIGHTING §6), with its labels and marks carved as before. It is progressive: before any path achievement the wall is bare; the first path achievement makes the map appear with that path marked and named on the body; each further path achievement reveals its own, drawn in front of the player during its [reveal ceremony](CEREMONY.md); with all seven the map is whole. A path not yet found is a faint ring on the spine, with no colour and no name. If a block behind it is broken, the map comes down for that run.

## Achievements

Seven achievements, `chakra.root` to `chakra.crown`, unlock the first time each path opens (the `synergyOn` event). The eighth, `chakra.all` (The Serpent Wakes), unlocks with the seventh: the moment the last of the seven is unlocked (across runs), through the `chakrasAll` event. The old single-run achievement is retired: earned dates remain in the player’s history, with no second all-chakra badge on the active board. The same seven saved achievements that reveal the map activate the existing powers, including on older profiles. The sandbox and lab do not inherit them. See [ACHIEVEMENTS](../../progression/ACHIEVEMENTS.md).

## The reveal ceremony

The first time each path achievement unlocks, time stops and the camera goes to the map to draw that path's line: [CEREMONY](CEREMONY.md).

## The Kundalini Serpent

All seven wake the [Kundalini Serpent](KUNDALINI-SERPENT.md): a practice no pool draws (pool `unlock`), on the Root path. After the seventh ceremony it falls in front of the map, and it stands there at the start of every later run; it is taken by touch. It raises every stat it touches and carries the positive intention's aura that the Crown had. Code: `src/content/items/kundalini.ts`, placed in `src/game/game.ts`.

## A save from before

A save from before #362 loads without error. Its five state achievements (`state.*`) stay in the record but are no longer in the catalogue, so they no longer count toward mastery, and they reveal nothing on the map. The owner accepted this loss for the alpha (tested in `tests/chakras.test.ts`).

## Decided by the owner (#362)

- The effects of the seven paths and the Kundalini Serpent on the Root path are confirmed by the owner. No question is left open here.

