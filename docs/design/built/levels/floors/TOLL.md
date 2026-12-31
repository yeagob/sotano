# The way down and the toll

Up: [floors](README.md) · Status: built.

Every floor's boss room holds the way down: a hole in its floor that leads to the next floor's start room. On the Roots (floor 0), new runs ask one offering after the practice of the threshold has been acquired (owner, 31 Dec 2026, #1380); an earlier saved run retains its free, open shaft. Below, the hole is shut until you pay its toll. Floors 0 to 4 ask for things from your hands and your pockets; floors 5 to 8 ask for practices. The way down from floor 9 is free, into silence.

## What the toll asks

| Floor | Asks for | Count |
|---|---|---|
| 0 | things: after the threshold practice, as on floor 1 | 1 |
| 1 | things: a block or a monster part from your hand, a key, a bomb or a heart | 2 |
| 2 | things | 3 |
| 3 | things | 4 |
| 4 | things | 5 |
| 5 | practices, held items | 1 |
| 6 | practices | 2 |
| 7 | practices | 3 |
| 8 | practices | 4 |
| 9 | none: the hole drops into silence | 0 |

On floors 0 to 4 the things you may give are a block or a monster part in your hand, a key, a bomb, or a heart. A monster part is one of the four kinds a projection leaves (flesh, heart, mind or essence, see [PARTS](../../projections/PARTS.md)); it is given away like a block. On floors 5 to 8 only practices you carry are accepted. Each eligible copy is a separate choice: matching copies show 1/2, 2/2 and so on, and each selected copy (with its own stacks) is given exactly once. Promised, harmful and companion practices stay bound to the run. The same opened hole cannot charge a second time.

The hearts are listed one by one, each with its own tile: every base heart that holds health (a part-filled one shows its quarters), then every bonus heart by its type (blue, stone, berserker). You choose exactly the number the floor asks, and each tile once. The window says what the choice costs before you pay: the bonus hearts given, the base hearts given, and the health left. Paying opens the hole at once, and a particle burst marks the place. Staying spends nothing. The first successful toll payment in a profile, on any floor, brings Morpheus back for one short card. He explains that going deeper into the unconscious and the world of dreams means leaving something behind to make room for something new. The profile keeps this one-time explanation on new runs and in its exported record. The existing starter bomb, loose rewards and breakable materials are legitimate options for the first offering. If Rebirth carried a capped copy of the threshold’s practice, touching it offers a different eligible practice from its own deterministic fork; only if no eligible draw exists is the already-mastered practice acknowledged at the threshold.

## What a heart costs

- **A base heart** costs one whole heart (8 damage points) of red health, even if the selected tile is partly filled. It never takes a heart container, so the capacity stays the same, and cannot use bonus-heart health for the difference. Some health must stay: a payment that would leave you with none is refused.
- **A bonus heart** (blue, stone, berserker) goes whole, with whatever it still holds. It never takes base health.
- The toll never lowers the capacity (`maxHearts`): no stat change, and nothing to restore at a new run (fixed in the 0.3.1-alpha.f3 hotfix; before it a base heart also took a container).

## The owner's line

The owner's text said that from the sixth level practices start, and gave a number of things per level. The build reads "the sixth" as floor 5, so practices start on floor 5 and the count rises from one there. The sentence "on the fifth, one practice" would move that to floor 4. That is open: see [TOLL-OPEN](../../../not-built/levels/TOLL-OPEN.md).

## Other rules

- A practice paid as the toll is lost: the player gives it up.
- A paid heart is a payment, not a hit: no halving, no invulnerability, and a toll never kills.
- Digging down is the other way, and it gets harder from floor 5: the rock under floors 5 to 8 holds lava ([LAVA-BELOW](LAVA-BELOW.md)).

Code: `src/content/levels.ts` (the toll by floor: the count and whether it asks for practices), `src/game/game.ts` (`payToll`: the payment, the capacity given up, the hole opening), `src/game/toll.ts` (the window's tiles and the heart plan: what a choice takes, or why it is refused), `src/game/hud.ts` (the window and its cost line). Tests: `tests/toll.test.ts`, `tests/toll-hearts.test.ts`.
