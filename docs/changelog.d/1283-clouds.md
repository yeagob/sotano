### #1283 — Older runs wake in the clouds

- **Your run is still yours (src/save/run-migrate.ts)**: a run saved by an earlier version now opens with Continue. You wake in the sky, above the rebuilt world, with your practices, hearts, hand, allies, pacts and story. Step off the clouds and the giant tree catches you. Proposed, pending the owner's review.
- **What changes below**: the land, rooms, chests and doors are built again, with the blocks you placed and what you left on the ground gone. Bosses already befriended or overcome keep their way down open.
- **Save files too (src/save/transfer.ts)**: a file with an older run opens the same way.

Issue: https://github.com/yeagob/sotano/issues/1283

#### Deployment notes

No deployment action required. A run is written in the new form only after it has been rebuilt without error. After a rollback, a build of an earlier generation treats the run as one from a newer build and leaves it untouched.
