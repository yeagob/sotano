# What ends a run, and the return from silence

Up: [not-built levels](README.md) · [ENDGAME](../story/ENDGAME.md) · [UNITY](UNITY.md)

Status: decided (owner, 2026-11-03) for the upward staircase through all floors to the surface, the meta-progression staircase on floor 0, the roots, and the sky realm above the crown. The staircase is unlocked by the first overcome of the Shadow, the final boss of the underground (owner, issue #450). The bottom encounter and what followed it are removed (owner, 2026-11-30). The ending of the Sun is Unity, built (owner, 2026-11-30; issues #95 and #116 closed).

## 1. What the build does

- **A run ends in death.** When the player's hearts run out, the death screen shows the deepest floor reached and the practices held, and a restart begins a new run from the roots.
- **The run starts on the roots.** A new run places the player in the start room of floor 0.
- **The loop is built.** Standing still in silence carries you to heaven; the top of the sky carries you back into silence (see [SILENCE](../../built/levels/floors/SILENCE.md)). Decided (owner, 2026-11-03): the top of the sky opens into the sky realm instead, and silence still carries the player up to heaven ([the realm of the sky](../sky/README.md)).

## 2. The Endgame structure (Status: decided)

1. **The Ascending Stairway**:
   - A staircase carves upward through every floor to the surface. The first overcome of the Shadow unlocks it (issue #450).
   - Once unlocked, every later run carves an upward staircase from floor 0, the roots, offering an immediate route to the surface and the Giant Tree. Built: from a ring room of the Roots into the empty heart of the ring, then a spiral of two turns that comes out at the centre of the Tree's roots hall ([ASCENT](../../built/levels/roots/ASCENT.md), issue #900).
2. **The Upward Journey to Unity**:
   - The player ascends the Giant Tree, overcomes the five deities, earns the Triple Jump from the Horse, climbs through the cosmic void in [Totality](TOTALITY.md), and its last jump enters the Sun. With the five guardians won, the entrance is accepted and the ending is [Unity](UNITY.md), built: the ending of illumination ends the run in the Sun ([ILLUMINATION](../../built/levels/totality/ILLUMINATION.md), issue #351) (decided, owner, 2026-11-05; Unity named, owner, 2026-11-30).

## 3. Open questions

1. **Storage of the unlock** (provisional): the meta-progression state (the unlocked upward staircase on floor 0) is persisted in the browser's local storage (`localStorage`), and clearing the browser's data forgets it.
2. **Physical staircase location**: Answered (issue #900): floor 0, the roots, in the empty cell at the heart of the ring, under the Tree's centre, entered from the ring room nearest the start ([ASCENT](../../built/levels/roots/ASCENT.md)).
