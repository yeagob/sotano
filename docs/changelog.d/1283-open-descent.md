### #1283 — The first descent is open

- **The Roots' hole (src/content/levels.ts)**: the way down from the Roots is open from the start of every run and asks nothing. Floor 1 is the first to ask a toll.
- **A gift for older runs (src/save/run-migrate.ts)**: a run that wakes in the clouds after an update has the descent from the ground to the Roots open, for that run only.

Issue: https://github.com/yeagob/sotano/issues/1283

#### Deployment notes

No deployment action required. The world generation does not change.
