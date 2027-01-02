# Sips, ascent and phrases

Up: [laboratory](README.md) · built ([#1493](https://github.com/yeagob/sotano/issues/1493)).

Alchemy joins matter and energy, and everything aspires to be the best version of itself. Objects have a personal legend too: we help them walk their path and they help us walk ours. These three rules apply that to everything that is drunk or eaten.

## Sips

What helps you for a while is taken in sips; what transforms you is drunk whole.

| Sips | Drinks |
|---|---|
| 3 | Every timed potion that lends a strength, the Echo, the Mending Tonic, the Full Restoring Draught, the [Elixir of Opportunity](recipes/KAIROS-ELIXIR.md) |
| 2 | Restoring Draught |
| 1 | Plain Tonic, Questioning, Berserker, Rebirth, Starlight, the rerolls, the travel potions, Choice, Twinning, Reflecting, and both meals |

- A whole bottle gives what it gave before: its time and its heal are divided between its sips.
- Another sip while the effect is active adds its time. It never stacks the strength.
- The bottle empties in the hand and in its slot, where small dots count the sips left. The sips left are saved with the run.
- A bottle counts as one drink, at its first sip: practices that answer to drinking, and the cost of Toxicity, act once.

## Ascent

A potion alone in the alembic, given a positive intention, becomes the next version of itself. It costs one of the alembic's brews.

- Tincture, Cordial, Elixir, in each of the four types.
- Plain Tonic, Mending Tonic, Restoring Draught, Full Restoring Draught.
- A Small Meal cooked again in the kitchen becomes a Hearty Meal. It costs one cook.

A potion shares the bulb with nothing. One that is already fulfilled is refused and kept. Sips already drunk do not come back. The steps are in `ASCENTS` (`src/content/potions.ts`).

## Phrases

Every potion and meal has its own phrase, in every language (`potion.<id>.phrase`). It is shown in the in-hand card, in the notice of the first sip, in the recipe books and under the bottle on its wall panel.

Tests: `tests/potion-sips.test.ts`, `tests/potion-effects.test.ts`, `tests/carried-game.test.ts`.
