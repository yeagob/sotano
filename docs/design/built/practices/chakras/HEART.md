# The Heart path

Up: [the seven paths](README.md) · [practices](../README.md) · [built design](../../README.md)

The Heart chakra is one of the seven paths, and its state of being (#362). Holding four practices of this path reaches the state of being and opens it.

| | |
|---|---|
| Spanish | Corazón |
| What it develops | The emotions (las emociones), the owner's |
| Glyph | ◆ |
| Colour tokens | `path.mind.base`, `path.mind.glow`, `path.mind.dark` |
| Opens with | four practices on this path (the `heart` tag) |
| Synergy id | `chakra_heart` (`src/content/synergies.ts`) |
| Achievement | An Open Heart (`chakra.heart`), which also reveals this path on the map of the Roots' back wall |
| Replaces | Open-hearted (the old emotion path) |
| Practices (18) | [Art Therapy](../emotion/ART-THERAPY.md), [Bilateral Stimulation](../../../not-built/practices/BILATERAL-STIMULATION.md), Breaking Bread (`breakingbread`), [Exposure](../emotion/EXPOSURE.md), [Follow the Omens](../mind/FOLLOW-THE-OMENS.md), [Forgiveness](../emotion/FORGIVENESS.md), Grace Before Meals (`grace`), [Gratitude Journal](../emotion/GRATITUDE-JOURNAL.md), Kinship (`kinship`), [Mender's Thread](../emotion/MENDERS-THREAD.md), [Nothing Personal](../emotion/NOTHING-PERSONAL.md), [Post-Traumatic Growth](../emotion/POST-TRAUMATIC-GROWTH.md), Pressure Valve (`pressurevalve`), [Radical Acceptance](../emotion/RADICAL-ACCEPTANCE.md), [Rapport](../emotion/RAPPORT.md), [Self-Compassion](../emotion/SELF-COMPASSION.md), [Symbolic Act](../emotion/SYMBOLIC-ACT.md), [Systemic Constellation](../emotion/SYSTEMIC-CONSTELLATION.md) |

## Effect as built

Luck +2.

On top of that, the friend effect (#362, the owner's decision): while the path is open, a hit from one of the player's allies (a projection the player turned to their side) on a hostile projection deals no damage. It does exactly what the player's positive intention does to a hostile projection: it fills the projection's bar by the hit's strength, and at the top the projection turns to the player's side, a friend. The damage is replaced, not added to. It is the same rule the player's positive intention uses (`befriend` hook on `actorDamage`, `src/content/synergies.ts`; the hit goes through the game's positive-intention path in `src/game/game.ts`). The Throat and the Heart each give it; with both open it is the same effect, not doubled. Nothing else is healed: the positive intention heals no one when it fills a hostile's bar, so neither does this.

Fits loosely: an open heart meets more good fortune (the old Open-hearted state's effect).

## Open questions

- The effect is provisional: the owner confirms it or gives the path its own (#362).
