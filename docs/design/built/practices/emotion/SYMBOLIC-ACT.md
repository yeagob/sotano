# Symbolic Act

Up: [Emotion folder](README.md) · [all practices](../README.md) · [built design](../../README.md)

| | |
|---|---|
| Old path tags | Emotion; also none |
| Path (chakra) | [Sacral](../chakras/SACRAL.md) |
| Quality | 3 of 4 |
| Found in | treasure rooms |
| Inspired by | Psychomagic (Alejandro Jodorowsky); catharsis in psychodrama (J. L. Moreno) |
| Code | `src/content/items/catharsis.ts` |

## What it means

A symbolic act reaches what words cannot: blocks you throw burst on impact.

## What it does

Blocks you throw explode when they hit something (radius 1.8, can hurt you). Throw strength x1.3.

## Stats and events

- throw strength: x1.3
- when a block is thrown: marked as volatile
- when a block is kicked (including one that falls on you while your hands are full, or a thrown block you kick later): the volatile mark is removed, so it does not explode (#198). Somatic Release arms kicks again.
- when a thrown block lands: if it is volatile, it explodes (radius 1.8, 14 damage)

## Synergies and chakra

- [Somatic Release](../synergies/SOMATIC-RELEASE.md)
- [Sacral path](../chakras/SACRAL.md) (counts the sacral tag; four practices open the path)

## Open questions

- Scope: the explosions of thrown blocks also cancel your own damage under Radical Acceptance. See Radical Acceptance (open question A1).
