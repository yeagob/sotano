# The seven chakras

Up: [practices](../README.md) · [built design](../../README.md)

The practice tree is seven chakras, from the root at the base of the spine to the crown above the head (issue #362). They replace the four paths' states of being (Embodied, Lucid, Open-hearted, Resolute) and Transcendent. Every practice belongs to exactly one chakra: its first tag in `src/content/items/` is the chakra id, and the validator (`src/items/validate.ts`) refuses a practice with none or with two. The old path tags (body, mind, emotion, will, milagros) stay on the practices for what still reads them (the Echo potion, the path chips of the folders below); they no longer open anything.

Holding **four** practices of one chakra opens it (`CHAKRA_THRESHOLD` in `src/content/chakras.ts`). An open chakra is a tag-count synergy, `chakra_<id>`, in `src/content/synergies.ts`, and its effect lasts while the four are held.

## The tree

| Chakra | Spanish | Glyph | Element | Practices | Effect when open | Achievement |
|---|---|---|---|---|---|---|
| [Crown](CROWN.md) | Coronal | ⬟ | beyond | 13 | The positive intention's aura (blocks absorbed, armor added to damage). | Beyond the Self |
| [Third eye](BROW.md) | Tercer ojo | ◉ | light | 14 | Range x1.25, reach +1. | Seeing Clearly |
| [Throat](THROAT.md) | Garganta | ⬡ | ether | 13 | Intention speed x1.25, size x1.15. | Finding Your Voice |
| [Heart](HEART.md) | Corazón | ◆ | air | 13 | Luck +2. | An Open Heart |
| [Solar plexus](SOLAR.md) | Plexo solar | ▲ | fire | 13 | Damage x1.15, mining x1.2. | A Steady Flame |
| [Sacral](SACRAL.md) | Sacro | ● | water | 13 | Fire rate x1.15, jump x1.15. | The River Within |
| [Root](ROOT.md) | Raíz | ■ | earth | 14 | Move speed x1.15, kick x1.3. | Feet on the Ground |

The root holds 14 because the Kundalini Serpent sits there; the third eye holds 14 because the Instant Camera (#355) joined it. Every Miracles practice (Dr. Launcher, Kairos, Lucid Dream, Solve et Coagula) and Satori are in the crown, as the issue asks.

How the practices were regrouped: by what each one does in the body and in the game. Ground, rest, food and slow movement go to the root; flow, jumps, water and release to the sacral; discipline, fire and drive to the solar plexus; love, forgiveness and company to the heart; words, questions, voice and the rebound to the throat; sight, focus, omens and insight to the third eye; the impossible and the meditative to the crown.

## Colours and glyphs

Four chakras reuse the path tokens they grew from (root `path.body`, sacral `path.emotion`, solar `path.will`, heart `path.mind`, crown `path.milagros`); the throat and the third eye have new tokens, `chakra.throat` and `chakra.brow` (`src/content/palette/chakras.ts`). Each chakra has its own glyph, so colour is never the only cue. The art ledger records the decision ([DECISIONS](../../../../art/DECISIONS.md)).

## Where the player sees them

- **Inventory.** The right column has a Chakras tree, crown at the top and root at the bottom. A closed chakra shows "n of 4"; an open one shows its description and "Open". Chakra synergies are not repeated in the Synergies list below it.
- **Practice card and pickup banner.** One chip with the chakra's glyph and name, in its colour.
- **The all-seven drawing.** When all seven chakra achievements are unlocked, the right-hand (west) wall of the Roots' start room shows a carved drawing of one seated body with the seven chakras marked on its spine and named, above the west doorway (`src/render/chakra-wall.ts`).

## Achievements

Seven achievements, `chakra.root` to `chakra.crown`, unlock the first time each chakra opens (the `synergyOn` event). The eighth, `chakra.all` (The Serpent Wakes), unlocks at the end of a run once all seven are unlocked, across runs, through the `chakrasAll` event. See [ACHIEVEMENTS](../../progression/ACHIEVEMENTS.md).

## The Kundalini Serpent

Unlocking all seven wakes the [Kundalini Serpent](../../../not-built/practices/KUNDALINI-SERPENT.md): a practice no pool draws (pool `unlock`), given when `chakra.all` unlocks and at the start of every later run. It raises every stat it touches (x1.1 to damage, fire rate, intention speed, range, mining, speed, jump, kick, throw, invulnerability, breath, bomb radius and bomb damage; luck +1, reach +1, one more heart). Code: `src/content/items/kundalini.ts`.

## Open questions

- K1: the chakra names in both languages (Coronal or Coronilla; Third eye or Brow).
- K2: the effect of each chakra, above all the two new ones (sacral and throat).
- K3: the colours: element colours from the old paths, or the traditional rainbow from red to violet.
- K4: the regrouping of practices: the owner moves any practice to another chakra.
