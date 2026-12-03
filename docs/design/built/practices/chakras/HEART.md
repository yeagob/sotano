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

On top of that, the friend effect (#362, the owner's decision): while the path is open, a hit from one of the player's allies (a projection the player turned to their side) on a hostile projection is the impact of a positive intention. Its value is the damage the friend's hit would have dealt: that number becomes the positive intention's value, and the hit deals no damage. It goes through the same code as the player's positive intention hitting a hostile projection (`intentTouch` in `src/game/game.ts`, reached from the `befriend` hook on `actorDamage` in `src/content/synergies.ts`), so the projection turns friendly by the positive intention's own rule. The Throat and the Heart each give it; with both open it is the same effect, not doubled.

Fits loosely: an open heart meets more good fortune (the old Open-hearted state's effect).

## Open questions

- The effect is provisional: the owner confirms it or gives the path its own (#362).
