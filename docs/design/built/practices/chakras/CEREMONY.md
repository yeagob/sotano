# The reveal ceremony

Up: [the seven paths](README.md) · [practices](../README.md) · [built design](../../README.md)

The first time a path achievement unlocks (`chakra.root` to `chakra.crown`), the game stops to show it on the map of the Roots' back wall (#362, the owner's decision). Each achievement unlocks once, so each path has its ceremony once, ever.

## What the player sees

1. **Time stops.** The moment the path opens (after the practice card of the fourth practice is closed, at a calm moment), the world freezes as under Kairos's stop: no projection, intention, element, door or timer moves. The hand, the crosshair and the corner HUD are hidden.
2. **The camera goes to the map.** The map hangs on the north wall of the start room of floor 0 (the Roots), the floor the run starts on. If the player is in that room, the camera glides from their eyes to a point 3.8 blocks in front of the map, facing it (1.4 s). From anywhere else (another room, a floor below) the screen fades to dark, the camera is placed in front of the map once floor 0 is ready, and the screen fades back.
3. **The line is drawn.** The camera eases in to 3.3 blocks while the path is drawn on the body (1.8 s): its dot grows on the spine in its colour, its line runs out to the side, and its glyph and name appear.
4. **Its words.** A presence card shows the kicker "A chakra opens", the path's name and its mechanical effect (`chakraEffect`, the same localized synergy description used by the Practices panel) and a note that the power persists in later runs. It waits for the player: Enter or a click, A on a pad, a tap on touch (the presence card's own confirm).
5. **Control returns.** The camera glides back to the player's eyes (or fades back, from far), and time runs again. The achievement's corner notice shows after the ceremony.

If several paths open together, their ceremonies run one after another. A ceremony cut short (a restart, a death before its card) waits and runs at the next calm moment of the session. If the map was broken this run, only the card is shown. The sandbox and the lab never unlock achievements, so they never run a ceremony.

## After the seventh

When the seventh path achievement unlocks, the all-seven achievement (`chakra.all`) unlocks with it, in the same moment. At the end of that seventh ceremony, before control returns, the [Kundalini Serpent](KUNDALINI-SERPENT.md) falls from just under the ceiling onto the floor in front of the map (tile 10, 2 of the start room; `KUNDALINI_SPOT` in `src/game/chakra-ceremony.ts`), with a landing sound and a burst of its colour. If the player is on another floor, it stays there for them to climb back and take it by touch. From then on every run starts with it standing on that tile. It is in no pool.

## Sound

| Event | Sound |
|---|---|
| The ceremony starts and time stops | `sfx3.chakraOpen`: a mallet's click, a low swell, then a singing bowl on the path's own note (root low, crown high; `chakraPitch`) with a slow beat and a long ring. The freeze has no sound of its own: this is it. |
| The line is drawn | `sfx3.chakraLine`: a scratch, a band of noise rising like a line carved in stone, and a soft glide up a fifth on the path's note. |
| The words appear | Silence on purpose: the line's tail is still ringing, and the card is read. |
| The camera returns, time runs again | Silence on purpose: the world's own sounds coming back mark it. |
| The serpent lands | `sfx3.serpentLand`: a click, a low thud that drops, a short rush, and an open chord over it (a practice arriving). |
| The serpent is taken | The practice pickup's own fanfare (no new sound). |

Music: no special moment; the zone's music goes on under it.

Code: `src/game/chakra-ceremony.ts` (the steps, the camera, the spot), `src/game/game.ts` (the freeze, the cues), `src/render/chakra-wall.ts` (the drawing), `src/audio/sfx.ts` (the voices). Tested in `tests/chakra-ceremony.test.ts`.
