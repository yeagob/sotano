# Faith (Fe)

Up: [Will folder](README.md) · [all practices](../README.md) · [built design](../../README.md)

| | |
|---|---|
| Old path tags | Will; also none |
| Path (chakra) | [Sacral](../chakras/SACRAL.md) |
| Quality | 3 of 4 |
| Found in | treasure rooms |
| Inspired by | Self-efficacy (Albert Bandura, 1977) |
| Code | `src/content/items/selfefficacy.ts` |

## What it means

Believing you can climb makes the climb possible.

## What it does

A projection hit by an intention runs away from you for 3 seconds instead of attacking, then cannot be scared again for 5 to 10 seconds (a random rest, drawn when it is scared). Reach +1 block. Holding Faith makes unreleased mountain goats and eagles allies, including animals streamed in later; released animals stay released.

## Stats and events

- when an intention hits a projection: it runs away for 3 seconds, unless it is running or still resting from its last scare; the rest starts when the run ends and is 5 to 10 seconds at random (`src/core/fear.ts`, the `ai` stream)
- bosses and every other projection share the rule
- reach: +1 block (`reach` add 1; starting reach 4, so 5 while held)

## Why reach fits

Believing you can climb is believing you can get there. The practice's belief now also stretches what your hand can place, so the same confidence that moves the projection moves the block.

## Synergies and chakra

- [Sacral path](../chakras/SACRAL.md) (counts the sacral tag; four practices open the path)

## Open questions

- None recorded.
