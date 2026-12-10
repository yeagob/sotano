# New potions: decision register

Status: proposal. The owner asked for every potion issue to be built, each new potion with two recipes, one vegan and one with parts of beings, each in its own book, and delegated the choice of ingredients (2026-12-10). The ingredients below are decided under that delegation; every name, number and answer marked "proposal, to confirm" waits for the owner. Index: [potions](README.md). How to build one: the `sotano-potions` skill (`.claude/skills/sotano-potions/SKILL.md`).

## The rules every potion here follows

- **Two recipes.** One vegan recipe (materials only, from the skill's allowed list, appended to `VEGAN_RECIPES`) and at least one recipe with a part of a projection, a being of imagination or a creature (appended to `RECIPES`).
- **Two books.** The beings recipe appears in the Recipe Book of the Book of Secrets; the vegan recipe in the Art of Nourishment's book (the Nourishment tab). Both books read the recipe arrays, so no page is written by hand.
- **Brewed only.** No new potion enters the chest or crate flask lists (proposal, to confirm; see the potion action seam).
- **Instant actions.** Every potion here acts once when drunk. When it cannot act, it is refused, the flask stays in the hand and no `drink` event fires. An action that cannot be undone asks first with the offer card, as the Rebirth Draught does.
- **A short state, never medicine.** No text calls a potion a cure, a treatment, a therapy, a medicine, a medication or a dose.

## Build order

The vegan book itself is built (see [the vegan book](#the-vegan-book-art-of-nourishment-issue-379)); step 1 adds the owner's unlocks to it. Steps on the same line can run in parallel, one agent and one PR each.

| Step | Work | Issue | Needs | Ready |
|---|---|---|---|---|
| 1 | The vegan book's owner unlocks (Every Way Out, the Panda won) | #379 | none | ready |
| 1 | Potion action seam, with the Starlight Draught as its first user | #398 | none | ready |
| 1 | Recipe Book icons for category ingredients | #358 | none | ready |
| 2 | Homeward Draught (owns the travel seam) | #430 | step 1 seam | ready |
| 2 | Fresh Eyes Tincture (room reroll) | #343 | step 1 seam | ready |
| 2 | Reconsidering Tincture (owns the held-practice reroll core) | #345 | step 1 seam | ready |
| 3 | Canopy Draught | #379 | Homeward Draught's travel seam | ready |
| 3 | Shedding Draught | #344 | the reroll core | ready |
| 3 | Discernment Elixir (owns the held-practice chooser) | #346 | the reroll core | ready |
| 4 | Practice stacking and pool rules | #342 | the owner's answers | blocked |
| 5 | Twinning Elixir | #311 | #342 and the chooser | blocked |
| 6 | Elixir of Choice | #347 | the owner's rare item, #342, the chooser | blocked |

**Not to be implemented yet:** the Twinning Elixir (#311: a second copy of a practice depends on which practices may be held twice, #342, and the owner has not confirmed what "duplicate" means) and the Elixir of Choice (#347: its rare creature item is the owner's to choose, and nobody may pick it). Issue #342 itself is not started until the owner names the stacking practices.

**#342 does not block the reroll family.** The rerolls ask `ItemPools` for every draw and use `Inventory.gain` and `lose`, so the pool and stacking rules of #342 apply to them by themselves when they land. Under today's rules a practice already taken is never drawn again.

## Shared seams

Each seam is built once, by the PR named here. Other PRs wait for it.

| Seam | Owner PR | What it is |
|---|---|---|
| Potion action seam | #398 (Starlight Draught) | An optional action field on `PotionDef`, read in `Game.drink()` before the flask leaves the hand; the refusal path (denied sound, toast, flask kept, no `drink`); a frozen list of the 27 drinks that containers may give, so new potions stay out of chests and crates and old seeds keep their container draws (proposal, to confirm) |
| Travel | #430 (Homeward Draught) | Moving the player to a named place of the main world, through the realm loader from the sky, Totality or a dimension; refused in the sandbox, during a transition and in a sealed fight |
| Held-practice reroll core | #345 (Reconsidering Tincture) | Replace one held copy with a draw from `ItemPools` on the runtime `loot` stream: never the same practice, never a practice no pool draws or one with a rarity; the old copy leaves with its stacks; the new one is a fresh gain |
| Held-practice chooser | #346 (Discernment Elixir) | The Presence choice card (`presenceChoiceCard`) listing the held practices that qualify, on keyboard and mouse, gamepad and touch (`sotano-controls`, `sotano-popups`) |

## Starlight Draught (issue #398)

- **Name:** Starlight Draught, *Brebaje de luz estelar* (proposal, to confirm). **Id:** `starlight-draught`. **Path:** will. **Liquid:** `light.gold`.
- **Effect:** starts the star state, with the star heart's rules: 30 seconds untouchable, touching a projection deals the player's damage as contact damage every half second, and a second star resets the time to 30, never adds to it. It sets the same state the star heart sets (`starT`, `STAR_SECONDS`), so every rule of the state applies whichever source started it.
- **Duration:** instant (the state keeps its own 30-second timer and HUD; ice adds nothing).
- **Heal:** none; the potion only starts the state (proposal, to confirm: the star heart also heals).
- **Vegan recipe:** meteor glass + diamond (both from the desert's Diamond Castle).
- **Beings recipe:** a heart of the golden eagle + meteor glass (`{ part: 'heart', pattern: 'golden-eagle' }`, `{ materials: [meteorglass] }`).
- **Books:** beings route in the Recipe Book, vegan route in Nourishment.
- **Decided:** a new potion, not an existing one. **Owner:** name, no heal.
- **Builds:** the potion action seam.

## Homeward Draught (issue #430)

- **Name:** Homeward Draught, *Brebaje del regreso* (proposal, to confirm). **Id:** `homeward-draught`. **Path:** emotion. **Liquid:** `mat.root.hi`.
- **Effect:** takes the player to the Roots, floor 0, at the place where a run begins. The run goes on: practices, hand, hearts, keys and active potions stay. It works from any floor, the surface, the tree, the sky and Totality.
- **Asks first:** "Go back to the Roots?" with "Go home" and "Not yet" (offer card). "Not yet" keeps the flask. The flask is spent on yes (proposal, to confirm; #430 left "spent or kept" open).
- **Refused:** in the sandbox, during a realm transition, and while a room is sealed by a fight (proposal, to confirm). Nothing in the world changes: floors keep their state.
- **Duration:** instant.
- **Vegan recipe:** living root + root bark.
- **Beings recipe:** a heart of an emotion pattern + living root (`{ part: 'heart', path: 'emotion' }`, `{ materials: [root] }`).
- **Conflict with the issue:** #430 says "not a vegan potion"; the owner's later rule gives every new potion a vegan recipe, so it has one. To confirm.
- **The tree's base:** #379 asks for a potion "back to the roots, well, to the base of the tree" and asks whether it is one potion or two. Proposal, to confirm: this one potion answers it, and the crown has its own (the Canopy Draught).
- **Builds:** the travel seam (`sotano-realms` round trip test).

## Canopy Draught (issue #379, the crown)

- **Name:** Canopy Draught, *Brebaje de la copa* (proposal, to confirm). **Id:** `canopy-draught`. **Path:** mind. **Liquid:** `mat.skyleaf.hi`.
- **Effect:** takes the player to the Leaves room at the crown of the giant tree, beside its laboratory. The crown's story is grown first if it has not grown yet.
- **Made only from the crown:** both recipes use young leaves, which grow in the crown, and the beings recipe a part of a Leafling, the being of the crown. Drinking needs the crown visited at least once in any run (the profile's first visit of the canopy, the record the achievement `climb.crown` reads); otherwise it is refused and kept.
- **Asks first, refusals, the run going on:** as the Homeward Draught.
- **Duration:** instant.
- **Vegan recipe:** young leaves + young leaves.
- **Beings recipe:** a body of the Leafling + young leaves (`{ part: 'flesh', pattern: 'leafling' }`, `{ materials: [youngleaf] }`). Leafling parts are gifts at full growth, never taken by harm.
- **Check before building:** young leaves break into a young-leaves cube, not plain leaves.
- **Needs:** the travel seam.

## Fresh Eyes Tincture (issue #343)

- **Name:** Fresh Eyes Tincture, *Tintura de ojos nuevos* (proposal, to confirm). **Id:** `fresh-eyes-tincture`. **Path:** mind. **Liquid:** `ore.quicksilver.hi`.
- **Effect:** every practice lying uncollected and visible in the room the player stands in, on a pedestal or on the floor (including practices spilled from a chest already opened), is drawn again from the same pool that room uses (treasure, vault or boss; a chest's practice from the treasure pool), once per potion, on the runtime `loot` stream. Held practices and other rooms do not change.
- **Unopened chests are not touched** (owner, 2026-12-09, which replaces the issue's earlier "contents of unopened chests" proposal). To confirm when the owner reviews the scope.
- **Refused:** when the room has no uncollected visible practice, or outside a room (the surface, the tree, the sky): the flask is kept.
- **Again:** a second potion rerolls the room again; there is no per-room lock.
- **Duration:** instant.
- **Vegan recipe:** living root + quicksilver ore.
- **Beings recipe:** a mind of the Distraction lineage + quicksilver ore (`{ part: 'mind', lineage: 'distraction' }`, `{ materials: [quicksilverore] }`).
- **Answered here:** found in a pool or brewed? Brewed only, the easiest of the reroll potions.

## Reconsidering Tincture (issue #345)

- **Name:** Reconsidering Tincture, *Tintura de la reconsideración* (proposal, to confirm). **Id:** `reconsidering-tincture`. **Path:** mind. **Liquid:** `ore.verdigris.hi`.
- **Effect:** the practice gained most recently that can be rerolled is replaced by a new draw from the treasure pool, never the same practice.
- **Asks first:** the card names the practice that will go ("Let go of {practice}?"). "Not yet" keeps the flask.
- **Refused:** when no held practice can be rerolled.
- **Stacks:** if that practice is held more than once, only the most recent copy changes (proposal, to confirm; #346 proposed all copies for the chosen reroll).
- **Duration:** instant.
- **Vegan recipe:** dirt + quicksilver ore.
- **Beings recipe:** a mind of Rumination + quicksilver ore (`{ part: 'mind', pattern: 'rumination' }`, `{ materials: [quicksilverore] }`).
- **Kept by the owner** (2026-11-26): its own potion, not replaced by #346.
- **Builds:** the held-practice reroll core.

## Shedding Draught (issue #344)

- **Name:** Shedding Draught, *Brebaje de la muda* (proposal, to confirm). **Id:** `shedding-draught`. **Path:** body. **Liquid:** `mat.oldbark.hi`.
- **Effect:** every held practice that can be rerolled is replaced, copy by copy, by a new draw from the treasure pool. The player holds the same number of practices. Practices that cannot be rerolled stay.
- **Asks first.** "Not yet" keeps the flask. **Refused:** when nothing held can be rerolled.
- **Open questions, answered by proposal, to confirm:** the new practices come from the treasure pool; the removed ones leave at once with their stacks; the same practice never comes back in the same draw.
- **Duration:** instant.
- **Vegan recipe:** old bark + quicksilver ore + young leaves.
- **Beings recipe:** a heart of a body pattern + a mind of a body pattern + quicksilver ore (`{ part: 'heart', path: 'body' }`, `{ part: 'mind', path: 'body' }`, `{ materials: [quicksilverore] }`).
- **Kept by the owner** (2026-11-26). **Needs:** the reroll core.

## Discernment Elixir (issue #346)

- **Name:** Discernment Elixir, *Elixir del discernimiento* (proposal, to confirm). **Id:** `discernment-elixir`. **Path:** mind. **Liquid:** `ore.tin.hi`.
- **Effect:** the player chooses one held practice that can be rerolled; it is replaced by a new draw from the treasure pool, never the same practice. If it is held more than once, all its copies become one copy of the new practice (the issue's decision, to confirm).
- **The choice:** the Presence choice card lists the qualifying practices; closing it without a choice keeps the flask. **Refused:** when nothing held can be rerolled.
- **Hardest of the reroll potions;** the Elixir of Choice stays the hardest potion overall. Diamond is in both recipes, as the owner asked.
- **Duration:** instant.
- **Vegan recipe:** diamond + quicksilver ore + star stone.
- **Beings recipe:** an essence of a mind pattern + a heart of a will pattern + diamond (`{ part: 'essence', path: 'mind' }`, `{ part: 'heart', path: 'will' }`, `{ materials: [diamond] }`).
- **Needs:** the reroll core. **Builds:** the held-practice chooser.

## Twinning Elixir (issue #311) — blocked

- **Name:** Twinning Elixir, *Elixir gemelo* (proposal, to confirm). **Id:** `twinning-elixir`. **Path:** emotion. **Liquid:** `mat.meteorglass.hi`.
- **Effect (proposal, to confirm, option 1 of the issue):** the player chooses one held practice that may be held twice and gains one more copy of it for the run, so its effect counts twice under the per-copy rules.
- **Which practices:** those #342 declares duplicable; until then the default is the Echo's rule (only stats, no hooks, stacks, weapon or one-shot gift, no heart containers or carry), plus practices with `copyStats`. Never a practice no pool draws, never one with a rarity.
- **Duration:** instant.
- **Vegan recipe:** meteor glass + tin ore + quicksilver ore (glass backed with tin and quicksilver, the old way of making a mirror).
- **Beings recipe:** an essence of the Comparison lineage + meteor glass + tin ore (`{ part: 'essence', lineage: 'comparison' }`, `{ materials: [meteorglass] }`, `{ materials: [tinore] }`).
- **Owner question:** "Does duplicating a practice mean one more permanent copy of a practice you choose (option 1), and may it be limited to practices made only of stats until #342 lists the ones that stack?"
- **Needs:** #342 and the chooser.

## Elixir of Choice (issue #347) — blocked

- **Name:** Elixir of Choice, *Elixir de la elección* (proposal, to confirm). **Id:** `choice-elixir`. **Path:** will. **Liquid:** `mat.starresin.hi`.
- **Effect:** the player chooses any practice of quality 0 to 3 (Tier 4 or below) and gains it. Never listed: a practice with a rarity, a practice no pool draws, a held practice #342 does not let be held twice. The hardest potion of the game.
- **Duration:** instant.
- **Beings recipe:** diamond + diamond + the rare item of a rare creature. **The rare item is the owner's to choose; nobody picks it.**
- **Vegan recipe:** diamond + diamond + a third material in place of the creature item; proposal, to confirm: solar glass.
- **Owner questions:** "Which rare creature, and which of its items, goes into the Elixir of Choice?" and "For the vegan recipe, which material replaces that item (proposal: solar glass)?"
- **Needs:** the owner's answers, #342 and the chooser (a long list: the choice card must scroll).

## The vegan book, Art of Nourishment (issue #379)

Built (PR #780): the practice `art-of-nourishment`, ordinary treasure loot, opens the Nourishment tab; its first genuine acquisition is kept in the profile, so the book stays open in later runs. Every drinkable potion already has its vegan route (#709).

**Not built: the owner's unlocks.** #379 asks for the book to unlock permanently with the Slow Walking achievement or by defeating the Panda. Proposal, to confirm:

- **Every Way Out** (`tree.branches.all`, the achievement that lays Walk Slowly) and **winning the Panda** (the guardian of sky floor 1, won by 24 positive hits; it is never defeated) each record the Art of Nourishment as discovered, in the record the book already reads. No new achievement and no save migration.
- The practice stays in the treasure pool as a third way in.
- Owner question: "Keep the practice in the treasure pool as well as the two unlocks?"

**Also in #379, not about the vegan book:** the first book (the Book of Secrets) as a permanent unlock that leaves its pool once earned. Today it opens only while held, and the Roots lay it from mastery level 30. It stays a separate sub-issue.

## Issues that are not potions

| Issue | What to do |
|---|---|
| #379 | Split. Built: the tree laboratories (generation 55), the vegan route of every potion (#709), the Art of Nourishment book (#780). Still to do: (a) the owner's unlocks of the vegan book, step 1; (b) the Canopy Draught; (c) the tree's base, given to the Homeward Draught (#430), to confirm; (d) the Book of Secrets as a permanent unlock |
| #735 | Split. Built in PR #745 (merged as a draft): the exterior creatures' flesh, mind and heart parts, their potion paths, seeded drops on a genuine defeat and saved claims. Still to do: (a) the checks the PR left open: pickup and restore in real play, each creature's part through an alembic, the part icons in the art gallery, an independent review; then close #735; (b) creature icons in the Recipe Book, with #358. The Starlight Draught uses the golden eagle's heart |
| #358 | Recipe Book icons. Part and material icons are already drawn in potion recipes. Still text only: meals and offerings (their part chips get no icon), "any part", the family and flesh lines without a source, the Echo and the Plain Tonic rules. Ready now, in parallel |
| #342 | Blocked on the owner's list of stacking practices. Needed by #311 and #347, not by the rerolls |
| #340 | Umbrella. Its scope says "Excluded: potions", yet its update lists the potion issues as its children; keep them as children for tracking, built under this register |
| #112 | Out of scope. The crafting table makes practices, not potions; potions may later be one of its inputs. Nothing here waits for it |

## Corrections to the issue texts

- **#379:** the vegan book does not unlock by an achievement or the Panda: it is a treasure practice (PR #780). There is no "Slow Walking achievement" id: the achievement is Every Way Out, `tree.branches.all`, which lays Walk Slowly (`walk-slow`). The Panda is won, never defeated. The tree laboratories stand in the first trunk hall and the Leaves room, not on the floor of the branches, and never go cold.
- **#735:** its core was merged in PR #745; the issue is still open for the checks.
- **#358:** part and material icons are already drawn in potion recipes.
- **#340:** its export lists #344 and #345 as "superseded by #346"; the owner kept both on 2026-11-26.
- **#343:** the decision to reroll the contents of unopened chests is replaced by the owner's follow-up of 2026-12-09 (visible pickups only).
- **#347 and #346:** the diamond is built (`MAT.diamond`, tracked in #661, not #337).
- **Containers:** chests and crates draw their flask from every drink, so the Rebirth Draught can already come out of a crate, and any new drink would too until the frozen list exists.
- **Stale built text:** [RECIPE-BOOK](../../../built/practices/RECIPE-BOOK.md) still says a separate future book will cover the plant and mineral routes; that book is built. The Echo's row in [OPEN-QUESTIONS](OPEN-QUESTIONS.md) still counts sealed rooms; durations are seconds.

## Open questions for the owner

Each has the default this register builds with.

| # | Question | Default |
|---|---|---|
| 1 | The names of the nine potions, English and Spanish | As written in each section |
| 2 | Are new potions brewed only, never found in chests and crates? | Yes |
| 3 | Does the Starlight Draught heal, as the star heart does? | No |
| 4 | Is the Homeward Draught spent, and does it ask first? | Spent on yes; asks first |
| 5 | May travel and reroll potions be drunk during a sealed fight? | Travel no; rerolls yes |
| 6 | Does one Homeward Draught also answer "the base of the tree" in #379? | Yes; the crown has its own potion |
| 7 | #430 said "not a vegan potion": keep the vegan route the new rule gives it? | Yes |
| 8 | Which pool do held rerolls draw from? | The treasure pool |
| 9 | A practice held more than once: the last reroll changes one copy, the chosen reroll all copies? | Yes |
| 10 | Duplication is one more permanent copy, limited to stats-only practices until #342? | Yes (blocks #311) |
| 11 | The rare creature item of the Elixir of Choice, and its vegan stand-in | Owner only; stand-in solar glass (blocks #347) |
| 12 | The vegan book also opens with Every Way Out and the Panda, and stays in the treasure pool? | Yes to all three |
