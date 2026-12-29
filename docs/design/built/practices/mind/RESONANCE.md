# Resonance

Up: [Mind folder](README.md) · [all practices](../README.md) · [built design](../../README.md)

| | |
|---|---|
| Old path tags | Mind; also none |
| Path (chakra) | [Throat](../chakras/THROAT.md) |
| Quality | 3 of 4 |
| Found in | treasure rooms |
| Inspired by | Sympathetic resonance (physics); a nod to attunement in therapy |
| Code | `src/content/items/resonance.ts` |

## What it means

When one thought rings true, the ones near it start to hum.

## What it does

Every intention in flight raises the current force of every other one by 1.5% (owner, 2026-12-29). Four others make it 6% stronger; none, nothing. The count is live: it is read when the intention hits, so one fired later also feeds the ones already flying. Each copy of the practice adds another 1.5%. Every strand of a volley, a triad, a spiral or Helix of Life counts, and so does the echo of a companion. Remember Breathing reads the count once, when the breath is released. Mining does not change.

What you see, only while two or more fly together:

- **Rings** around each intention, across its flight, opening outwards 1.4 times a second: one per other intention in flight, up to three.
- **A thread of light** that sways between each intention and its nearest neighbour within 10 blocks.
- **Size**: +10% drawn per other intention, up to +60% with six. What it hits does not grow.
- **Trail** in the path's glow (`path.mind.glow`).

## Stats and events

- when you fire (`fire`, priority 90, after the other shot changes): sets `IntentSpec.resonance` (0.015 per copy). `Intents` multiplies the force by 1 + `resonance` × the others in flight at the hit (`impactDamage`), and `src/combat/resonance-view.ts` draws the rings and threads.

## Synergies and chakra

- [Throat path](../chakras/THROAT.md) (counts the throat tag; four practices open the path)

## Open questions

- None recorded.
