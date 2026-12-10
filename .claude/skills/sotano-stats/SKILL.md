---
name: sotano-stats
description: Adding, balancing or presenting player stats, potion and practice modifiers, or the inventory stats panel.
---

# Player stats

- Start in `src/core/stats.ts`: `StatName`, `BASE_STATS`, `STAT_LIMITS`, `fmtStat`, and `StatSheet`. Effective value is (base + adds) × product of multipliers, clamped to limits; the last final override then wins. Add and remove modifier **sources**, not cached totals. The gameplay consumer determines integer/boolean semantics.
- Do not confuse an actual before/after value with an authored modifier. Use the existing localized unit formatters for effective values and `formattedMod` for deltas: signed addition, × for a factor, = for replacement. No sign communicated by colour alone. Keep healing (current HP) separate from max hearts.
- For a new stat, add its unique seven-row bitmap in `src/game/stat-glyphs.ts`, its two localized names (`stat.<name>`), units, gameplay limits, and tests. The inventory includes every stat; a player can tap a symbol to discover its name. For numeric displays use the shared SVG renderer, not emoji, icons based only on hue, or translated-text parsing.
- Potions: see `sotano-pociones`. `potion-stat-readout.ts` renders authored modifiers, Echo's actual copied stats and Berserker's shared formula. Keep special actions readable; use escaped text for notices and retain narrative in the book and translations. Timers use active gameplay seconds.
- Verify with `npm run typecheck`, `npx vitest run tests/stat-glyphs.test.ts tests/carried-game.test.ts tests/practice-card.test.ts tests/recipe-book.test.ts`, and check the drink toast, inventory and native touch/name disclosure. Do not change saves, RNG or simulation for a presentation-only change.
