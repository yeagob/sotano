# Chain of Favors

Up: [Will folder](README.md) · [all practices](../README.md) · [built design](../../README.md)

| | |
|---|---|
| Old path tags | Will; also none |
| Path (chakra) | [Sacral](../chakras/SACRAL.md) |
| Quality | 3 of 4 |
| Found in | treasure rooms |
| Inspired by | Atomic Habits (James Clear); Tiny Habits (BJ Fogg) |
| Code | `src/content/items/habitstack.ts` |

## What it means

One favor inspires another. The impact spreads to a small, bounded square of surrounding blocks.

## What it does

When a directed hit breaks a block, the first copy damages the eight surrounding cells of the same impact plane (3×3 including the original block), by 60% of the original hardness. The second copy expands to a 5×5 square: inner ring 90%, outer ring 60%. Max two copies; no depth, no recursive propagation. Directionless breaks and peaceful positive crate openings do not trigger destructive spread.

## Stats and events

- when a block breaks with a valid face normal: damage existing, breakable cells within the square, using original hardness; damage from this rule does not chain again

## Synergies and chakra

- [Total Expansion](../synergies/FLOODING.md)
- [Sacral path](../chakras/SACRAL.md) (counts the sacral tag; four practices open the path)

## Open questions

- Naming N8: "habit stacking" is a term used by the two credited books. Check whether it is a coined term of their authors (lore rule: Caution). The owner decides whether the name stays.
