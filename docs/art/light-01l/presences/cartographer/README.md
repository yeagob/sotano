# The Cartographer · 01L proposal, second version

[Up](../README.md) · [Design](../../../../design/built/presences/CARTOGRAPHER.md) · [Ledger: issue #1283](https://github.com/yeagob/sotano/issues/1283)

Approved by the owner on 27 December 2026. Knowing where you stand: a compass for a head, and a map held open towards you in both hands. The map has a coast, an island, a mark, a route and one blank square where the route ends, because every map leaves one blank.

| Moment | What it does |
|---|---|
| Rest | The needle points at you, then swings to a direction, overshoots and settles. The head turns that way and the map comes up a little |
| Positive intention | The needle goes once round the dial, the head and the map lift, and small blue marks leave the map |
| Negative intention, silence | The map rolls shut between its hands, the head bows and looks away, the needle turns aside. It holds that pose |
| Walking at home | Two legs of the tripod step in turn |
| Farewell | The map rolls up, the tripod closes and the needle spins as it goes |

## The three versions

![Original, V1 and V2](three-versions.webp)

![Original, V1 and V2 in the game](three-versions-game.webp)

## The choice

Two silhouettes were tried: a map in the hands and a map worn as a mantle. The map in the hands is the one proposed. The dark coat sets it apart from the dial, it reads as an object being shown, and it can roll shut. The mantle read as a sign with a head and could not close.

![Both silhouettes](silhouettes.webp)

## Evidence

![Before and after](before-after.webp)

![Six views](six-views.webp)

![Motion](motion.webp)

![Poses](motion-states.webp)

![In the game](gameplay.webp)

![In its home](home.webp)

## Numbers

| | Original | V1 | V2 |
|---|---|---|---|
| Draw calls | 7 | 9 | 10 |
| Triangles | 84 | 380 | 492 |

At most 9 motes in a farewell. The collision box, the reach, the chart of the floor and the secret are unchanged.

## Limits

- The body is wider than V1: 0.52 blocks to each side (V1 0.42, collision box 0.35). It is 2.5 blocks high at the tip of the north pointer (V1 and the box 2.4). It reaches 0.58 blocks forward (V1 0.92).
- The needle's guiding direction is a fixed gesture. The motion does not know where the revealed place is.
- Both budgets are almost spent: 8 triangles are free and no draw call.
- Checked by eye in the viewer, in its room on floor 9 of the seeded run and in its home, on a software renderer. Its walk is covered by a test only. Not checked on a real GPU or a phone.
