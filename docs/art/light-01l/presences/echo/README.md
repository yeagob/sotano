# The Echo · 01L proposal

[Up](../README.md) · [Design](../../../../design/built/presences/ECHO.md) · [Ledger: issue #1283](https://github.com/yeagob/sotano/issues/1283)

Learning from failure: a small figure keeps what a death left behind, and two larger, dimmer copies of it repeat each of its movements late. What happened before comes round again, and this time something can be done with it.

| Moment | What it does |
|---|---|
| Rest | The figure sways to one side and the other. The near copy follows 0.45 seconds later and the far one 0.9 seconds later |
| Positive intention | It lifts the kept thing, and the copies answer in turn |
| Negative intention, silence | It bows over the kept thing and the copies draw in behind it. It holds that pose |
| Farewell | The figure goes first, then the near copy, then the far one |

6 draw calls and 206 triangles (before: 7 and 84). At most 9 motes in a farewell. The body, the kept thing and the touch are unchanged.

![Before and after](before-after.webp)

![Six views](six-views.webp)

![Motion](motion.webp)

![Poses](motion-states.webp)

![In the game](gameplay.webp)

Checked by eye in the viewer and in the game on a software renderer. The Echo appears only after a recorded death, and the seeded run has none, so the game sheet shows it placed in a room of floor 1 and not in a room of its own. Not checked on a real GPU or a phone.
