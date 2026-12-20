# Write About What You’re Going Through

Up: [Emotion folder](README.md) · [all practices](../README.md) · [built design](../../README.md)

| | |
|---|---|
| Old path tags | Emotion; also none |
| Path (chakra) | [Heart](../chakras/HEART.md) |
| Quality | 3 of 4 |
| Found in | treasure rooms |
| Code | `src/content/items/gratitude.ts` |

## What it means

Writing down what has happened can release some of its weight and help the writer see it with more perspective.

## What it does

On the first return while holding the practice to a normal combat room cleared in the current run, live loose cubes go back into safe cells, preferring the hole they came from. A restored crate has no new loot. The room also makes another independent roll from the same reward pool, whether or not its original clear gave anything. The room spends both effects together even if no blocks can be restored or no reward drops. Nothing happens on later returns, across Continue or after losing and reacquiring the practice.

## Stats and events

- No passive Luck modifier. The `roomEnter` hook requests a run-scoped return; no second `roomClear` or combat event fires.
- Only intact, existing loose rubble may settle. Occupied cells, doorways, elements, charged cubes and live bombs are left alone. Nothing is placed from inventory or outside the room.

## Synergies and chakra

- [Heart path](../chakras/HEART.md) (counts the heart tag; four practices open the path)

## Open questions

- One copy only, following the shared ownership and duplication rules. The notebook and pencil icon is unchanged.
