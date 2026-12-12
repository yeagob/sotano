# The central temple and room allegiances

Up to [architecture reviews](README.md). Proposal in [Levels](../architecture/LEVELS.md#central-temple-and-room-allegiances-proposal).

## Review decisions

| Architect's finding | Mediator's ruling and engineering consequence |
|---|---|
| The fifth crown already leads to floor 6. The old hall has a wide rectangular plan and a square four-block-wide opening. Floor 5 charges one practice. | **Now.** Give this crown a unique room and a common circular footprint for the floor art, collision, cracks, payment and carving. Maintain a dry route from the door to the fight and a safe place beside the rim. |
| The Tree's fifth crown is the transition into the existing lower-floor sequence. | **Out of scope.** Do not add a floor or move the Shadow or Silent Sea for this issue; the two achievements cover only Tree floors 1–5. |
| Normal room clearance accepts dead or unreachable hostiles. Challenge rooms have an independent wave loop. Allies can cross doors and leave the floor. | **Now.** Require the encounter's own full roster and its final wave. A carried ally cannot satisfy another room, an empty template cannot complete a floor, and releasing a stranded enemy cannot earn allegiance. |
| Saved boss records use the boss definition. A definition can be selected on different floors. | **Now.** Scope reads and writes to the encounter's actual floor. Check fresh encounters and restored actors separately. A temporary conversion in the dark half cannot become a lasting alliance on the next visit. |
| A remembered encounter can duplicate actors or replay rewards on re-entry. | **Now.** Return the allied roster once per visit and preserve the ordinary and challenge reward histories. Cover a door crossing, a floor round trip and a reload. |
| The shaft for the current floor belongs to the boss room above. Floor arrival normally advances deepest progress. | **Now.** Enable the incoming shaft, stop at its upper lip, and let gravity take over. Ascending and descending through it must preserve the deepest-floor rewards and the ordinary toll for further descent. |
| Rebuilding an old saved run over a new room footprint can put a saved actor or a voxel delta inside a wall or open shaft. | **Now.** Check generation compatibility before replaying world deltas. Keep compatible account progress available independently of a run snapshot. |

## Delivered

Generation 59 adds the fifth-floor temple without replacing the generation 58 top-tree alembic. Tree bosses and fully befriended encounter rooms persist only on floors 1–5; the lower projections remain temporary shadows. A friendly Tree boss enables the return current from the entrance shaft. The achievements are **One Voice** (all projections and the boss of one Tree floor) and **Yin and Yang** (all five Tree bosses). The proposed whole-circle achievement is discarded.
