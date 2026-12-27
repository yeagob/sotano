[Presences](README.md)

# The Trickster

Built. A messenger: it comes once in a run, on one floor drawn from the run's seed (floor 3 and below the last floor), in a quiet dead end of that floor. It is seen only while the player's hearts allow it (see Visibility). Code: `src/content/presences/trickster.ts` (its identity), `src/content/presences/index.ts` (the floor, the placement, its lines, the price and the visibility rule), `src/content/tables/heart-gifts.ts` (the deal's table), `src/game/game.ts` (the hint, the trade card, the visibility check, the price and the reward). Its weights are as the owner kept them; its costs for the other qualities are proposed, pending owner ruling.

The Trickster is the shortcut that teaches. It offers a trade with a plain cost, and it says the cost plainly. The player may decline; then it laughs and is gone. Nothing is taken on a refusal.

- **Pattern:** the shortcut that teaches.
- **Home outside the Roots (proposed):** [its history and its house](HOMES.md#the-trickster).
- **Health:** one point, which nothing removes (as the Listener).
- **Answers to:** positive intentions. It is silenced only after it has been met, and it leaves when it is met, so the silence rule never applies to it in practice.
- **Kind:** a messenger. It appears, says what it came to say, and goes.
- **Price:** one of the player's own red heart containers. It asks for no monster part.

## Where it is

- **One floor per run.** `tricksterFloorOf` draws one floor from floor 3 to the last floor, from the run's root (`fork('presence', 'trickster')`). The choice never reads the player.
- **The room.** A quiet normal room of that floor with no projections, preferring a dead end (a room with one doorway). If the floor has no quiet dead end, any quiet normal room (proposed, pending owner ruling). Never the start room, and never the Listener's room.
- **Body.** The player cannot walk through it while it is seen, as with every presence. Its room is cleared, so it never seals a door.

## Visibility

The Trickster is **hidden only with exactly one red heart container and no other heart of any kind**. Predicate, as built (`tricksterVisible` in `src/content/presences/index.ts`):

```
visible = !(containers === 1 && others === 0)
containers = floor(maxHearts)          the red heart containers (the stat maxHearts)
others     = layers held + (blood heart filling ? 1 : 0) + (star active ? 1 : 0)
```

- **Checked at every approach.** The check runs every frame (`syncTricksterVisibility`), not only when the floor is built. A player who loses containers down to one, with no other heart, finds it hidden: no card, no offer, no talk, and the player walks through it.
- **Shown with two or more containers,** or with any other heart, with or without containers.
- **A hidden Trickster** is removed from the presence checks by the enemy system's own hide (the same mechanism the Avoidance uses); it does not hold the player.

## What the player meets

- **Hint.** Within about two blocks, the first card names what it sells and asks for: *I sell shortcuts. Give me one of your red heart containers, and I will give you a practice of quality three.* It shows once per approach.
- **The trade card.** On the next approach (after the player steps away and comes back), it offers the trade in plain words: *Trade one of your red heart containers for a practice of quality three?* Accept and Decline are the offer card's own words. The trade needs two containers: with one container and another heart the Trickster is shown and names its trade, but it offers nothing.
- **Decline.** It laughs: *Ha. Then keep every container. I will be somewhere else.* It leaves at once, in the same frame. Nothing is lost and there is no penalty.
- **Accept.** One red heart container is taken, the practice appears on the floor in an arc away from the player, and two lines show on the card: the cost was a red heart container, and the long way would have taught the same more slowly. The card stays until it is dismissed. The Trickster leaves in the frame the practice appears, as the Listener does.
- **Accept without two containers left.** The hearts are read again when the answer comes. If the player no longer has two red containers, nothing is taken and the Trickster leaves quietly, with no card.

## The price

- **One red heart container**, taken from the player's own maximum health (`maxHearts`) as a stat modifier of the Trickster's trade (`TRICKSTER_SOURCE`, cleared on a new run). The stat keeps at least one container.
- **Current health is clamped** to the new maximum in the same frame, so the player is never left above it.

## The deal

| Outcome | Weight | Meaning |
|---|---|---|
| A quality-three practice that is not a health practice | 4 (80%) | The usual shortcut |
| A quality-three health practice, or an ordinary quality-three practice if none exists | 1 (20%) | The better shortcut, of higher value |

Both are drawn from the run's `drops` stream when the trade is accepted, from `trickster-deal`, `trickster-practice` and `trickster-health-practice` in `src/content/tables/heart-gifts.ts`. After Forgiveness moved to quality four, the second branch falls back to the ordinary quality-three pool. Neither the trade cost nor the Listener's 15/75/10 odds change.

## Look

A lopsided figure of bone and copper: a crooked hat with a bell, a mask that is one half paper and one half copper with a crooked smile, one long coat tail and two boots that do not match. In its belly there is a small framed door, and in its open hand a coin.

- **At rest** it cocks its head and tosses the coin.
- **A positive intention** opens the door. Behind it, steps go up into the dark: the shortcut is real, and it is still a stair.
- **A negative intention** shuts the door. It turns its face away and draws the coin in.
- **When it leaves** it laughs, opens its own door and folds itself through it.

Code: `src/content/presences/trickster-light.ts`.

## Decisions taken

- **The price is one red heart container** (owner ruling). It replaces the earlier decision of one monster heart part: the Trickster no longer asks for a part, so no part kind opens it.
- **The visibility rule** (owner ruling): hidden only with one red container and no other heart; checked at every approach; an accept re-checks it and takes nothing without two containers.
- **Hint before the card.** The first approach names the trade, and the trade card follows on the next approach.
- **Bombs for keys is not built.** The design's second deal (the player's bombs for keys) waits for the owner's ruling on its costs.
- **The floor is one per run,** drawn from floor 3 to the last floor, so a run meets the Trickster once. The design says "from floor 3"; the single draw is the reading of "messengers come once".
- **The fallback room.** A floor with no quiet dead end gets the Trickster in any quiet normal room, so a run meets it on the drawn floor.
- **The weights** 4 to 1 for practice over health practice, as ruled.
- **Shown without a trade.** With one container and another heart, the Trickster is shown and names its trade but offers nothing, because the price needs two containers and a container cannot go below one. Proposed, pending owner ruling.
- **The recipe book** lists the price as "One of your own red heart containers." in place of a part.

## Open questions

- **Costs (not built).** The design asks for the price of each quality. Only quality three is built, as one red heart container for one practice. The prices of the other qualities await the owner's costs.
- **Bombs for keys (not built).** Needs the owner's costs.
- **Lines.** The English and Spanish lines await owner approval.
