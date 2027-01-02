---
name: sotano-potions
description: Potion discipline for The Roots. Use it EVERY time a potion is added, changed or removed, a recipe of the alembic changes, either recipe book (the Recipe Book of the Book of Secrets, or the Art of Nourishment's plant and mineral book) changes, or a potion does something other than heal or change stats (reroll, choose, duplicate, travel, a state). Covers what a potion is in the code, the anatomy of a new potion, the two-recipe rule (one vegan recipe, one recipe with parts of beings), the two-book rule, durations, potions that touch practices, the "not a cure" rule, how several agents add potions in parallel, and a checklist. Also use sotano-items, sotano-i18n, sotano-docs, sotano-design and sotano-art.
---

# The Roots potion skill

A potion is a short state, never medicine. Read the decision register first: [NEW-POTIONS](../../../docs/design/not-built/practices/potions/NEW-POTIONS.md) (every planned potion, its recipes, its owner questions and the build order). The built design is [laboratory](../../../docs/design/built/laboratory/README.md) and its [recipes](../../../docs/design/built/laboratory/recipes/README.md); the open design is [not-built potions](../../../docs/design/not-built/practices/potions/README.md).

## 1. What a potion is in the code

| Piece | Where | What it holds |
|---|---|---|
| Definition | `src/content/potions.ts` | `POTION_IDS` (the id list), `POTIONS` (one `PotionDef` each: `path`, `liquid` palette token, `duration`, and `heal`, `stats`, `locks`, `berserk`, `rebirth`, `echo`, `meal`), `DRINK_IDS` (every non-meal), the flask icon (`flaskIcon`: the shared bottle with the potion's liquid) |
| Recipes | `src/content/recipes.ts` | `RECIPES` (routes with at least one part of a being), `VEGAN_RECIPES` (routes made of materials only), `FAMILIES`, `FLESH_TONICS`, the matcher (`resolve`, most specific wins), the Echo, the Plain Tonic fallback |
| The alembic | `src/game/alembic.ts` | Bulb of 3 things, a positive intention brews, a negative one boils off, 3 brews (tree labs unlimited) |
| Timed effects | `src/game/potion-effects.ts` | Stats installed under `potion:<id>`, active gameplay seconds, another sip adds its time, saved with remaining and original time |
| Drinking | `Game.drink()` in `src/game/game.ts` | Instant heal, timed stats, special flags (`rebirth` asks first with the offer card); emits `drink` |
| Text | `src/content/potion-text.ts`, `src/i18n/locales/en.ts` and `es.ts` | `potion.<id>.name`, `potion.<id>.effect` (`{rooms}` is seconds) |
| Books | `src/game/recipe-book.ts` | `recipeBook('beings')` reads `RECIPES`, families, flesh tonics, Echo, fallback; `recipeBook('plant-mineral')` reads `VEGAN_RECIPES` only. Nothing is copied by hand |
| Containers | `src/content/tables/chests.ts`, `crates.ts` | Chests and crates draw a flask from `DRINK_IDS`, so every new drink enters them by itself; its tier weighs the draw (see §5, rule 6) |

Parts of beings (`src/content/parts.ts`): kinds `flesh`, `mind`, `heart`, `essence`; sources are projection patterns (path and lineage in `src/content/patterns.ts`), beings of imagination (`IMAGINATION_NAMES`, gifts at full growth) and exterior creatures (`ice-giant`, `mountain-goat`, `golden-eagle`, `harbour-ray`, `harbour-shark`: flesh, mind and heart only; potion paths in `EXTERIOR_POTION_PATH`). A recipe slot asks for a kind, narrowed by `pattern`, `lineage` or `path`, or for one of a list of `materials`.

## 2. The two-recipe rule

Every new drinkable potion ships with **two recipes, no fewer**:

1. **One vegan recipe** in `VEGAN_RECIPES`: materials only, no part of any being, no flask (a flask only goes in alone, to ascend: `ASCENTS`). Each slot names exactly one material; two or three slots; its multiset of materials is used by no other vegan recipe; it ties with nothing (`tests/vegan-recipes.test.ts` enforces all of this and that every drink has exactly one).
2. **At least one beings recipe** in `RECIPES`: at least one slot is a part of a projection, a being of imagination or a creature. It may add materials. It must not tie with any recipe at the same specificity, and a timed potion never takes flesh (only the Footing Tincture may; `tests/potions.test.ts`).

**Allowed vegan materials** (keys of `MAT`). Plants and the tree: `grass`, `leaves`, `youngleaf`, `log`, `bough`, `rootbark`, `oldbark`, `root`, `cavemoss`, `moss`, `bamboo`, `skywood`, `skyleaf`. Earth and minerals: `dirt`, `sand`, `stone`, `deepstone`, `obsidian`, `palestone`, `starstone`, `ore`, `copperore`, `tinore`, `quicksilverore`, `leadore`, `diamond`, `meteorglass`, `solarglass`, `starresin`, `cloud`.

**Never in a vegan recipe:** `ice` (a modifier: +60 s to a timed potion, never a base), unbreakable or model blocks (`bedrock`, `heartwood`, `sunseal`, `chest`, `chestopen`, `alembic`, `kitchen`, `pedestal`, the three frames, `bomb`, `air`), worked materials (`brick`, `loam`, `flagstone`, `rubble`, `wetbrick`, `ashlar`, `slate`, `darkbrick`, `crate`, `fencewood`), the branch-course blocks (`raftwood`, `dryleaf`, `palebough`, `shadebough`, `breathleaf`: the courses must stay crossable), `mist`, any part, any flask (the bulb refuses flasks). Before using a material, check in play that it breaks into a cube of itself and can be carried to an alembic. A material outside both lists is the owner's call.

## 3. The two-book rule

- The **beings recipe** is shown in the **Recipe Book** (`recipeBook('beings')`), opened while the Book of Secrets practice is held (`recipes` stat; the Roots lay it from mastery level 30).
- The **vegan recipe** is shown in the **Art of Nourishment** book (`recipeBook('plant-mineral')`, the Nourishment tab), opened while the `art-of-nourishment` practice is held or once it was ever discovered (`Game.recipeAccess`, the profile's discovered practices). Today it is found in runtime treasure loot. The owner's triggers (the achievement `tree.branches.all` that lays Walk Slowly, or winning the Panda) are planned, not built: see the register.
- Putting the recipe in the right array is all a page needs; both books read the data. Neither book changes what the alembic brews.

## 4. Anatomy of a new potion (one PR per potion)

1. **Id**: kebab-case, stable (saves hold it). Append it to `POTION_IDS`.
2. **Definition**: append to `POTIONS` with `potion(id, path, liquid, duration, extra)` and its `tier` (1, 2 or 3, from the register; the field is added by the potion action seam, #398). `path` is `body`, `mind`, `emotion` or `will`. `liquid` is a palette token used by no other drink (`tests/potion-effects.test.ts`), passed through the `sotano-art` gate; `light.*` only for a light concept.
3. **Duration**: `INSTANT`, `ROOMS(n)` (n × 60 s: 2 = 120 s Tincture strength, 3 = 180 s Cordial) or `FLOOR` (240 s). Ice adds 60 s to a timed potion, nothing to an instant one. Another sip adds time, never strength. `sips` in `extra`: 3 for what helps for a while, none for what transforms; the duration and heal are the whole bottle's and are divided between its sips ([sips and ascent](../../../docs/design/built/laboratory/SIPS-AND-ASCENT.md)). A potion that only acts (reroll, travel, choose, start a state) is `INSTANT`.
4. **A special action** (anything beyond heal and stats) is a field on `PotionDef`, read in `Game.drink()` before the flask leaves the hand. Rules: if it cannot act here (no target, sandbox for travel, a sealed fight, a realm transition) the drink is refused with the denied sound and a toast, **the flask stays in hand**, and no `drink` event fires. An irreversible action asks first with the existing offer card, as the Rebirth Draught does (`sotano-popups`: Presence offer, or Presence choice for a pick). `drink` is emitted only when the action happens. A potion that asks first returns `{ acted: false, asked: true }` (issue #345): the flask waits in hand, with no sound and no `drink`; the answer runs the action and the drink, or "Not yet" keeps the flask. The Reconsidering Tincture is the example; its card names the practice through the `params` of `presenceOfferCard`.
5. **Text**: `potion.<id>.phrase` (its own phrase, unique, short enough for its wall panel), `potion.<id>.name` and `potion.<id>.effect` in `en.ts` and `es.ts`, appended after the last `potion.*` pair; any refusal, question or answer keys as `potion.<id>.<what>`. Same numbers in both languages; seconds through `{rooms}`. `sotano-i18n`.
6. **Recipes**: append one entry to `VEGAN_RECIPES` and one or more to `RECIPES` (§2), exactly as written in the register.
7. **Icon**: the shared bottle (`flaskIcon`) takes the liquid; nothing else to draw unless the register says so.
8. **Tests**: keep green `tests/vegan-recipes.test.ts`, `recipes.test.ts`, `potions.test.ts`, `potion-effects.test.ts`, `potion-variants.test.ts`, `recipe-book.test.ts`, `nourishment-book.test.ts`, `alembic.test.ts`, `crate-flask.test.ts`. Add one test file per potion, `tests/<id>.test.ts`: both recipes brew it in every order and with ice; the effect happens; every refusal keeps the flask and emits no `drink`; the text exists in both languages.
9. **Docs**: a document for the potion in `docs/design/not-built/practices/potions/` while it waits for the owner's acceptance (moved to `built/laboratory/recipes/` once accepted, with a row in both tables of its README); its section in NEW-POTIONS gets "Status: built in code, waits for the owner's acceptance". RNG.md if it draws randomness; the input docs if it adds a control.
10. **Changelog**: `docs/changelog.d/<issue>.md` (skill `changelog`).
11. **Sound and feel**: `sotano-sound` for the drink and the action; `sotano-feature` for the quality bar.

## 5. Rules

1. **Not a cure.** No potion text says cure, treatment, therapy, medicine, medication or dose, in any language (`tests/potion-effects.test.ts` holds the banned list). A potion is a preparation of what a pattern left behind; drinking it is a short state.
2. **Deterministic brewing.** Recipes are content, never seed: the same bulb brews the same flask in any order, in every run.
3. **Runtime randomness only.** A potion that draws (a reroll) draws on the runtime `loot` stream through `ItemPools`, never `Math.random()`, never a structure stream, so no seed's layout moves.
4. **Potions and practices.** A potion never edits the inventory by hand: it uses `Inventory.gain`/`lose` and asks `ItemPools` for draws, so the stacking and pool rules of issue #342 apply by themselves ([STACKING-DEFAULT](../../../docs/design/not-built/practices/STACKING-DEFAULT.md)). **Stacking is the default:** every practice may be held as several copies, each adding one more step to its stats, unless it carries `stackable: false` (the owner marks those one by one); a taken stackable practice stays in the pools. A potion never rerolls, duplicates or offers a practice that no pool draws (`isHandedOut`: sky, Covenant, Roots, unlock, secret) or that has a `rarity` (`special`, `unique`). A rerolled practice leaves with its drink stacks; the new one is a fresh gain (its `onGain` runs, it starts at stack 1). **Duplication** gives one permanent extra copy through `Inventory.gain`, of any held or lying practice that is stackable, drawable and without a rarity: version A (Twinning Draught, built with the chooser of #346) the last practice taken, or any held one the player picks; version B (Reflecting Draught) a practice lying in the room, which stays where it lies. A `stackable: false` practice is never duplicated, and never offered by a chooser when already held.
5. **Travel.** A potion that moves the player across realms goes through the realm loader (`sotano-realms`), never a raw teleport between realms; it is refused in the sandbox and during a transition. A travel potion is spent on use, has no limit per run, and works from any floor and any place on the surface; it is refused (flask kept) in the sandbox, during a transition, in a sealed fight and at its own destination. The Rebirth Draught is the one potion limited per run: a reborn run cannot be reborn again.
6. **Containers and tiers.** Every potion is found as well as brewed: a new id in `DRINK_IDS` enters the chest and crate flask lists by itself. Every potion has a `tier`: 1 common, 2 uncommon, 3 rare. Per-potion weights: chests 6, 3, 1; crates 3, 1 and never tier 3 (tier 3 is found only in chests). A new drink moves container draws: flag it in the PR so the orchestrator re-records the pins.
7. **Book icons.** Every ingredient is drawn with its real icon (materials, parts by kind and source). Issue #358 covers the category chips still drawn as text.
8. **Names are proposals** until the owner confirms them (`sotano-lore`); never a trademark.

## 6. Parallel implementation

- **One potion per agent, one branch and one PR per potion** (`feature/<issue>-<slug>` from `origin/develop`, a worktree, `sotano-github`).
- **Never touch another potion's entries.** The shared registries are append-only, each at its one place: `POTION_IDS` (end of the list), `POTIONS` (end of the record), new `PotionDef` fields (end of the interface), `RECIPES` and `VEGAN_RECIPES` (end of each array), the `potion.*` keys in `en.ts` and `es.ts` (after the last pair), the tables of the recipes README. A merge conflict there is resolved by keeping both sides.
- **A shared seam is built once**, by the PR the register names as its owner (stacking by default, the potion action seam and tiers, travel, the room's practices finder, the held-practice reroll core, the held-practice chooser). Other PRs wait for it or build on its branch; they never build their own copy.
- **The held-practice reroll core (#345, built):** `rerollHeld(inventory, pools, { uid, pool }, rng)` in `src/items/pool.ts` (its header documents it). It replaces ONE held copy, by its uid, with a draw from ONE named pool on the caller's runtime stream (`stream('loot')`), and returns null, with nothing changed and no draw, when nothing qualifies. `lastRerollable(inventory, pools, pool)` is the default copy: the most recently gained rerollable one. #344 (reroll all) calls the core once per held copy; #346 (chosen) passes the uid the player picked; the duplication potions use `Inventory.gain` and need no core. Never copy the logic into a potion.
- Pins: if a change moves a golden hash or a container draw, the orchestrator re-records the pins once per iteration (`sotano-items` rule 19), never the implementing agent.

## 7. Checklist for an implementer

- [ ] Read the potion's section in NEW-POTIONS; it is not marked blocked.
- [ ] Worktree on `feature/<issue>-<slug>` from `origin/develop`; the seams it needs are merged.
- [ ] Id appended to `POTION_IDS`; definition appended to `POTIONS` with its path, a unique liquid, the duration and the tier from the register.
- [ ] Special action read in `Game.drink()`; refusals keep the flask and emit nothing; irreversible actions ask first.
- [ ] One vegan recipe appended to `VEGAN_RECIPES`, one or more beings recipes to `RECIPES`, exactly as the register says.
- [ ] Name, phrase, effect and every refusal or question in `en.ts` and `es.ts`, same numbers, no banned word.
- [ ] `tests/<id>.test.ts` added; the potion test files above still pass.
- [ ] Both books show the potion (beings route in the Recipe Book, vegan route in Nourishment), checked in the browser in English and Spanish, desktop and touch.
- [ ] Design document added, register status updated, changelog fragment written.
- [ ] `npm run typecheck && npm test` pass; the link check passes (`sotano-docs` §5).

## 8. Validation that applies to every potion

Simultaneous effects, time across realms, pause, re-drinking, ice, the alembic's brew limit, and old and new saves through Continue and export/import. The HUD shows timed effects as flasks in two columns under bombs and keys, each emptying as its time runs out, on desktop and mobile, told apart by more than colour. Instant effects have no HUD flask. Do not cap concurrent effects silently. Save both remaining and original duration; migrate legacy room and floor counters without resetting a run. The Plain Tonic fallback never counts as a recipe. Parts given by beings of imagination resolve through the species' potion affinity; the habitat snapshot keeps their growth claims across Continue, and a shrink or regrowth never rolls a gift again.
