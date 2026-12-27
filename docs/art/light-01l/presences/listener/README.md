# The Listener · 01L proposal, V2

[Up](../README.md) · [Design](../../../../design/built/presences/LISTENER.md) · [Ledger: issue #1283](https://github.com/yeagob/sotano/issues/1283)

Being heard, given a body: a calm robed figure of bone whose head is a heart formed by two ears joined. The upper curves of the ears are the lobes of the heart, and the earlobes meet in the point. Copper folds inside each rim make them ears. It has no face. Approved by the owner on 27 December 2026.

| Moment | What it does |
|---|---|
| Rest | The head tilts and one ear turns, waits and returns, then the other |
| Positive intention | It leans in and tilts, the heart beats once, softly, and copper motes drift in |
| Negative intention, silence | The head bows and turns a little away, and both ears fold inwards. It holds that pose |
| Farewell | The robe sinks into its base until only the heart is left |

482 triangles (V1: 292, original: 84) and 6 draw calls at most, counted in the turntable. At most 9 motes in a farewell. The collision body, the reach and the exchange are unchanged.

![Original, V1 and V2](three-versions.webp)

![Original, V1 and V2 in the game](three-versions-game.webp)

![Before and after](before-after.webp)

![Six views](six-views.webp)

![Motion](motion.webp)

![Poses](motion-states.webp)

![In the game](gameplay.webp)

![In its ice chamber](home.webp)

## Limits

- The heart is about 17.5 texels wide, and the collision box 11.2 wide and 38.4 high. At rest it reaches 10.8 texels from the centre and 39.5 up; the heartbeat, 11.3 and 40.3. V1 stayed under 9 and 42. It can touch a wall that the body only stands beside.
- A second silhouette was tried and dropped: a stepped heart without diagonals on a slim column with a raised hand. It read as a tree or a skull.
- Seen from the front and below, the folded ears change the picture less than from the side.
- Checked by eye in the viewer, in its room on floor 1 of the seeded run and in its ice chamber, on a software renderer. Not checked on a real GPU or on a phone.
