# Don’t Take Anything Personally

Up: [Emotion folder](README.md) · [all practices](../README.md) · [built design](../../README.md)

| | |
|---|---|
| Old path tags | Emotion; also Mind |
| Path (chakra) | [Heart](../chakras/HEART.md) |
| Quality | 2 of 4 |
| Found in | treasure rooms |
| Code | `src/content/items/nothingpersonal.ts` |

## What it means

When someone criticizes or praises you, remember that each person speaks from their own experiences, the story they have lived and how they interpret it. Let both criticism and praise pass by. At the end of the road, neither will define you, because you will already know who you are.

## What it does

25% chance to completely prevent damage from any hit. The practice is not stackable.

## Stats and events

- The final `playerDamage` gate in `Game.damageActor` runs after invulnerability, immunity, and zero-loss armour checks. One 25% roll per damaging impact; cancellation leaves health, layers, charge, feedback and loss events untouched.
- Applies to contact, projectiles, explosions, lava/fire, suffocation, drowning, environmental and other real damage, never voluntary payments. The toll UI uses its own explicit payment plan. Ordinary landing does not deal damage in the current game.

## Synergies and chakra

- [Heart path](../chakras/HEART.md) (counts the heart tag; four practices open the path)

## Open questions

- New icon proposal: a calm person with passing intentions, pending visual approval.
