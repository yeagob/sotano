# 01L · the ten Presences

[Up](../README.md) · [Motion and motes](../MOTION.md) · [Presences design](../../../design/built/presences/README.md) · [Ledger and states: issue #1283](https://github.com/yeagob/sotano/issues/1283)

The issue is the only state ledger. One branch per ID, `feature/1283-presence-<id>`, on top of the shared foundation. Nothing merges or deploys before the owner's visual review.


## Presence-only model budget

The owner approved a guide of **500 triangles per Presence** on 2026-12-27. The ten current proposals fit within it (maximum 412). Keep the 10 draw-call limit and existing low-cost material, particle and animation requirements; this is not a change to the lightweight budget for Projections, bosses or Beings of Imagination. Actual device performance and visual approval remain necessary.

## Files of one Presence

| File | Content |
|---|---|
| `src/content/presences/<id>-light.ts` | Model, joints and motion, on the half-texel grid, from palette tokens |
| `src/content/presences/<id>.ts` | The definition: `model`, `joints`, `motion`, `face` when it has eyes, `surface: '01L'` |
| `tools/creature-viewer/entries/presences/<id>.ts` | `{ id, before, pose?, action?, farewell? }`, the baseline from `presence-before.ts` |
| `tests/<id>-light.test.ts` | Unchanged facts, budget, contact, coplanar faces, joints at their extremes, each reaction |
| `docs/art/light-01l/presences/<id>/` | `before-after`, `six-views`, `motion-states`, `motion`, `gameplay` (all `.webp`) and `README.md` |
| `docs/design/built/presences/<ID>.md` | The look, in the same change |
| `docs/changelog.d/1283-<id>.md` | The changelog fragment |

Shared files (the rig, the enemies, the game, the viewer, this page) change only on the coordinator's branch.

## What the shared foundation gives

- `presence: true` in the definition keeps a Presence out of the rules of the Beings of Imagination, even with the 01L surface. Never remove it.
- `presenceBase` holds the former shared column. A Presence that spreads it replaces `model` and adds its own `surface`, `joints` and `motion`.
- `rig.touched` runs from 0.8 to 0 seconds after a positive intention, `rig.hurt` from 0.45 to 0 after a negative one. They follow the real polarity and change nothing else.
- `rig.signs.silent` is 1 while the Presence is silenced, `rig.signs.met` is 1 once its exchange is done, `rig.signs.leaving` runs from 0 to 1 during the farewell.
- The farewell lasts 1.4 seconds and is only a picture: the body, the collision and the reward resolve in the first frame, as before. The view shrinks by itself in the last 0.35 seconds. The former burst of particles stays for a Presence without the 01L surface.
- A Presence that arrives where another is leaving (the Mender after the Boundary) is drawn once the farewell ends.
- `rig.speed` is above zero while the Wanderer walks. `rig.pulse` and `rig.kin === 'hostile'` belong to the awake Boundary.

## Evidence

`CHROME` may name an installed Chromium.

```
node tools/creature-viewer/qa/presences.mjs <id> viewer
node tools/creature-viewer/qa/presences.mjs <id> game
```

The first writes the before and after, the six views and the motion. The second walks the seeded run `4EAAAZGP` to the room of the Presence and draws it with the lights of the game. A Presence that is not placed by the floor stands in the Listener's room.
