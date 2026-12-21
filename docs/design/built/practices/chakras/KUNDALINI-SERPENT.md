# Kundalini Serpent

Up: [the seven paths](README.md) · [practices](../README.md) · [built design](../../README.md)

Status: built (#362), simplified by the practice review (#1157).

| | |
|---|---|
| Path (chakra) | Root (the owner's decision) |
| Quality | 4 of 4, non-stackable |
| Found in | no pool draws it (`unlock`): it falls in front of the chakra map after the seventh path ceremony, and stands there at the start of every later run |
| Inspired by | Kundalini, the serpent energy of the yogic and tantric traditions (`chakras` in `docs/lore/SOURCES.md`) |
| Code | `src/content/items/kundalini.ts`; placed in `src/game/game.ts` (`placeKundalini`, `dropSerpent`), its tile in `src/game/chakra-ceremony.ts` |

## What it means

The energy coiled at the root rises through all seven centres: once every chakra has opened, the whole person is lifted a little.

## What it does

- All ordinary scalable stats use the same scope as Forgiveness (×1.10). It also adds +1 luck, +1 block of building reach and one heart container; zero-based abilities are not unlocked by multiplication.
- No aura is granted by the Serpent; ordinary intention behavior is unchanged.
- It does not give the Crown's longer invulnerability; its own x1.1 to invulnerability is one of its stats.
- When the all-seven achievement (`chakra.all`, The Serpent Wakes) unlocks, at the end of the seventh [reveal ceremony](CEREMONY.md) the serpent falls from above onto the floor of the Roots' start room, in front of the chakra map (tile 10, 2). If the player is on a lower floor it stays there until they climb back. From then on every run starts with it standing on that tile, never anywhere else. Taking it by touch gives it for that run. The sandbox never places it.
- It counts as one held practice toward **each** of the seven chakras, including the Root. The other three practices required for each chakra still have to be held; duplicate Serpents do not increase this contribution.
- The Shadow copies its stats ([SHADOW](../../bosses/SHADOW.md)).

## Decided by the owner (#362)

- It stands in front of the map at the start of every run after the achievement.
- Its path is the Root.
- The lift stays x1.1 to every stat it touches.
