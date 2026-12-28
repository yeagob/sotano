[Encounters](README.md)

# Intention polarity

Built, with added rules from the review. Every intention the player casts has a polarity. A good intention is attention with care and purpose; a bad one is the same force turned to wound. The player sees only good and bad, never the code's words. The toggle flips the loaded intention between the two (the key is F), and the change applies from the next intention. The default is good. Rules are in `src/combat/polarity.ts`, applied by the game loop; the review is in [docs/reviews/polarity.md](../../../reviews/polarity.md).

## The bar (owner, 2026-11-26)

Converting and killing are one value, a bar. Every hostile projection and boss has one, and it is relative to the being's own life: it runs from 0 to twice its maximum health and starts in the middle, at its maximum health (50 %).

- A **good** intention fills the bar by the hit's whole damage; a **bad** one drains it by the same amount. Every change of the shot moves it the other way at once.
- At **0** the being is released (destroyed). At **twice its maximum health** it turns to the player's side.
- So killing with harm and converting with love take the same damage: the being's maximum health, from the middle to either end. A being of 24 health falls to 7 bad hits of 3.5, or turns after 7 good ones. Before this ruling a good hit added a fifth of a separate warmth, so any projection turned after five good hits, whatever its life, while killing took its whole health.
- Harm that is not an intention (a bomb, fire, a fall into lava, a kick) drains the same bar. A shell or an armor guards against harm only: love passes them, as warmth did.
- What the code keeps in `hp` is the bar: from 0 to 2 × `maxHp` while the being is hostile. Every reading of "how much life is left" (a boss's phases, Dogma's decree, waking up, a boss's dodge after a hit) reads the distance from the middle, so love moves a fight on as much as harm does.
- A projection's small overhead bar starts hidden. Damage or a positive intention reveals it for four seconds, restarting the timer on each contact, whether the projection is hostile or allied and including bosses. In the allied state the right half shows ordinary health: full health reaches the right edge, while zero approaches the centre and relapse. A healthy ally still lets a positive shot pass; that contact reveals its bar without consuming the shot. Bosses also retain their top-of-screen bar.

## What each polarity does

| | To a projection (hostile) | To a converted projection (ally) | To a creature | To a presence |
|---|---|---|---|---|
| **Good** | Fills its bar by the whole damage. At the top it turns to the player's side, with half its maximum health, and is not destroyed. A good intention never harms a projection | Heals it: half the damage it would have done, never past its maximum; its size does not change | Heals it and a warm hit grows it up to three times its original size. A creature has a 7.5% chance to drop one special heart when it first grows to three times its birth size | Nothing to heal. A good intention near it lifts a silence; it does not speak differently yet |
| **Bad** | Drains its bar by the whole damage. At zero it is released | Harms it. At zero it turns hostile again, its bar back in the middle. A bad intention of the Shadow turns it at once (see [Friendly fire](#friendly-fire-issue-372)) | Harms it. Beings of Imagination withstand three player-caused damaging impacts from full health, independent of damage; the third releases them with a 0.6-second shrink. Other harm at zero makes them hide until the room clears | Silences it: the presence turns its light away until a good intention passes near |

## Friendly fire (issue #372)

The owner's rule: friendly fire is everywhere. Whatever hurts reaches the player's allies too, whichever side it comes from. Code: `resolveHit` in `src/combat/polarity.ts`, applied in the one damage pipeline (`hurtEnemy` in `src/game/game.ts`).

- **A hostile intention** turns an ally hostile at once and harms it: its bar goes back to the middle, then drains by the hit's damage. Today the Shadow is the only hostile being whose attacks are intentions: its bolts, its weapon's strokes, its rings and its missile's splash. Its bolts stop on the first ally they meet, as they stop on the player.
- **Any other harm** reaches an ally as a bad intention of the player's does: a hostile projection's shot, strike or touch, the Shadow's touch, a bomb (the player's or the Shadow's), fire and lava. It harms the ally by its whole damage, and harm that would bring it to zero turns it hostile instead, its bar back in the middle. Before this rule an ally that harm brought to zero was released.
- **Good intentions** heal an ally (half the damage, never past its maximum) without changing its size.
- **What does not change.** The bar of a hostile being is the same bar: harm drains it, love fills it, at zero it is released, at the top it turns. A relapsed ally in a cleared room does not reseal it. Hostile beings still never hurt one another; hostile blasts only push creatures, while the player's blast can harm them. The black heart's aura still touches hostile projections only (its own rule, [BLACK](../player/hearts/BLACK.md)).
- **Tests:** `tests/friendly-fire.test.ts`.

## Blocks and weapons

- A good intention never breaks a block: it heals one that is damaged, and its cracks close.
- A bad intention breaks blocks as it always did.
- A weapon's stroke follows the same rule: a good blade or beam only heals.

## Rules that the review added

The owner's text does not state these; the review's mediator added them, and they are built:

- A good intention never harms a projection, so the route of light always ends in a conversion (with the bar this holds by construction: love only fills).
- A converted projection returns with half its maximum health. An ally that relapses starts its bar again in the middle (the bar's ruling, 2026-11-26; before, half its health).
- A beam's repeat ticks move the bar by their own damage, each tick, as a bad beam's ticks harm. A creature grows once per stroke. Against a Being of Imagination a negative beam similarly takes one life per stroke, not on repeat ticks.
- A relapsed projection in a cleared room does not reseal the room.
- A healthy converted projection lets positive intentions pass; a bad one always hits it. A healthy dungeon boss already allied in an earlier run can still receive a positive hit to reaffirm its alliance in the current run.

## Open questions

- **Bosses.** Any boss can be converted through the same bar, and converting it counts as beating it (see [Fight flow](../bosses/FIGHT-FLOW.md#7-defeat)). A converted boss stays an ally in every later run, and a boss turned hostile again is a fight again (issue #537, [Fight flow §7.1](../bosses/FIGHT-FLOW.md#71-allied-bosses-across-runs-built-issue-537)). Whether it should end as a release is still open.
- **Bar decay.** A projection's bar does not drift back to the middle over time (Not Yet mends only its harm side, as before). The design has no rule yet; decide whether it should.
- **Heavy projections.** With one scale for both endings, a heavy projection needs as many good hits as bad ones: Backlog (120) takes 35 hits of 3.5 either way, where five good hits turned it before. A Red tier (×2.5 health) multiplies both. The owner's playtest decides whether the hit's damage is the right step.
- **Hint wording.** The hint appears after three good intentions in a row on the same undamaged block (`src/game/polarity-hint.ts`). The wording is checked against the toast set; on a phone it repeats, as [intentions](../intentions/POLARITY.md) describes.
- **The bad colour.** The bad intention keeps its round shape with a darker core and a cold rim. The exact colour is the owner's ruling and is awaiting it.
- **Gifts at full health.** A converted projection at full health is meant to give a gift. The gift is not built (see [not-built presences](../../not-built/presences/GIFTS.md)).

## Growing neutral creatures (#185, #819)

The thirteen Beings of Imagination keep their size and evolve into their Prisma form in three warm positive hits; the fourth lets them rise as light ([creatures](../creatures/README.md), #1315). Other neutral creatures grow one step per warm positive hit, to at most three times their birth size. A beam grows an actor once per stroke, not on repeat ticks. Visual scale, hitbox and collision footprint share the same scale; the navigation field reads the grown footprint. A negative hit also reaches a grown friend and can shrink it. Only creatures roll their existing one-time gift at maximum growth or evolution. Positive hits flash warmly and emit particles.

Converted dungeon projections and bosses no longer grow; Continue restores any oversized ones from older saves to their original size. The sky has separate rules: converted sky guardians and minions also grow on a warm positive hit, with their visible model and touch box scaled together; their existing no-death rule remains in place by owner decision. Presences and the Boundary retain their special interaction rules. Converted dungeon bosses still return to hostility before they can be released.

In the sky, neither polarity damages creatures: hits still show their color, and a grounded minion can be pushed a short distance when the destination is clear and fully supported. Guardians keep their progression-critical positions.
