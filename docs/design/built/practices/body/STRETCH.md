# Stretch

Up: [body](README.md) · Status: built.

Stretch is a body practice (quality 1, treasure rooms), inspired by yoga and its stretching postures. Its effect is the `magnet` stat: 3 blocks.

- Keys, bombs and hearts lying on the floor within the magnet's reach fly to the player's chest at 9 blocks a second, after their pop-in.
- A heart is pulled only when the touch would take it now ([RED.md](../../player/hearts/RED.md) and the kinds of heart): a red heart only while the player is hurt, a blue, black, stone or berserker heart and a blood heart only with room in the containers (and no blood charge running). A heart the touch would refuse stays where it lies (issue [#555](https://github.com/yeagob/sotano/issues/555)).
- Keys and bombs are always pulled: the touch takes them at any count. A star heart always fits, so it is pulled too.
- Practices (items on pedestals) and parts are never pulled.
- Once it reaches the body, the usual touch rules decide whether it is taken.

The path it is filed under is body until the seven chakras are built ([#362](https://github.com/yeagob/sotano/issues/362)).

Code: `src/content/items/stretch.ts`, `src/core/stats.ts` (`magnet`), `src/game/game.ts` (`pullPickups`, `heartFitsNow`), `src/entities/hearts.ts` (`heartFits`). Tests: `tests/red-heart-push.test.ts`.
