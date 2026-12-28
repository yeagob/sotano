# Morpheus

Up: [built presences](README.md) · Its story and its words: [the dream of awakening](../story/DREAM-OF-AWAKENING.md)

Morfeo in Spanish, `vigil` in the code. The guide of floor 0: a small keeper of dreams in a robe made of a patched blanket, with a flame for a face. It is the night light of the bedroom, awake inside the dream. The owner chose [the keeper](vigil/keeper.webp) on 2026-12-28, in place of [the little house](vigil/lantern.webp) chosen the day before; [the candlestick](vigil/candlestick.webp) was the third look (issue [#1286](https://github.com/yeagob/sotano/issues/1286)). The name is a proposal: he asked for a wink at Morpheus.

## Where it stands

In the start room, beside the south door, at x 4.4, z 6.5 of the room, facing the spawn. If that cell is taken it stands on the nearest free one. It covers no panel and leaves the door free. It has a body the player cannot walk through, takes no damage, and is not counted in the bestiary, the codex or the achievements. It is not written in the run save: it is placed again with the floor.

## How it moves

- **At rest** the flame breathes slowly and nods, as if it were about to fall asleep.
- **A good intention** makes it rise and brighten, and the tassel of the hood swings.
- **A bad intention** within two blocks makes it shrink into the robe, with the flame low, until a good one passes within eight blocks. It says one line about it, once a run. It never goes out.
- **In the lap of the house** it leaves its stump, smaller, and flies ahead of the view.

## When it speaks

| Moment | What it does |
|---|---|
| The first new run of a save | Four cards, one after another. Confirm reads on; Escape or B closes them all. Read or closed, they do not come back |
| A later new run | At most one line, on a notice that does not stop the player |
| Continue | Nothing |
| The player stands within 1.7 blocks, from the second run on | It offers the lap, once a run |
| A good intention lands within 1.7 blocks | It offers the lap again |

## The lap

30 seconds round the ring, through the walls, and back to the same spot. The run does not move while it lasts: no clock, no room visited, nothing saved. Any key, button or tap ends it. With reduced motion it is six still views, five seconds each, with a soft fade between them.

## The guided walk of the opening

45.6 seconds, for the opening of [#1285](https://github.com/yeagob/sotano/issues/1285): it leaves its stump, takes the view round the ring by the west, as the chalk footprints go, and sinks until it hovers over the way down. Once it has shown the hole it goes down it and is gone, and the view backs to the spawn alone. It is in its place again when play starts. `VigilKeeper.guide()` starts it and hands each line to the opening as it is due; `endLap()` leaves it at once. With reduced motion it is eight still views. The opening calls it before the menu ([DREAM-INTRO](../story/DREAM-INTRO.md)). There the whole little house flies, not the flame alone.

## Code and tests

`src/content/presences/vigil.ts` and `vigil-light.ts` (its definition, words and model), `src/game/vigil-keeper.ts` (when it speaks), `src/game/vigil-lap.ts` (the path), `src/render/vigil-flame.ts` (the figure in flight), `tests/vigil.test.ts`. The save keeps `vigil` in [the record](../progression/SAVE.md).

## Not built

The home of [#1287](https://github.com/yeagob/sotano/issues/1287) has a stump on the same spot, and it stands on it, 0.54 blocks above the floor (`VIGIL_STUMP`).
