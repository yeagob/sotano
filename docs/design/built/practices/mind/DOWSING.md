# Dowsing

Up: [Mind folder](README.md) · [all practices](../README.md) · [built design](../../README.md) · [the aim pair](../AIM-PRACTICES.md)

| | |
|---|---|
| Status | **Paused until its redesign (issue #997)**: never gained, and inert when held |
| Old path tags | Mind; also Blocks and Aim (mechanic tags), while live |
| Path (chakra) | [Third eye](../chakras/BROW.md) (counts toward no chakra while paused) |
| Quality | 2 of 4 |
| Found in | nowhere while paused: no pool, no pedestal, no gift, no choice |
| Inspired by | Dowsing, the folk practice of finding water and ore with a rod |
| Code | `src/content/items/dowsing.ts` (`DOWSING_PAUSED`) |

## Paused

Dowsing is paused until its redesign. The redesign is not decided yet; this document describes the practice as it was built, so the redesign starts from it.

- **Never gained.** `DOWSING_PAUSED` in `src/content/items/dowsing.ts` removes it from `ITEMS` and `ITEM_BY_ID` (`src/content/items/index.ts`), so no pool, pedestal, gift, potion or choice can give it. Its definition keeps the stable id `dowsing` and its source file. Its `pools` entry stays, so the reservations of the other pedestals generate as before.
- **Inert when held.** A copy saved in a run is restored and stays in the inventory (the save is not refused). It has no hook, so it steers nothing; no tags, so it counts toward no chakra; no toast. Eye Contact does not say that Dowsing is set aside. It is restored from `RETIRED_ITEM_BY_ID`, which no gain path reads.
- **Coming back.** Set `DOWSING_PAUSED` to `false`: the definition's hooks, tags and toast return, and Dowsing rejoins `ITEMS` and the pools. The tests that describe it live are in [tests/aim-practices.test.ts](../../../../../tests/aim-practices.test.ts) and run again with the flag off.

## What it does (when live)

Intentions curve toward the nearest block within 6 blocks. If you also carry Eye Contact, the one you got last is the one that guides.

## Stats and events (when live)

- homing: at least 3 (set in the `fire` hook, never lowered)
- when an intention is fired: its homing target is a block (`homingTarget` = `block`), within 6 blocks

## Positive outcome (when live)

It only adds steering. Damage, mining and the shot's size stay as they are, and a positive intention that is steered toward a block still mends it as before.

## Two aims, one guide

While paused, [Eye Contact](../will/EYE-CONTACT.md) guides alone. When live, Dowsing and Eye Contact cannot both guide: the one gained last writes the target of the shot. The rule and its tests are in [AIM-PRACTICES](../AIM-PRACTICES.md).

## Synergies and chakra

- [Third eye path](../chakras/BROW.md): while paused, a held Dowsing does not count toward it.

## Open questions

- The redesign: what Dowsing should do, and whether it returns with its current effect. The owner decides.
- The Spanish name *Radiestesia* is the established word for dowsing; the owner confirms it (see [AIM-PRACTICES](../AIM-PRACTICES.md)).
