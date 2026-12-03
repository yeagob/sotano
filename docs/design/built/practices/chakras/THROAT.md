# The Throat path

Up: [the seven paths](README.md) · [practices](../README.md) · [built design](../../README.md)

The Throat chakra is one of the seven paths, and its state of being (#362). Holding four practices of this path reaches the state of being and opens it.

| | |
|---|---|
| Spanish | Garganta |
| What it develops | Communication (la comunicación), the owner's |
| Glyph | ⬡ |
| Colour tokens | `chakra.throat.base`, `chakra.throat.glow`, `chakra.throat.dark` |
| Opens with | four practices on this path (the `throat` tag) |
| Synergy id | `chakra_throat` (`src/content/synergies.ts`) |
| Achievement | Finding Your Voice (`chakra.throat`), which also reveals this path on the map of the Roots' back wall |
| Replaces | none (new) |
| Practices (13) | [Affirmation](../emotion/AFFIRMATION.md), Apprenticeship (`apprenticeship`), Book of Secrets (`bookofsecrets`), [Cut Ties with Toxic Relationships](../mind/CUT-TIES-WITH-TOXIC-RELATIONSHIPS.md), [Dialectic](../mind/DIALECTIC.md), [Eye Contact](../will/EYE-CONTACT.md), [Letters from a Stoic](../will/LETTERS-FROM-A-STOIC.md), [Reframing](../emotion/REFRAMING.md), [Remember Breathing](../will/REMEMBER-BREATHING.md), [Resonance](../mind/RESONANCE.md), Self-Distancing (`self-distancing`), [Socratic Questioning](../mind/SOCRATIC-QUESTIONING.md), [Thought Stopping](../mind/THOUGHT-STOPPING.md) |

## Effect as built

Intention speed x1.25 and intention size x1.15.

On top of that, the friend effect (#362, the owner's decision): while the path is open, a hit from one of the player's allies (a projection the player turned to their side) on a hostile projection deals no damage. It does exactly what the player's positive intention does to a hostile projection: it fills the projection's bar by the hit's strength, and at the top the projection turns to the player's side, a friend. The damage is replaced, not added to. It is the same rule the player's positive intention uses (`befriend` hook on `actorDamage`, `src/content/synergies.ts`; the hit goes through the game's positive-intention path in `src/game/game.ts`). The Throat and the Heart each give it; with both open it is the same effect, not doubled. Nothing else is healed: the positive intention heals no one when it fills a hostile's bar, so neither does this.

Fits the theme: a voice that carries, faster and wider. Owner to confirm (#362).

## Open questions

- The effect is provisional: the owner confirms it or gives the path its own (#362).
