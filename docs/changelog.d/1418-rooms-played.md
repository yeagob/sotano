### #1418 — Every room is played automatically

- **Automatic player (tests/rooms-played.test.ts)**: crosses every room and version, checks that nothing traps the player, that nooks can be reached and that liquids hold still, and rejects near copies. `npm run rooms -- 7` runs it on one floor; `--live` adds the real game with projections and `--shots` two pictures of each room.

Issue: https://github.com/yeagob/sotano/issues/1418

#### Deployment notes

No deployment action required.
