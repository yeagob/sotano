# The Child · 01L

[Up](../README.md) · [Design](../../../../design/built/presences/CHILD.md) · [Issue #1283](https://github.com/yeagob/sotano/issues/1283)

Proposal, waiting for the owner's visual review.

**Concept.** A small toy creature of loose cubes under a crooked paper crown, beside three blocks that do not line up: permission to make something badly.

**Motion.** At rest it lifts the top block, puts it back crooked and hops. A positive intention makes it jump; a negative one makes it pull the crown over its eyes and peek out. It never cries. The blocks fly up as it leaves.

**Cost.** 10 calls and 228 triangles in the viewer (before: 7 and 84).

![Before and after](before-after.webp)
![Six views](six-views.webp)
![Motion](motion.webp)
![States](motion-states.webp)
![In the game](gameplay.webp)

**Limits.** 10 calls, at the limit, because the crown, the arm and two blocks each move on their own. The figure is about 1 block tall in a collision box of 2.4, so the player bumps into air above it, as the brief allows.
