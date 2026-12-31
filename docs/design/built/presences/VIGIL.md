# Morpheus

Up: [built presences](README.md) · Its story and its words: [the dream of awakening](../story/DREAM-OF-AWAKENING.md)

Morfeo in Spanish, `vigil` in the code. The guide of the opening, and only of the opening: a small keeper of dreams in a robe made of a patched blanket, with a flame for a face. It is the night light of the bedroom, awake inside the dream. The owner chose [the keeper](vigil/keeper.webp) on 2026-12-28, in place of [the little house](vigil/lantern.webp) chosen the day before; [the candlestick](vigil/candlestick.webp) was the third look (issue [#1286](https://github.com/yeagob/sotano/issues/1286)). The name answers the wink at Morpheus he asked for.

After the opening the guide normally stays away. Since #1380 he reappears once, just after the first actual toll payment of a profile, in front of the player with a short Presence card; the simulation holds until the card is read, and the guide leaves. His cards, his lines on later runs, his answers to intentions and the lap of the house he offered were built and taken out the same day. The chalk arrows point the way instead ([HOME](../levels/roots/HOME.md)).

## Where it wakes

In the start room, on the stump beside the south door, at x 4.4, z 6.5 of the room and 0.54 blocks above the floor (`VIGIL_STUMP`), facing the spawn. If that cell is taken it wakes on the nearest free one. It is a figure of the cinematic, not a being of the run: nothing collides with it, and no save knows it. In play the stump is empty. The toll reappearance is a separate transient, non-colliding figure, not a run being.

## The guided walk of the opening

45.6 seconds, for the opening of [#1285](https://github.com/yeagob/sotano/issues/1285): it leaves its stump, takes the view round the ring by the west, as the chalk footprints go, and sinks until it hovers over the way down. Once it has shown the hole it goes down it and is gone, and the view backs to the spawn alone. `VigilKeeper.guide()` starts it and hands each line to the opening as it is due; `endLap()` leaves it at once. With reduced motion it is eight still views. The opening calls it before the menu ([DREAM-INTRO](../story/DREAM-INTRO.md)). The whole figure flies, not the flame alone.

## The welcome in the crown

Once the Ego is transcended (#1382), Morpheus lands on the floor of the crown instead, four blocks ahead of the player, speaks there and rises through the leaves ([DREAM-INTRO](../story/DREAM-INTRO.md#once-the-ego-is-transcended-owner-2026-12-30-1382)). `VigilKeeper.perch()` sets the place and `src/game/crown-welcome.ts` holds the lines and the view.

## Code and tests

`src/content/presences/vigil.ts` and `vigil-light.ts` (its definition and model), `src/game/vigil-keeper.ts` (its place and the walk), `src/game/vigil-lap.ts` (the path and the lines), `src/render/vigil-flame.ts` (the figure), `tests/vigil.test.ts`.
