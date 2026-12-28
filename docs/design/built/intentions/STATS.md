# The stats of the shot

The numbers that shape an intention's force and flight, and what each one does to the player's play.

Part of [intentions](README.md).

## What the player sees and feels

- The shot is tuned by eight stats. Every item that touches the shot changes one or more of them.
- **Force** is an intention's strength; on contact, the target and the intention's polarity determine whether that force harms, heals, or helps bring the target to your side. **Mining** is the force it applies to a block. They are separate: a practice can make you a good fighter and a poor miner, or the reverse.
- Fire rate is how many intentions leave per second while you hold cast.
- Shot speed is how fast an intention leaves: at base it crosses sixteen blocks a second.
- **Straight flight** is how long it flies before gravity starts to pull it down: at base, half a second. Shot speed × straight-flight time determines how far it travels before falling.
- Shot Drop (Caída del disparo) is the intention's gravity after that flight; it does not affect the player’s fall.
- Size is how big the intention is, and so how easily it meets a target.
- Luck is recorded but does not change the shot. It weights the loot: which reward or chest item a room gives you, and how often a chest favours the build you are growing ([CHESTS.md](../chests/CHESTS.md#luck-and-your-build)).

## Base values

| Stat | Base | What it does |
|---|---|---|
| Force | 3.5 | Per-intention strength against actors; the target and polarity determine its effect |
| Fire rate | 2.7 | Intentions per second while cast is held |
| Shot speed | 1 | Launch speed, sixteen blocks a second at 1 |
| Straight flight | 1 | Half a second before gravity starts to pull the shot down |
| Shot Drop (`gravity`) | 1 | Fall rate after the flight, twenty-two blocks a second squared at 1 |
| Size | 1 | Radius of the intention, 0.12 blocks at 1 |
| Luck | 0 | Weights the loot tables (rewards and chests) and favours your build in chests |
| Mining | 3.5 | Block damage per intention before armour |

Most of these stats have a floor and a ceiling, so that no practice pushes a shot past its limits. The limits are in the same file as the base values.

## The rule behind it

Force and mining are separate numbers on purpose: mining is its own lever, so items can make a strong fighter who is a poor miner, and the reverse.

## Open questions

None recorded for the built stats. The other meaning of luck, a chance of special effects with a base of zero, is an idea that is not built: see [not-built/intentions/LUCK.md](../../not-built/intentions/LUCK.md).

Code: `src/core/stats.ts` (the base values and limits, lines 27-49), `src/combat/intents.ts` (the spec made from the stats, lines 11-32).

## Reading stats in play

Numerical potion readouts, practice changes, and the pause inventory use the same seven-pixel symbols. A factor starts with ×, a flat gain with +, and a final replacement with =. The inventory is the legend: each symbol has its localized name and current effective value visible without a tap. Compact notices still use just the symbol and number. Shape and signs remain meaningful without colour. The straight-flight glyph is a parabolic arrow, movement speed is a boot, and the post-hit invulnerability duration uses a shield. Timed drinks include seconds, while non-numerical effects retain their instructions. Symbols are presentation only: the stat sheet, caps, source stacking and saves are unchanged.

The inventory opens with the statistics legend expanded. The chakra tree starts collapsed and expands once when the first chakra is open, including on a continued run that already has one. The player can collapse either section afterward; redrawing the inventory preserves that choice for the current game. This is presentation only and changes no statistic or saved-game data. (#753)
