# The Cartographer · 01L proposal

[Up](../README.md) · [Design](../../../../design/built/presences/CARTOGRAPHER.md) · [Ledger: issue #1283](https://github.com/yeagob/sotano/issues/1283)

Knowing where you stand: a surveyor whose legs are a tripod over a plumb line, whose head is a compass and whose open hand holds the chart of the floor.

| Moment | What it does |
|---|---|
| Rest | It reads the chart, then raises its rod to take a sight. The needle swings with weight and settles |
| Positive intention | The needle goes once round the dial, the head lifts, the chart rises and small blue marks leave it |
| Negative intention, silence | The needle turns to the ground, the head bows and the chart folds. It holds that pose |
| Farewell | The tripod closes, the chart folds and the needle spins as it goes |

9 draw calls and 380 triangles (before: 7 and 84). At most 9 motes in a farewell. The body, the reach, the chart of the floor and the secret are unchanged.

![Before and after](before-after.webp)

![Six views](six-views.webp)

![Motion](motion.webp)

![Poses](motion-states.webp)

![In the game](gameplay.webp)

Checked by eye in the viewer and in its own room on floor 9 of the seeded run, on a software renderer. Not checked on a real GPU or a phone.
