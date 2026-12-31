# Prisma and decorative particle budget

[Issue #1376](https://github.com/yeagob/sotano/issues/1376) · Depends on [#1375](https://github.com/yeagob/sotano/issues/1375), baseline `3bf6a6969f92403fa85d52723d1546c2d6d79059`. The [adaptive-quality trial](https://github.com/yeagob/sotano/pull/1365) remains a separate QA branch. No release or saved setting is introduced by this branch.

## Audited pools

A `Particles` scene owns two existing protected instanced meshes (cubes/streaks and pixel hearts) and one shared `CosmeticParticles` Points primitive. The latter uses one fixed 416-point buffer attached only on the first visible batch, one shader, and an independent 416-slot recyclable motion store. Prisma actors and ascent companions register an emitter, not a geometry or material. Positions use the actor's current world matrix; per-owner point paths are deterministic and become visible with conversion. A hostile crystal transition emits small family-coloured motes. Only an allied Prisma actor emits bright white four-point stars, even while wounded; this does not change the body, edges, colour reflections or rim. Conversion materials remain the job of #1375.

The same cosmetic buffer receives only calm, non-streak motion motes from Imagination beings outside an impact, and the secondary non-streak portion of the rise after transcendence. Early bloom, rising streaks, rewards, impact particles, omens, attack telegraphs, block effects, and heart effects retain their stock calls and priorities. The chosen decoration still reads as a soft square point; discrete streaks and block chips remain geometry. Rendering never writes to HP, motion state, world, seed, inventory, saves, timings or effects outside these audited sources.

Existing cubes and hearts reuse their preallocated CPU objects in the same FIFO order; expiry compacts active arrays in one pass. Their mesh and materials, movement, velocity, random draw order, and burst lifetime return (including the photo settle gate) are unchanged. During the existing hard saturation they retain the same oldest-first eviction semantics, without allowing cosmetic knots to evict a protected particle.

## Effective limits and fairness

| Profile | Full | Balanced | Performance | Minimum |
| --- | ---: | ---: | ---: | ---: |
| Shared cosmetic ceiling | 416 | 224 | 112 | 56 |
| Preferred audited total, before protected overruns | 1020 | 720 | 480 | 260 |

These are tunable QA starting points, not hardware-certified thresholds. Full leaves room for eight ordinary Prisma actors to show their 272 requested motes; Minimum gives those eight visible actors seven each. Both still draw only one points batch.

The audited visible aggregate in the main scene is bounded at 1,020: 900 protected cube/streak slots plus 120 protected hearts. The cosmetic allowance is `min(profile ceiling, max(0, min(profile preferred total, 1020) - active cubes - active hearts))`; if protected particles alone exceed the preferred total, ordinary decoration drops to zero and those protected particles still draw. Up to 16 free hard-cap slots reserve one star per visible ally before rotating the ordinary fair allocation; no impact or heart is evicted by this identity allowance. At hard saturation none can be allocated. An existing emitter's protected slot is *still* reserved when temporarily off-screen. No independent cap is added for each kind of decoration. This is not a global cap on unaudited renderers such as exterior wind, projectile geometry, crates, or the standalone dimension. Reducing the profile shrinks the cosmetic draw range, not critical feedback. Reduced motion hides moving decoration and keeps up to six stationary stars per visible ally, still under the shared budget. Stock reduced-motion safeguards for other effects are unchanged.

World visibility, the camera frustum and a 20-block reach discount emitters before assignment; also bounded CPU. The max-min round allocator gives each eligible transient owner or crystal actor one point per round until its demand is met. Remainder priority rotates no more often than every 1.7 seconds. A crowded actor cannot fill the whole recyclable transient store: each owner gets 28 slots and an under-represented owner can reclaim the shortest remaining slot from the most crowded owner. Expired and cleared slots are free to reuse. Tightening the cap takes effect immediately; reopening it fills over at most 400 ms of simulation, avoiding a sudden burst. A profile change does not reset actor position, progress, emitter animation phase, material or GPU storage.

## Adaptive controller integration contract

This integration worktree ports the draft at `056b406eb51ecc290b67abda1f2684182e30cbd6` on top of the isolated particle branch. Since 2026-12-31 the controller runs for every player. Without it (`?quality=off`) the defaults are Full on desktop and Balanced on touch, and on touch the controller never goes above Balanced. `decor=off` also leaves particle quality at those defaults.

`Game` connects `Particles.setCosmeticRung(decor)` to the last argument of the `QualityAdapter` report callback. That is the **applied** decorative rung, including trials, rollback, observe mode and fail-safe. It is not the saved choice (`policy.ceiling`), a pixel scale or a raw FPS average. The callback preserves the HUD and the pool constructor is synchronized without assuming it already exists.

The draw records source demand and protected occupancy, not just the vertices drawn after the current cap. The adapter averages those over the same settled timing window, then evaluates both exterior detail and effective cosmetic work for equivalent-rung detection. When indoor demand is sparse, a cosmetic rung with no effect is skipped. When the demand sustains a meaningful difference, the existing reversible decor trial can test that rung indoors instead of treating all indoor rungs as identical. Closed, changed or invalid contexts clear the pressure along with timing samples; minor momentary fills do not independently switch anything. The packed upload paths in #1365 apply to both protected instanced meshes; cosmetics already reuse GPU buffers with prefix updates. Physical-device and integration approval gates remain.

## Verification and release

- Focused Vitest exercises caps, zero cap while critical slots are full, max-min fairness, saturation, clear/reuse, profile drop/recovery, reduced motion, shader-buffer identity, live/hidden/distant ownership, and protected slot recycling/TTL.
- Browser QA is directed in the seeded floor-one game through real positive/negative hit resolution. Software renderer timings are diagnostic only. Hardware FPS, battery and GPU frame-time still need PC and phone testing against the combined #1365 trial.
