# Kundalini Serpent

Up: [practices (not built)](README.md) · [built design](../../built/README.md)

Status: built in code, waits for the owner's acceptance (#362). Its definition is the owner's (#362: the stats it had, plus the aura the Crown had). Once accepted it moves to `built/practices/` beside the [chakras](../../built/practices/chakras/README.md).

| | |
|---|---|
| Path (chakra) | Root (it coils at the base of the spine; provisional) |
| Quality | 4 of 4 |
| Found in | no pool draws it (`unlock`): it falls in front of the chakra map after the seventh path ceremony, and stands there at the start of every later run |
| Inspired by | Kundalini, the serpent energy of the yogic and tantric traditions (`chakras` in `docs/lore/SOURCES.md`) |
| Code | `src/content/items/kundalini.ts`; placed in `src/game/game.ts` (`placeKundalini`, `dropSerpent`), its tile in `src/game/chakra-ceremony.ts` |

## What it means

The energy coiled at the root rises through all seven centres: once every chakra has opened, the whole person is lifted a little.

## What it does

- Every stat it touches rises: x1.1 to damage, fire rate, intention speed, range, mining, speed, jump, kick, throw, invulnerability, breath, bomb radius and bomb damage; luck +1, reach +1 and one more heart.
- The positive intention's aura, moved here from the Crown chakra (#362): a positive intention carries an aura three times its size (`KUNDALINI_AURA`); it takes the destructible blocks it touches, adds their armour to its damage, and warms the projections it touches. Negative intentions are unchanged.
- It does not give the Crown's longer invulnerability; its own x1.1 to invulnerability is one of its stats.
- When the all-seven achievement (`chakra.all`, The Serpent Wakes) unlocks, at the end of the seventh [reveal ceremony](../../built/practices/chakras/CEREMONY.md) the serpent falls from above onto the floor of the Roots' start room, in front of the chakra map (tile 10, 2). If the player is on a lower floor it stays there until they climb back. From then on every run starts with it standing on that tile, never anywhere else. Taking it by touch gives it for that run. The sandbox never places it.
- It counts toward the Root chakra.
- The Shadow copies its stats, not its aura ([SHADOW](../../built/bosses/SHADOW.md)).

## Open questions

- Q1 (answered by the owner, #362): it stands in front of the map at the start of every run after the achievement.
- Q2: its path: the Root (where the serpent sleeps) or the Crown (where it arrives). Provisional: the Root.
- Q3 (answered by the owner, #362): the lift stays x1.1 to every stat it touches.
