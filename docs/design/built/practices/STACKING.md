# Stacking practices

> Built: nine practices of the drink family grow with every potion or meal you drink. Part of [built/practices](README.md). Engine: `ItemDef.stack` in `src/items/types.ts`, installed by `src/items/inventory.ts`.

## The rule

Each held copy of a stacking practice has its own stacks, starting at 1 (the practice is never empty). Every drink of its kind adds one stack to that copy, up to a maximum. Each stack adds the practice's stat modifiers once more, and the stacks stay for as long as the practice is held. They are never lost on damage.

A drink is a **meal** when its potion is `meal` in `src/content/potions.ts`, otherwise a **potion**. A meal never stacks a potion practice and the reverse; Nourishment stacks on both.

## Stacking by default (every practice)

Built with issue #342; the rules are in [not-built/practices/STACKING-DEFAULT](../../not-built/practices/STACKING-DEFAULT.md). Every practice stacks unless its `ItemDef` says `stackable: false` (`isStackable`, `src/items/types.ts`). Unique copies can still grow from consumables: that progression is independent of copies.

- **A copy adds one step.** A second pickup of a practice installs its stat modifiers, hooks and `onGain` again. Two copies of +1 reach give +2.
- **No empty copies (issue #1499).** A practice whose second copy would only count toward its chakra is held once (`stackable: false`, `maxCopies: 1`): Patience, Art Therapy, Cut Ties with Toxic Relationships, Transmit Your Energy, Thought Stopping, Preserving Knowledge, Shield, Rule of Three, Walk Slowly and Prescience. A run saved with more copies continues with one.
- **Multipliers add their steps.** Copies of one practice with a multiplier above 1 add their increments: two copies of ×2 give ×3, three give ×4. Copies below 1 compound: two copies of ×0.7 give ×0.49, so a cost never reaches zero. Different practices still multiply with each other, as before.
- **Caps.** Every stat is clamped to `STAT_LIMITS` (`src/core/stats.ts`) after its layers and after a `final` value. Luck is held between −10 and 30 and reach between 1 and 24 blocks (both were uncapped). The other caps are unchanged.
- **Pools.** A stackable practice stays in the pools after it is gained, so a chest, a pedestal's fallback or any runtime draw can give it again. A practice drawn into the world counts as out until it is picked up or lost. A single practice leaves the pools when it is gained, as before (`ItemPools.gained`). A pedestal whose practice is held and stackable offers it again instead of drawing another.
- **Saves.** A save's plain ids load as before. A run saved before this change has its held stackable practices put back in the pools on restore (`ItemPools.reconcileHeld`). Reservations at run start do not change.
- **Effect text (issue #950).** A practice's explanation never mentions copies or their figures, in any language (owner, 2026-12-22). What a copy gives shows apart from it, only from two held copies on.
- **What each copy gives (issue #1482).** From two held copies on, the practice's detail in the pause menu marks the effect as *On its own* and adds one paragraph per extra copy held (*Copy 2*, *Copy 3*…). The pickup card shows the paragraph of the copy just taken first, then the effect, so a phone shows it without scrolling. A paragraph joins the written `copyEffects` of the practice (one text per copy from the second on, the last one repeats; translated in every catalog with the same numbers) with the stats that copy adds, generated from `copyMods` (`copyGain`, `src/game/practice-card.ts`; `copyStatGains`, `src/game/stat-glyphs.ts`). It says when a stat reaches its cap or was already there, and when a copy changes nothing else. A copy not held yet is never described.
- **Copy preview (issue #950).** It shows only from two held copies on, and never what a copy not held yet would do. With such a practice selected or hovered in the pause menu's inventory, the statistics panel shows each stat its last copy changes as one copy fewer → current, with the change and its unit (`statLegendRow`). The practice's card names the count in its title (Growth Mindset ×2) and shows, for each stat with its symbol, the steps from the held copies down to none (`practiceDetailHtml`, `stopCounts`). With one copy, and in the book and the practice editor, where nobody holds it, the title is the name alone and no step shows. Practices that work only through hooks (Stolen Fire) change no stat, and the card says so. The values come from a read-only counterfactual on the live sheet (`Inventory.statsWithCopies`): held copies past the count are left out, missing ones are added as the next copies would be gained, and synergies follow.
- **Not built yet:** dead copies (a stackable whose next copy would add nothing still draws), and the Roots pedestals keep their own rule of not offering a practice the player already holds (`reofferRoots`).

## The nine practices

| id | Name | Counts | Stat per stack | Max | Path | Quality | Inspired by |
|---|---|---|---|---|---|---|---|
| `teaceremony` | Tea Ceremony | potion | move speed +0.05 | 6 | mind | 1 | The Japanese tea ceremony (chadō) |
| `herbalism` | Stay Hydrated | potion | force +13 percentage points | 6 | body | 1 | — |
| `distillation` | Macerate | potion | jump +0.07 | 7 | mind | 1 | Maceration |
| `spagyric` | Practicing Alchemy | potion | cadence +14% and +0.2 s invulnerability initially; +7 percentage points and +0.1 s per potion | 7 | will | 1 | — |
| `mindfuleating` | Mindful Eating | meal | move speed +0.05 | 6 | body | 1 | Mindful eating (contemplative practice) |
| `breakingbread` | Breaking Bread | meal | force +0.35 | 6 | emotion | 1 | Sharing a meal as reconciliation (many traditions) |
| `harahachibu` | Eat Without Filling Up | meal | jump height +13 percentage points | 6 | body | 1 | Hara hachi bu, the Okinawan habit of eating until 80% full |
| `grace` | Give Thanks for Your Food | meal | fire rate +13 percentage points | 6 | emotion | 1 | — |
| `nourishment` | Nourishment | potion or meal | move speed +0.02, force +0.15, jump +0.025, fire rate +0.05 per second | 8 | body | 2 | Nourishment as care of the whole self |

Every practice carries the tag `nourish` and `potion` or `meal` (Nourishment carries both). Pools: `treasure` weight 0.5 each. Each practice starts at one stack when gained.

### Share Your Food (issue #1010)

Each copy gives the same additive force to its owner and to allied projection attacks, one step on pickup and one per meal, to six per copy. Hostiles and allied creatures do not gain it. The HUD notice appears only when that copy grows, including the meal that reaches six; it never repeats at six. If the player stat is already clamped, the notice mentions only allied force. Saved stacks and removal use the normal inventory path.

## Positive outcome

Every drink of a stacking practice only ever adds to it. No drink hurts the player, and a full stack never removes anything. Each toast states the total so far.

## Effect lines (the numbers the player reads)

- Tea Ceremony: every potion you drink: move speed +5%, up to 6 times (starts at 1).
- Stay Hydrated: one copy; +13% force on pickup, then +13 percentage points for each of the first five potions regardless of recipe, up to +78%.
- Macerate: only one copy. Jump height starts at +7%; each potion adds 7 percentage points up to +49% after six potions. Restoring legacy copies keeps the highest saved tier, without counting the same drinks twice.
- Practicing Alchemy: cadence +14% and invulnerability +0.2 s on pickup. Each of the first six potions adds another 7 percentage points and 0.1 s. One held copy only.
- Mindful Eating: every meal you eat: move speed +5%, up to 6 times (starts at 1).
- Breaking Bread: every meal you eat: force +0.35, up to 6 times (starts at 1).
- Eat Without Filling Up: one copy; +13% jump height on pickup, then +13 percentage points for each of the first five meals, up to +78%.
- Give Thanks for Your Food: one copy only. +13% fire rate on pickup; the first five meals add 13 percentage points each, up to +78%.
- Nourishment: every potion or meal you drink: move speed +2%, force +0.15, jump +2.5%, fire rate +0.05 per second, up to 8 times (starts at 1).

## Engine

- `ItemDef.stack?: { max, initial, stats }`. Stack modifiers use additive values or positive multiplier steps. A ×1.13 multiplier contributes thirteen additive percentage points per tier, not repeated compounding.
- `ItemApi.addStack(n = 1): number`, bound per held copy. It clamps to `max`, changes only the stat sheet (no hook is reinstalled inside an emit) and returns the new count. Synergies get a no-op.
- `ItemInstance.stacks`. Save format: a copy without stacks is still its plain id; a copy with stacks is `{ id, stacks }`. A plain legacy ID uses the initial tier where defined; legacy duplicate copies of unique practices keep only the highest restored tier. Restore clamps and drops invalid data.
- The drink hook has id `stack` and priority 60 (`src/content/items/stacking.ts`).
- The inventory detail shows `×n / max` per copy (`inv.stacks`).

## Open for the owner

- **Generation version**: the nine practices join the treasure pool, which changes the practices drawn on the floors. `GEN_VERSION` moves 37 to 38, and the rng golden and the easy-layout baselines are re-recorded at 38. Confirm at release.
- **Recipes**: the crafting table's recipes (`src/content/recipes.ts`) make potions only; no practice recipe exists yet (issue #112). The practices have no recipe until that is resolved.
- **Icons**: drawn by the main session, not yet through the Opus art gate (`sotano-art` §0).
- **Nourishment tags**: it carries both `potion` and `meal`, so a tag-based synergy would count it for either.
- **Stack toast at the cap**: the toast still names the capped total.
- **Spanish percentages**: written with a space before the percent sign, as in the dualprocess entry.

## Release 0.6: food and potion progression (issue #1195)

Tea Ceremony, Stay Hydrated, Macerate, Practicing Alchemy, Mindful Eating, Eat Without Filling Up, Give Thanks for Your Food and Nourishment have one copy and seven tiers. Tier 1 on pickup gives +14% to each affected stat; each of the first six qualifying meals or potions adds seven percentage points to +56%. Nourishment responds to both. These are consumption tiers, not extra practice copies. Legacy duplicate saves keep the highest tier. Share Your Food's legacy food buff remains untouched here; its independently approved redesign is pending.

The inventory recognizes `firstDouble: true`: the first stack counts twice, while the saved count and cap remain the real seven tiers. Additive and multiplier steps use the same count; a multiplier's increments are added in percentage points, not compounded per consumable. The old table above describes pre-0.6 behavior and is superseded by this section.
