# The seven paths

Up: [built story](README.md)

The seven paths are the seven chakras and the seven states of being (issue #362, the owner's decision), from the Root at the base of the spine to the Crown above the head. They are the seven masteries the owner speaks of. Every practice is on exactly one path; holding four practices of one path is reaching its state of being, and opens the chakra. They replace the five old paths (Body, Mind, Emotion, Will and Miracles) and their old states of being at three. Each path has one achievement, which adds one level to the Roots' single mastery level like any other ([MASTERY](../progression/MASTERY.md)).

| Path (chakra) | Spanish | Glyph | What it develops |
|---|---|---|---|
| **Crown** | Coronal | ⬟ | The spirit: what was thought impossible, the meditative (the Miracles are here) |
| **Third eye** | Tercer ojo | ◉ | The mind: clarity, focus, insight, belief (the Instant Camera is here) |
| **Throat** | Garganta | ⬡ | Communication: words, questions, the voice, the rebound |
| **Heart** | Corazón | ◆ | The emotions: feeling instead of avoiding, forgiveness, company |
| **Solar plexus** | Plexo solar | ▲ | Not given by the owner, an open question. Proposed: transformation, the inner fire: fire, alchemy |
| **Sacral** | Sacro | ● | The will: discipline, small steps, belief in oneself, resilience |
| **Root** | Raíz | ■ | The body, the most physical practices: rest, food, breath, movement, the jumps and the run |

The owner gave six themes. The Solar plexus has none since the will moved to the Sacral: an open question in the [chakras](../practices/chakras/README.md#open-questions) document, with a proposal. The practices of each path are listed there ([the practices of each path](../practices/chakras/README.md#the-practices-of-each-path)).

## How the path is used

- Every practice carries exactly one path tag, the first of its `tags`: `root`, `sacral`, `solar`, `heart`, `throat`, `brow` or `crown` (`src/content/chakras.ts`). The validator refuses a practice with none or with two.
- The practices are placed on their paths with the practices editor (`tools/book-editor/practices.html`, the Path menu).
- The old tags (`body`, `mind`, `emotion`, `will`, `milagros`) stay on some practices as old labels; they open nothing and are not paths any more. The potions' path types come from the projections' patterns, not from these tags.
- Mechanical tags (blocks, explosive, contact, weapon, electric, fire, movement, mining, intent) describe what a practice touches. They are not paths.

## How the path is shown

- The practice card, the pickup banner and the inventory show a path chip: the path's colour, always with its glyph and its name, so the colour is never the only signal.
- The inventory has a tree of the seven paths, Crown at the top and Root at the bottom: "n of 4" while closed, its effect when open.
- The back wall of the Roots' start room shows the map of the body with each path the player has opened ([chakras](../practices/chakras/README.md#where-the-player-sees-them)).

## What the paths are not

The paths are not a character class. The protagonist does not pick one at the start, and no path is better than the others. Opening a path is a reward for focus, not a grade.
