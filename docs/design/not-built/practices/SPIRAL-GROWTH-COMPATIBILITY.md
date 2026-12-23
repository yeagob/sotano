# Spiral Growth compatibility inventory

This static index records each practice definition and its declared hooks and stats; it is an audit map, not proof that all runtime combinations work. A practice may appear in multiple semantic categories. The generic projectile test in `tests/synergy-matrix.test.ts` checks that the post-fire intent fields and independent tag sets survive splitting with every item, in both polarities. It does not check every impact, bounce, environment, order of acquisition, special weapon, or visual result.

Dispatch: fire hooks run once on a cast before projectile splitting. `intentHit` and `intentBounce` apply when the relevant projectile strand hits or bounces; `intentElement` runs on entering fluid. The beam and other weapons have separate execution paths and need separate tests. Stats affect their own corresponding systems; a practice with movement or pickup hooks should not acquire a new projectile effect just because Spiral Growth is held.

| Practice id | Declared hooks | Declared stats |
|---|---|---|
| `acceptance` | `actorDamage` | `maxHearts` |
| `affirmation` | `intentHit` | — |
| `ahamoment` | `intentHit` | — |
| `apprenticeship` | `brew`, `cook` | — |
| `arttherapy` | `blockPlace`, `roomEnter` | — |
| `balasana` | — | `crouch` |
| `bilateral` | — | `fireRate`, `twinCast` |
| `boltfromtheblue` | `bombBlast` | — |
| `bookofsecrets` | — | `recipes` |
| `bounceback` | `fire` | — |
| `boxbreathing` | — | `maxHearts` |
| `breakingbread` | — | `damage` |
| `catharsis` | `debrisImpact`, `kick`, `throw` | `throw` |
| `chunking` | `intentHit` | `carry` |
| `constellation` | `enemySpawn` | — |
| `controlledburn` | `bombBlast` | — |
| `deepfocus` | — | `damage`, `mining` |
| `dialectic` | `fire`, `intentBounce` | — |
| `discharge` | `land` | — |
| `distillation` | — | `jump` |
| `double-jump` | — | `airJumps` |
| `dowsing` | `fire` | — |
| `drlauncher` | — | `missile` |
| `dualprocess` | `fire` | — |
| `exposure` | — | `crush` |
| `eyecontact` | `fire` | — |
| `fartlek` | — | `run` |
| `firewalking` | `actorDamage`, `roomEnter` | — |
| `flow` | — | `fireRate`, `moveSpeed` |
| `forgiveness` | `contact` | `maxHearts` |
| `furoshiki` | — | `carry` |
| `grace` | — | `fireRate` |
| `gratitude` | — | `luck` |
| `grounding` | — | `kick`, `reach` |
| `guarding-the-centre` | — | `freezeSphere` |
| `habitstack` | `blockBreak` | — |
| `harahachibu` | — | `jump` |
| `herbalism` | — | `damage` |
| `instant-camera` | — | — |
| `irimi` | — | `dash` |
| `kairos` | `bossOvercome`, `roomClear` | — |
| `kaizen` | `fire` | `reach` |
| `kiai` | — | — |
| `kindling` | `actorDamage` | — |
| `kinship` | `factionChange`, `roomEnter` | — |
| `kundalini` | `fire` | `bombDamage`, `bombRadius`, `breath`, `damage`, `fireRate`, `invuln`, `jump`, `kick`, `luck`, `maxHearts`, `mining`, `moveSpeed`, `range`, `reach`, `shotSpeed`, `throw` |
| `like-water` | `intentHit` | — |
| `lionsmane` | `headBump` | `headbutt`, `jump` |
| `luciddream` | `pickupCollect` | — |
| `manthinketh` | — | `damage`, `gravity`, `mining`, `shotSpeed` |
| `meditations` | — | `damage` |
| `menders-thread` | — | `invuln`, `maxHearts` |
| `mindfuleating` | — | `moveSpeed` |
| `mindset` | — | `jump` |
| `nothingpersonal` | `playerDamage` | — |
| `nourishment` | — | `damage`, `fireRate`, `jump`, `moveSpeed` |
| `occamsrazor` | — | — |
| `omens` | `roomClear` | `luck` |
| `posttraumatic` | — | `lavaWalk` |
| `prescience` | — | `prescience` |
| `pressurevalve` | — | `bombDamage`, `bombRadius` |
| `prometheus` | `fire`, `intentHit` | — |
| `rapport` | `debrisImpact`, `intentHit` | — |
| `reframing` | `fire`, `intentBounce` | — |
| `resonance` | `fire` | — |
| `ruleofthree` | — | `triad` |
| `satori` | — | `damage`, `fireRate`, `jump`, `luck`, `mining`, `moveSpeed`, `range` |
| `secondbrain` | — | `carry`, `reach` |
| `self-distancing` | — | `flightDamage` |
| `selfcompassion` | — | `maxHearts` |
| `selfefficacy` | `intentHit` | `reach` |
| `selfreliance` | — | `damage`, `fireRate` |
| `senecaletters` | — | `carry`, `kick`, `reach`, `throw` |
| `serendipity` | `bombBlast` | `luck` |
| `shield` | — | `airShield` |
| `sleephygiene` | — | `invuln`, `maxHearts` |
| `socratic` | `doorOpen` | — |
| `solvecoagula` | `intentElement` | — |
| `spagyric` | — | `fireRate` |
| `spiralgrowth` | — | `fireRate`, `spiral`, `twinCast` |
| `stack` | `drink` | — |
| `stoic` | — | `damage`, `gravity`, `size` |
| `stretch` | — | `magnet` |
| `taoteching` | `fire` | `mining` |
| `teaceremony` | — | `moveSpeed` |
| `thinkwaitfast` | — | `invuln`, `luck`, `range` |
| `thoughtstopping` | `intentHit` | — |
| `triangulation` | `fire` | — |
| `triple-jump` | — | `airJumps` |
| `tummo` | `actorDamage`, `fire`, `intentHit` | — |
| `visualization` | — | `range`, `shotSpeed` |
| `walk-slow` | — | `crouch`, `walkSlow` |
| `wall-jump` | — | `airJumps`, `wallJumps` |
| `arrival` | `death`, `floorEnter` | — |

## Functional coverage and remaining work

- Projectile field/tag propagation: every catalogue item, positive and negative, when the cast is not intentionally cancelled.
- Targeted combinations: Rule of Three, Bilateral Stimulation, Reframing, Dowsing and Triangulation; beam scenarios for Remember Breathing alone and with Double Helix.
- The generic pairwise event matrix checks for crashes, stat limits and deferred-loop safety, not behavioral correctness.
- Still needed: independently exercise and verify each relevant fire/impact/bounce/fluid hook and applicable special-weapon path with actual targets and environments; inspect order-sensitive combinations and actual on-screen behavior. Do not mark issue #313 complete on the basis of this inventory or static matrix alone.
